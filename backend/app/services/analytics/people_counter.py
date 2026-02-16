"""
People Counting and Tracking Service
Unique person tracking, entry/exit counting, and heatmap generation
"""
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass, field
from collections import defaultdict
import math


@dataclass
class TrackedPerson:
    """Tracked person with unique ID"""
    id: str
    first_seen: datetime
    last_seen: datetime
    positions: List[Tuple[float, float, float]]  # (x, y, timestamp)
    entry_point: Optional[str] = None
    exit_point: Optional[str] = None
    dwell_time_seconds: float = 0
    path_length: float = 0
    
    def add_position(self, x: float, y: float, timestamp: float):
        """Add a new position"""
        if self.positions:
            last_x, last_y, _ = self.positions[-1]
            distance = math.sqrt((x - last_x) ** 2 + (y - last_y) ** 2)
            self.path_length += distance
        
        self.positions.append((x, y, timestamp))
        self.last_seen = datetime.utcnow()
        self.dwell_time_seconds = (self.last_seen - self.first_seen).total_seconds()


@dataclass
class CountingLine:
    """Virtual line for entry/exit counting"""
    id: str
    name: str
    # Line endpoints (normalized 0-1)
    start: Tuple[float, float]
    end: Tuple[float, float]
    # Direction for in/out (perpendicular to line)
    # positive = crossing from left to right of line direction
    entry_direction: str = "positive"  # "positive" or "negative"
    
    def get_line_side(self, x: float, y: float) -> str:
        """Determine which side of the line a point is on"""
        # Cross product to determine side
        x1, y1 = self.start
        x2, y2 = self.end
        
        cross = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)
        
        if cross > 0:
            return "positive"
        elif cross < 0:
            return "negative"
        return "on_line"


@dataclass
class HeatmapCell:
    """Cell in the heatmap grid"""
    row: int
    col: int
    count: int = 0
    total_dwell_time: float = 0


class PeopleCountingService:
    """
    Service for counting and tracking people in video streams.
    
    Features:
    - Unique person tracking across frames
    - Entry/exit counting with virtual lines
    - Dwell time analysis
    - Heatmap generation
    - Flow analysis
    """
    
    def __init__(
        self,
        iou_threshold: float = 0.3,
        max_missing_frames: int = 30,
        heatmap_resolution: int = 20,
        max_tracked_people: int = 500,
        max_people_history: int = 2000,
        tracked_ttl_seconds: float = 300.0,
        hourly_counts_max_keys: int = 48,
    ):
        """
        Initialize the people counting service.

        Args:
            iou_threshold: IoU threshold for matching detections
            max_missing_frames: Max frames before considering a person left
            heatmap_resolution: Grid resolution for heatmap (NxN)
            max_tracked_people: Max active tracked people; evict oldest by last_seen
            max_people_history: Max size of people_history; drop oldest when exceeded
            tracked_ttl_seconds: Evict tracked person if not seen for this many seconds
            hourly_counts_max_keys: Keep only this many recent hour keys
        """
        self.iou_threshold = iou_threshold
        self.max_missing_frames = max_missing_frames
        self.heatmap_resolution = heatmap_resolution
        self.max_tracked_people = max_tracked_people
        self.max_people_history = max_people_history
        self.tracked_ttl_seconds = tracked_ttl_seconds
        self.hourly_counts_max_keys = hourly_counts_max_keys

        # Tracking state
        self.tracked_people: Dict[str, TrackedPerson] = {}
        self.counting_lines: Dict[str, CountingLine] = {}
        self.frame_count = 0
        self.last_positions: Dict[str, Tuple[float, float]] = {}

        # Counts
        self.entry_counts: Dict[str, int] = defaultdict(int)
        self.exit_counts: Dict[str, int] = defaultdict(int)
        self.total_unique_people = 0

        # Heatmap
        self.heatmap: List[List[int]] = [
            [0] * heatmap_resolution for _ in range(heatmap_resolution)
        ]

        # Historical data
        self.hourly_counts: Dict[str, int] = defaultdict(int)  # hour -> count
        self.people_history: List[TrackedPerson] = []
    
    # =========================================================================
    # Counting Line Management
    # =========================================================================
    
    def add_counting_line(
        self,
        name: str,
        start: Tuple[float, float],
        end: Tuple[float, float],
        entry_direction: str = "positive"
    ) -> CountingLine:
        """Add a virtual counting line"""
        line = CountingLine(
            id=str(uuid.uuid4())[:8],
            name=name,
            start=start,
            end=end,
            entry_direction=entry_direction
        )
        self.counting_lines[line.id] = line
        return line
    
    def remove_counting_line(self, line_id: str) -> bool:
        """Remove a counting line"""
        if line_id in self.counting_lines:
            del self.counting_lines[line_id]
            return True
        return False
    
    # =========================================================================
    # Frame Processing
    # =========================================================================
    
    def process_frame(
        self,
        frame_number: int,
        timestamp: float,
        detections: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Process a single frame for people counting.
        
        Args:
            frame_number: Frame index
            timestamp: Timestamp in seconds
            detections: List of detection dicts
        
        Returns:
            Frame processing result with counts and events
        """
        self.frame_count += 1
        
        # Filter person detections
        person_detections = [
            d for d in detections
            if d.get("category") == "person" or d.get("label", "").lower() == "person"
        ]
        
        # Match detections to tracked people
        matched, unmatched_dets, unmatched_tracks = self._match_detections(
            person_detections, timestamp
        )
        
        events = []
        
        # Update matched tracks
        for det, track_id in matched:
            cx = (det.get("xmin", 0) + det.get("xmax", 1)) / 2
            cy = (det.get("ymin", 0) + det.get("ymax", 1)) / 2
            
            person = self.tracked_people[track_id]
            
            # Check for line crossings
            if track_id in self.last_positions:
                last_x, last_y = self.last_positions[track_id]
                crossing = self._check_line_crossing(last_x, last_y, cx, cy)
                if crossing:
                    events.append(crossing)
            
            person.add_position(cx, cy, timestamp)
            self.last_positions[track_id] = (cx, cy)
            
            # Update heatmap
            self._update_heatmap(cx, cy)
        
        # Create new tracks for unmatched detections
        for det in unmatched_dets:
            cx = (det.get("xmin", 0) + det.get("xmax", 1)) / 2
            cy = (det.get("ymin", 0) + det.get("ymax", 1)) / 2
            
            person = TrackedPerson(
                id=str(uuid.uuid4())[:8],
                first_seen=datetime.utcnow(),
                last_seen=datetime.utcnow(),
                positions=[(cx, cy, timestamp)]
            )
            
            self.tracked_people[person.id] = person
            self.last_positions[person.id] = (cx, cy)
            self.total_unique_people += 1
            
            # Update heatmap
            self._update_heatmap(cx, cy)
        
        # Handle lost tracks
        for track_id in unmatched_tracks:
            person = self.tracked_people[track_id]
            frames_missing = self.frame_count - len(person.positions)

            if frames_missing > self.max_missing_frames:
                # Person has left the scene
                self.people_history.append(person)
                del self.tracked_people[track_id]
                if track_id in self.last_positions:
                    del self.last_positions[track_id]

        self._evict_and_trim()

        # Update hourly counts
        hour_key = datetime.utcnow().strftime("%Y-%m-%d-%H")
        self.hourly_counts[hour_key] = len(self.tracked_people)

        return {
            "frame_number": frame_number,
            "timestamp": timestamp,
            "current_count": len(self.tracked_people),
            "total_unique": self.total_unique_people,
            "events": events,
            "entry_counts": dict(self.entry_counts),
            "exit_counts": dict(self.exit_counts),
        }
    
    def _match_detections(
        self,
        detections: List[Dict[str, Any]],
        timestamp: float
    ) -> Tuple[List[Tuple[Dict, str]], List[Dict], List[str]]:
        """Match detections to existing tracks using IoU"""
        matched = []
        unmatched_dets = list(detections)
        unmatched_tracks = list(self.tracked_people.keys())
        
        if not detections or not self.tracked_people:
            return matched, unmatched_dets, unmatched_tracks
        
        # Calculate IoU for all pairs
        for det in detections:
            det_cx = (det.get("xmin", 0) + det.get("xmax", 1)) / 2
            det_cy = (det.get("ymin", 0) + det.get("ymax", 1)) / 2
            
            best_match = None
            best_distance = float('inf')
            
            for track_id, (last_x, last_y) in self.last_positions.items():
                if track_id not in unmatched_tracks:
                    continue
                
                distance = math.sqrt(
                    (det_cx - last_x) ** 2 + (det_cy - last_y) ** 2
                )
                
                # Use distance-based matching (closer is better)
                if distance < best_distance and distance < 0.2:  # Max 20% of frame
                    best_distance = distance
                    best_match = track_id
            
            if best_match:
                matched.append((det, best_match))
                unmatched_dets.remove(det)
                unmatched_tracks.remove(best_match)
        
        return matched, unmatched_dets, unmatched_tracks
    
    def _check_line_crossing(
        self,
        x1: float, y1: float,
        x2: float, y2: float
    ) -> Optional[Dict[str, Any]]:
        """Check if movement crosses any counting line"""
        for line in self.counting_lines.values():
            side1 = line.get_line_side(x1, y1)
            side2 = line.get_line_side(x2, y2)
            
            if side1 != side2 and side1 != "on_line" and side2 != "on_line":
                # Line was crossed
                if side2 == line.entry_direction:
                    self.entry_counts[line.id] += 1
                    return {
                        "type": "entry",
                        "line_id": line.id,
                        "line_name": line.name,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                else:
                    self.exit_counts[line.id] += 1
                    return {
                        "type": "exit",
                        "line_id": line.id,
                        "line_name": line.name,
                        "timestamp": datetime.utcnow().isoformat()
                    }
        
        return None
    
    def _update_heatmap(self, x: float, y: float):
        """Update heatmap with position"""
        # Map position to grid cell
        col = min(int(x * self.heatmap_resolution), self.heatmap_resolution - 1)
        row = min(int(y * self.heatmap_resolution), self.heatmap_resolution - 1)
        
        if 0 <= row < self.heatmap_resolution and 0 <= col < self.heatmap_resolution:
            self.heatmap[row][col] += 1

    def _evict_and_trim(self) -> None:
        """Enforce bounds and TTL: evict stale/old tracked people, cap history and hourly counts."""
        now = datetime.utcnow()
        ttl_cutoff = now - timedelta(seconds=self.tracked_ttl_seconds)

        # Evict by TTL: remove tracked people not seen since ttl_cutoff
        to_remove = [
            tid for tid, p in self.tracked_people.items()
            if p.last_seen < ttl_cutoff
        ]
        for track_id in to_remove:
            person = self.tracked_people.pop(track_id, None)
            if person is not None:
                self.people_history.append(person)
            self.last_positions.pop(track_id, None)

        # Evict by max_tracked_people: remove oldest by last_seen until under 90% of max
        target_max = max(1, int(self.max_tracked_people * 0.9))
        if len(self.tracked_people) > target_max:
            by_last_seen = sorted(
                self.tracked_people.items(),
                key=lambda x: x[1].last_seen
            )
            for track_id, person in by_last_seen[: len(self.tracked_people) - target_max]:
                self.people_history.append(person)
                del self.tracked_people[track_id]
                self.last_positions.pop(track_id, None)

        # Cap people_history
        if len(self.people_history) > self.max_people_history:
            self.people_history = self.people_history[-self.max_people_history:]

        # Trim hourly_counts to last N keys (keep most recent)
        if len(self.hourly_counts) > self.hourly_counts_max_keys:
            keys_sorted = sorted(self.hourly_counts.keys(), reverse=True)
            for k in keys_sorted[self.hourly_counts_max_keys:]:
                del self.hourly_counts[k]

    # =========================================================================
    # Analytics
    # =========================================================================
    
    def get_current_count(self) -> int:
        """Get current number of people in scene"""
        return len(self.tracked_people)
    
    def get_total_unique(self) -> int:
        """Get total unique people seen"""
        return self.total_unique_people
    
    def get_heatmap(self, normalize: bool = True) -> List[List[float]]:
        """
        Get the accumulated heatmap.
        
        Args:
            normalize: Normalize values to 0-1 range
        
        Returns:
            2D grid of density values
        """
        if not normalize:
            return self.heatmap
        
        max_val = max(max(row) for row in self.heatmap) or 1
        return [
            [cell / max_val for cell in row]
            for row in self.heatmap
        ]
    
    def get_statistics(self) -> Dict[str, Any]:
        """Get comprehensive statistics"""
        # Calculate average dwell time
        all_people = list(self.tracked_people.values()) + self.people_history
        avg_dwell = 0
        if all_people:
            total_dwell = sum(p.dwell_time_seconds for p in all_people)
            avg_dwell = total_dwell / len(all_people)
        
        # Calculate total entries/exits
        total_entries = sum(self.entry_counts.values())
        total_exits = sum(self.exit_counts.values())
        
        return {
            "current_count": len(self.tracked_people),
            "total_unique_people": self.total_unique_people,
            "total_entries": total_entries,
            "total_exits": total_exits,
            "net_flow": total_entries - total_exits,
            "average_dwell_time_seconds": avg_dwell,
            "frames_processed": self.frame_count,
            "counting_lines": len(self.counting_lines),
            "entry_counts_by_line": dict(self.entry_counts),
            "exit_counts_by_line": dict(self.exit_counts),
        }
    
    def get_flow_analysis(self) -> Dict[str, Any]:
        """Analyze people flow patterns"""
        # Calculate average path length
        all_people = list(self.tracked_people.values()) + self.people_history
        
        if not all_people:
            return {
                "average_path_length": 0,
                "average_speed": 0,
                "busiest_areas": [],
                "flow_direction": "unknown"
            }
        
        avg_path = sum(p.path_length for p in all_people) / len(all_people)
        
        # Calculate average speed
        avg_speed = 0
        people_with_time = [p for p in all_people if p.dwell_time_seconds > 0]
        if people_with_time:
            avg_speed = sum(
                p.path_length / p.dwell_time_seconds 
                for p in people_with_time
            ) / len(people_with_time)
        
        # Find busiest areas from heatmap
        busiest = []
        for row_idx, row in enumerate(self.heatmap):
            for col_idx, val in enumerate(row):
                if val > 0:
                    busiest.append({
                        "row": row_idx,
                        "col": col_idx,
                        "count": val,
                        "x": (col_idx + 0.5) / self.heatmap_resolution,
                        "y": (row_idx + 0.5) / self.heatmap_resolution,
                    })
        
        busiest.sort(key=lambda x: x["count"], reverse=True)
        
        return {
            "average_path_length": avg_path,
            "average_speed": avg_speed,
            "busiest_areas": busiest[:5],
            "total_tracked": len(all_people)
        }
    
    def analyze_video(
        self,
        frame_detections: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Analyze a complete video for people counting.
        
        Args:
            frame_detections: List of frame detection results
        
        Returns:
            Complete analysis results
        """
        events = []
        
        for frame_data in frame_detections:
            result = self.process_frame(
                frame_number=frame_data.get("frame_number", 0),
                timestamp=frame_data.get("timestamp", 0),
                detections=frame_data.get("detections", [])
            )
            events.extend(result.get("events", []))
        
        return {
            "statistics": self.get_statistics(),
            "flow_analysis": self.get_flow_analysis(),
            "heatmap": self.get_heatmap(normalize=True),
            "events": events,
            "peak_count": max(
                len(self.tracked_people),
                max((p.id for p in self.people_history), default=0) if self.people_history else 0
            ),
        }
    
    def reset(self):
        """Reset all tracking state"""
        self.tracked_people.clear()
        self.last_positions.clear()
        self.entry_counts.clear()
        self.exit_counts.clear()
        self.total_unique_people = 0
        self.frame_count = 0
        self.heatmap = [
            [0] * self.heatmap_resolution 
            for _ in range(self.heatmap_resolution)
        ]
        self.people_history.clear()


# Singleton instance
_people_counter: Optional[PeopleCountingService] = None


def get_people_counter() -> PeopleCountingService:
    """Get singleton PeopleCountingService instance"""
    global _people_counter
    if _people_counter is None:
        _people_counter = PeopleCountingService()
    return _people_counter
