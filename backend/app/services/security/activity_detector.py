"""
Activity Detection Service
Temporal analysis, anomaly detection, and zone-based alerts for security use cases
"""
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass, field
from enum import Enum
from collections import defaultdict
import math


class ActivityType(str, Enum):
    """Types of detected activities"""
    MOVEMENT = "movement"
    LOITERING = "loitering"
    INTRUSION = "intrusion"
    CROWD_FORMING = "crowd_forming"
    CROWD_DISPERSING = "crowd_dispersing"
    OBJECT_LEFT = "object_left"
    OBJECT_REMOVED = "object_removed"
    UNUSUAL_BEHAVIOR = "unusual_behavior"
    VEHICLE_STOPPED = "vehicle_stopped"
    PERSON_RUNNING = "person_running"
    FIGHTING = "fighting"
    FALLING = "falling"


class AlertSeverity(str, Enum):
    """Alert severity levels"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


@dataclass
class Zone:
    """Monitoring zone definition"""
    id: str
    name: str
    # Polygon coordinates (list of (x, y) normalized 0-1)
    coordinates: List[Tuple[float, float]]
    # Zone type
    zone_type: str = "monitoring"  # monitoring, restricted, entry, exit
    # Alert rules
    max_people: Optional[int] = None
    max_loiter_seconds: int = 60
    restricted_objects: List[str] = field(default_factory=list)
    active_hours: Optional[Tuple[int, int]] = None  # (start_hour, end_hour)


@dataclass
class DetectedActivity:
    """Detected activity record"""
    id: str
    activity_type: ActivityType
    severity: AlertSeverity
    timestamp: datetime
    zone_id: Optional[str]
    zone_name: Optional[str]
    description: str
    confidence: float
    involved_objects: List[Dict[str, Any]]
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass
class FrameAnalysis:
    """Analysis of a single frame"""
    frame_number: int
    timestamp: float  # seconds from video start
    detections: List[Dict[str, Any]]
    person_count: int
    vehicle_count: int
    object_positions: Dict[str, List[Tuple[float, float]]]  # label -> [(x, y), ...]


class ActivityDetectionService:
    """
    Service for detecting activities and anomalies in video streams.
    
    Supports:
    - Movement tracking
    - Loitering detection
    - Intrusion detection (zone-based)
    - Crowd analysis
    - Anomaly detection
    """
    
    def __init__(
        self,
        max_frame_history: int = 300,
        max_object_history_entries: int = 5000,
        object_history_ttl_seconds: float = 300.0,
        max_loiter_entries_per_zone: int = 200,
    ):
        """
        Args:
            max_frame_history: Max frames to keep for temporal analysis (~10s at 30fps).
            max_object_history_entries: Max total (object_id, position) history entries.
            object_history_ttl_seconds: Drop position points older than this.
            max_loiter_entries_per_zone: Max object IDs per zone in loiter_trackers.
        """
        self.zones: Dict[str, Zone] = {}
        self.object_history: Dict[str, List[Tuple[float, float, float]]] = {}
        self.frame_history: List[FrameAnalysis] = []
        self.loiter_trackers: Dict[str, Dict] = {}

        self._max_frame_history = max_frame_history
        self._max_object_history_entries = max_object_history_entries
        self._object_history_ttl_seconds = object_history_ttl_seconds
        self._max_loiter_entries_per_zone = max_loiter_entries_per_zone
    
    # =========================================================================
    # Zone Management
    # =========================================================================
    
    def add_zone(self, zone: Zone) -> None:
        """Add a monitoring zone"""
        self.zones[zone.id] = zone
    
    def remove_zone(self, zone_id: str) -> bool:
        """Remove a monitoring zone"""
        if zone_id in self.zones:
            del self.zones[zone_id]
            return True
        return False
    
    def create_zone_from_polygon(
        self,
        name: str,
        coordinates: List[Tuple[float, float]],
        zone_type: str = "monitoring",
        **kwargs
    ) -> Zone:
        """Create and register a new zone"""
        zone = Zone(
            id=str(uuid.uuid4())[:8],
            name=name,
            coordinates=coordinates,
            zone_type=zone_type,
            **kwargs
        )
        self.add_zone(zone)
        return zone
    
    def point_in_zone(self, x: float, y: float, zone: Zone) -> bool:
        """Check if point is inside zone polygon (ray casting algorithm)"""
        coords = zone.coordinates
        n = len(coords)
        inside = False
        
        j = n - 1
        for i in range(n):
            xi, yi = coords[i]
            xj, yj = coords[j]
            
            if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
                inside = not inside
            j = i
        
        return inside
    
    # =========================================================================
    # Frame Analysis
    # =========================================================================
    
    def analyze_frame(
        self,
        frame_number: int,
        timestamp: float,
        detections: List[Dict[str, Any]]
    ) -> FrameAnalysis:
        """
        Analyze a single frame for activity detection.
        
        Args:
            frame_number: Frame index in video
            timestamp: Timestamp in seconds from video start
            detections: List of detection dicts with bounding boxes
        
        Returns:
            FrameAnalysis with aggregated information
        """
        person_count = 0
        vehicle_count = 0
        object_positions = defaultdict(list)
        
        for det in detections:
            label = det.get("label", "").lower()
            category = det.get("category", "other")
            
            # Calculate center point
            xmin = det.get("xmin", 0)
            ymin = det.get("ymin", 0)
            xmax = det.get("xmax", 1)
            ymax = det.get("ymax", 1)
            cx = (xmin + xmax) / 2
            cy = (ymin + ymax) / 2
            
            object_positions[label].append((cx, cy))
            
            # Count by category
            if category == "person" or label == "person":
                person_count += 1
            elif category == "vehicle" or label in ["car", "truck", "motorcycle", "bus"]:
                vehicle_count += 1
        
        analysis = FrameAnalysis(
            frame_number=frame_number,
            timestamp=timestamp,
            detections=detections,
            person_count=person_count,
            vehicle_count=vehicle_count,
            object_positions=dict(object_positions)
        )
        
        self.frame_history.append(analysis)

        if len(self.frame_history) > self._max_frame_history:
            self.frame_history = self.frame_history[-self._max_frame_history:]

        self._cleanup_old_data()
        return analysis
    
    # =========================================================================
    # Activity Detection
    # =========================================================================
    
    def detect_activities(
        self,
        current_frame: FrameAnalysis,
        previous_frames: Optional[List[FrameAnalysis]] = None
    ) -> List[DetectedActivity]:
        """
        Detect activities based on current and historical frames.
        
        Args:
            current_frame: Current frame analysis
            previous_frames: Optional list of previous frames for temporal analysis
        
        Returns:
            List of detected activities
        """
        activities = []
        
        if previous_frames is None:
            previous_frames = self.frame_history[-30:]  # Last 1 second at 30fps
        
        # Zone-based detections
        for zone in self.zones.values():
            zone_activities = self._check_zone_activities(
                zone, current_frame, previous_frames
            )
            activities.extend(zone_activities)
        
        # Crowd analysis
        crowd_activities = self._analyze_crowd(current_frame, previous_frames)
        activities.extend(crowd_activities)
        
        # Movement anomalies
        movement_activities = self._detect_movement_anomalies(
            current_frame, previous_frames
        )
        activities.extend(movement_activities)
        
        return activities
    
    def _check_zone_activities(
        self,
        zone: Zone,
        current_frame: FrameAnalysis,
        previous_frames: List[FrameAnalysis]
    ) -> List[DetectedActivity]:
        """Check for zone-specific activities"""
        activities = []
        
        # Count objects in zone
        objects_in_zone = []
        people_in_zone = 0
        
        for det in current_frame.detections:
            cx = (det.get("xmin", 0) + det.get("xmax", 1)) / 2
            cy = (det.get("ymin", 0) + det.get("ymax", 1)) / 2
            
            if self.point_in_zone(cx, cy, zone):
                objects_in_zone.append(det)
                if det.get("category") == "person" or det.get("label", "").lower() == "person":
                    people_in_zone += 1
        
        # Check max people limit
        if zone.max_people and people_in_zone > zone.max_people:
            activities.append(DetectedActivity(
                id=str(uuid.uuid4())[:8],
                activity_type=ActivityType.CROWD_FORMING,
                severity=AlertSeverity.HIGH if people_in_zone > zone.max_people * 1.5 else AlertSeverity.MEDIUM,
                timestamp=datetime.utcnow(),
                zone_id=zone.id,
                zone_name=zone.name,
                description=f"Zone capacity exceeded: {people_in_zone}/{zone.max_people} people",
                confidence=0.9,
                involved_objects=[{"type": "person", "count": people_in_zone}],
                metadata={"max_allowed": zone.max_people, "current_count": people_in_zone}
            ))
        
        # Check restricted zone intrusion
        if zone.zone_type == "restricted" and objects_in_zone:
            activities.append(DetectedActivity(
                id=str(uuid.uuid4())[:8],
                activity_type=ActivityType.INTRUSION,
                severity=AlertSeverity.CRITICAL,
                timestamp=datetime.utcnow(),
                zone_id=zone.id,
                zone_name=zone.name,
                description=f"Intrusion detected in restricted zone: {len(objects_in_zone)} objects",
                confidence=0.95,
                involved_objects=objects_in_zone,
                metadata={"object_count": len(objects_in_zone)}
            ))
        
        # Check for restricted objects
        for det in objects_in_zone:
            label = det.get("label", "").lower()
            if label in zone.restricted_objects:
                activities.append(DetectedActivity(
                    id=str(uuid.uuid4())[:8],
                    activity_type=ActivityType.INTRUSION,
                    severity=AlertSeverity.HIGH,
                    timestamp=datetime.utcnow(),
                    zone_id=zone.id,
                    zone_name=zone.name,
                    description=f"Restricted object detected: {label}",
                    confidence=det.get("confidence", 0.8),
                    involved_objects=[det],
                    metadata={"object_type": label}
                ))
        
        return activities
    
    def _analyze_crowd(
        self,
        current_frame: FrameAnalysis,
        previous_frames: List[FrameAnalysis]
    ) -> List[DetectedActivity]:
        """Analyze crowd dynamics"""
        activities = []
        
        if len(previous_frames) < 5:
            return activities
        
        # Calculate person count trend
        recent_counts = [f.person_count for f in previous_frames[-10:]]
        avg_recent = sum(recent_counts) / len(recent_counts) if recent_counts else 0
        
        # Rapid crowd forming
        if current_frame.person_count > avg_recent * 1.5 and current_frame.person_count > 5:
            activities.append(DetectedActivity(
                id=str(uuid.uuid4())[:8],
                activity_type=ActivityType.CROWD_FORMING,
                severity=AlertSeverity.MEDIUM,
                timestamp=datetime.utcnow(),
                zone_id=None,
                zone_name=None,
                description=f"Rapid crowd increase: {avg_recent:.0f} -> {current_frame.person_count} people",
                confidence=0.8,
                involved_objects=[],
                metadata={"previous_avg": avg_recent, "current": current_frame.person_count}
            ))
        
        # Rapid crowd dispersing
        if current_frame.person_count < avg_recent * 0.5 and avg_recent > 5:
            activities.append(DetectedActivity(
                id=str(uuid.uuid4())[:8],
                activity_type=ActivityType.CROWD_DISPERSING,
                severity=AlertSeverity.MEDIUM,
                timestamp=datetime.utcnow(),
                zone_id=None,
                zone_name=None,
                description=f"Rapid crowd decrease: {avg_recent:.0f} -> {current_frame.person_count} people",
                confidence=0.8,
                involved_objects=[],
                metadata={"previous_avg": avg_recent, "current": current_frame.person_count}
            ))
        
        return activities
    
    def _detect_movement_anomalies(
        self,
        current_frame: FrameAnalysis,
        previous_frames: List[FrameAnalysis]
    ) -> List[DetectedActivity]:
        """Detect unusual movement patterns"""
        activities = []
        
        if len(previous_frames) < 3:
            return activities
        
        # Check for rapid movement (potential running)
        if "person" in current_frame.object_positions:
            current_positions = current_frame.object_positions["person"]
            
            for prev_frame in reversed(previous_frames[-5:]):
                if "person" in prev_frame.object_positions:
                    prev_positions = prev_frame.object_positions["person"]
                    
                    # Calculate movement distances
                    for curr_pos in current_positions:
                        for prev_pos in prev_positions:
                            distance = math.sqrt(
                                (curr_pos[0] - prev_pos[0]) ** 2 +
                                (curr_pos[1] - prev_pos[1]) ** 2
                            )
                            time_diff = current_frame.timestamp - prev_frame.timestamp
                            
                            if time_diff > 0:
                                speed = distance / time_diff
                                
                                # High speed indicates running (threshold: 0.15 units/sec)
                                if speed > 0.15:
                                    activities.append(DetectedActivity(
                                        id=str(uuid.uuid4())[:8],
                                        activity_type=ActivityType.PERSON_RUNNING,
                                        severity=AlertSeverity.LOW,
                                        timestamp=datetime.utcnow(),
                                        zone_id=None,
                                        zone_name=None,
                                        description="Person running detected",
                                        confidence=0.7,
                                        involved_objects=[],
                                        metadata={"speed": speed}
                                    ))
                                    break
                    break
        
        return activities

    def _cleanup_old_data(self) -> None:
        """Enforce bounds and TTL on object_history and loiter_trackers."""
        now_ts = datetime.utcnow()
        ttl_cutoff = (now_ts - timedelta(seconds=self._object_history_ttl_seconds)).timestamp()

        # object_history: drop points older than TTL, then trim total entries per object
        for obj_id in list(self.object_history.keys()):
            self.object_history[obj_id] = [
                p for p in self.object_history[obj_id]
                if p[2] >= ttl_cutoff
            ]
            if not self.object_history[obj_id]:
                del self.object_history[obj_id]

        total_entries = sum(len(v) for v in self.object_history.values())
        max_per_object = 200
        if total_entries > self._max_object_history_entries:
            for obj_id in list(self.object_history.keys()):
                points = self.object_history[obj_id]
                if len(points) <= max_per_object:
                    continue
                points.sort(key=lambda p: p[2])
                self.object_history[obj_id] = points[-max_per_object:]
            total_entries = sum(len(v) for v in self.object_history.values())
            while total_entries > self._max_object_history_entries and self.object_history:
                # Remove object with most points
                worst = max(self.object_history.items(), key=lambda x: len(x[1]))
                obj_id, points = worst
                del self.object_history[obj_id]
                total_entries -= len(points)

        # loiter_trackers: cap entries per zone (evict oldest by enter_time)
        for zone_id in list(self.loiter_trackers.keys()):
            d = self.loiter_trackers[zone_id]
            if len(d) <= self._max_loiter_entries_per_zone:
                continue
            # enter_time may be datetime or timestamp
            by_time = sorted(d.items(), key=lambda x: x[1])
            for obj_id, _ in by_time[: len(d) - self._max_loiter_entries_per_zone]:
                del d[obj_id]

    # =========================================================================
    # Video Analysis
    # =========================================================================

    def analyze_video_frames(
        self,
        frame_detections: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Analyze a sequence of video frames for activities.
        
        Args:
            frame_detections: List of frame detection results, each containing:
                - frame_number: int
                - timestamp: float (seconds)
                - detections: List of detection dicts
        
        Returns:
            Summary of detected activities
        """
        all_activities = []
        
        for frame_data in frame_detections:
            frame_analysis = self.analyze_frame(
                frame_number=frame_data.get("frame_number", 0),
                timestamp=frame_data.get("timestamp", 0),
                detections=frame_data.get("detections", [])
            )
            
            activities = self.detect_activities(frame_analysis)
            all_activities.extend(activities)
        
        # Aggregate and deduplicate activities
        aggregated = self._aggregate_activities(all_activities)
        
        return {
            "total_frames_analyzed": len(frame_detections),
            "total_activities": len(all_activities),
            "unique_activities": len(aggregated),
            "activities": [
                {
                    "id": a.id,
                    "type": a.activity_type.value,
                    "severity": a.severity.value,
                    "description": a.description,
                    "confidence": a.confidence,
                    "zone": a.zone_name,
                    "timestamp": a.timestamp.isoformat(),
                    "metadata": a.metadata
                }
                for a in aggregated
            ],
            "summary": {
                "critical": sum(1 for a in aggregated if a.severity == AlertSeverity.CRITICAL),
                "high": sum(1 for a in aggregated if a.severity == AlertSeverity.HIGH),
                "medium": sum(1 for a in aggregated if a.severity == AlertSeverity.MEDIUM),
                "low": sum(1 for a in aggregated if a.severity == AlertSeverity.LOW),
            }
        }
    
    def _aggregate_activities(
        self,
        activities: List[DetectedActivity]
    ) -> List[DetectedActivity]:
        """Aggregate similar activities to reduce noise"""
        if not activities:
            return []
        
        # Group by type and zone
        groups: Dict[str, List[DetectedActivity]] = defaultdict(list)
        
        for activity in activities:
            key = f"{activity.activity_type.value}_{activity.zone_id or 'global'}"
            groups[key].append(activity)
        
        # Take highest severity from each group
        aggregated = []
        for group_activities in groups.values():
            # Sort by severity (critical first)
            severity_order = {
                AlertSeverity.CRITICAL: 0,
                AlertSeverity.HIGH: 1,
                AlertSeverity.MEDIUM: 2,
                AlertSeverity.LOW: 3
            }
            sorted_activities = sorted(
                group_activities,
                key=lambda a: severity_order.get(a.severity, 4)
            )
            aggregated.append(sorted_activities[0])
        
        return aggregated
    
    def reset(self):
        """Reset all tracking state"""
        self.frame_history.clear()
        self.object_history.clear()
        self.loiter_trackers.clear()


# Singleton instance
_activity_service: Optional[ActivityDetectionService] = None


def get_activity_detector() -> ActivityDetectionService:
    """Get singleton ActivityDetectionService instance"""
    global _activity_service
    if _activity_service is None:
        _activity_service = ActivityDetectionService()
    return _activity_service
