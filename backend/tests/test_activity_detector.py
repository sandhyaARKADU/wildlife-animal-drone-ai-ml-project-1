"""
Tests for Activity Detection Service
Zone-based monitoring, intrusion detection, and anomaly detection
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestZone:
    """Tests for Zone class"""
    
    def test_zone_creation(self):
        """Test zone creation"""
        from app.services.security.activity_detector import Zone
        
        zone = Zone(
            id="zone1",
            name="Test Zone",
            coordinates=[(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)],
            zone_type="restricted"
        )
        
        assert zone.id == "zone1"
        assert zone.name == "Test Zone"
        assert zone.zone_type == "restricted"


class TestActivityDetectionService:
    """Tests for ActivityDetectionService"""
    
    def test_service_creation(self):
        """Test service initialization"""
        from app.services.security.activity_detector import ActivityDetectionService
        
        service = ActivityDetectionService()
        assert service is not None
        assert len(service.zones) == 0
    
    def test_add_zone(self):
        """Test adding a zone"""
        from app.services.security.activity_detector import ActivityDetectionService, Zone
        
        service = ActivityDetectionService()
        zone = Zone(
            id="test_zone",
            name="Test Zone",
            coordinates=[(0.0, 0.0), (0.5, 0.0), (0.5, 0.5), (0.0, 0.5)]
        )
        
        service.add_zone(zone)
        assert "test_zone" in service.zones
    
    def test_create_zone_from_polygon(self):
        """Test zone creation from polygon"""
        from app.services.security.activity_detector import ActivityDetectionService
        
        service = ActivityDetectionService()
        zone = service.create_zone_from_polygon(
            name="Entry Zone",
            coordinates=[(0.0, 0.0), (0.3, 0.0), (0.3, 0.3), (0.0, 0.3)],
            zone_type="entry"
        )
        
        assert zone.name == "Entry Zone"
        assert zone.zone_type == "entry"
        assert zone.id in service.zones
    
    def test_point_in_zone(self):
        """Test point-in-zone detection"""
        from app.services.security.activity_detector import ActivityDetectionService, Zone
        
        service = ActivityDetectionService()
        zone = Zone(
            id="test",
            name="Test",
            coordinates=[(0.0, 0.0), (0.5, 0.0), (0.5, 0.5), (0.0, 0.5)]
        )
        
        # Point inside zone
        assert service.point_in_zone(0.25, 0.25, zone) is True
        
        # Point outside zone
        assert service.point_in_zone(0.75, 0.75, zone) is False
    
    def test_analyze_frame(self):
        """Test frame analysis"""
        from app.services.security.activity_detector import ActivityDetectionService
        
        service = ActivityDetectionService()
        
        detections = [
            {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.3, "ymax": 0.5},
            {"label": "car", "category": "vehicle", "xmin": 0.5, "ymin": 0.5, "xmax": 0.7, "ymax": 0.8},
        ]
        
        result = service.analyze_frame(
            frame_number=1,
            timestamp=1.0,
            detections=detections
        )
        
        assert result.frame_number == 1
        assert result.person_count == 1
        assert result.vehicle_count == 1
    
    def test_intrusion_detection(self):
        """Test intrusion detection in restricted zone"""
        from app.services.security.activity_detector import (
            ActivityDetectionService, Zone, ActivityType
        )
        
        service = ActivityDetectionService()
        
        # Create restricted zone
        zone = Zone(
            id="restricted",
            name="Restricted Area",
            coordinates=[(0.0, 0.0), (0.5, 0.0), (0.5, 0.5), (0.0, 0.5)],
            zone_type="restricted"
        )
        service.add_zone(zone)
        
        # Detection inside restricted zone
        detections = [
            {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.3, "ymax": 0.4}
        ]
        
        frame = service.analyze_frame(frame_number=1, timestamp=1.0, detections=detections)
        activities = service.detect_activities(frame)
        
        # Should detect intrusion
        intrusion_activities = [a for a in activities if a.activity_type == ActivityType.INTRUSION]
        assert len(intrusion_activities) > 0
    
    def test_crowd_forming_detection(self):
        """Test crowd forming detection"""
        from app.services.security.activity_detector import (
            ActivityDetectionService, Zone, ActivityType
        )
        
        service = ActivityDetectionService()
        
        # Create zone with max people limit
        zone = Zone(
            id="lobby",
            name="Lobby",
            coordinates=[(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)],
            zone_type="monitoring",
            max_people=3
        )
        service.add_zone(zone)
        
        # 5 people in zone (exceeds limit of 3)
        detections = [
            {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.2, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.2, "ymin": 0.1, "xmax": 0.3, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.3, "ymin": 0.1, "xmax": 0.4, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.4, "ymin": 0.1, "xmax": 0.5, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.5, "ymin": 0.1, "xmax": 0.6, "ymax": 0.3},
        ]
        
        frame = service.analyze_frame(frame_number=1, timestamp=1.0, detections=detections)
        activities = service.detect_activities(frame)
        
        # Should detect crowd forming
        crowd_activities = [a for a in activities if a.activity_type == ActivityType.CROWD_FORMING]
        assert len(crowd_activities) > 0
    
    def test_video_analysis(self):
        """Test full video analysis"""
        from app.services.security.activity_detector import ActivityDetectionService
        
        service = ActivityDetectionService()
        
        # Create monitoring zone
        service.create_zone_from_polygon(
            name="Main Area",
            coordinates=[(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)],
            zone_type="monitoring",
            max_people=5
        )
        
        # Simulate multiple frames
        frames = []
        for i in range(10):
            frames.append({
                "frame_number": i,
                "timestamp": i * 0.5,
                "detections": [
                    {"label": "person", "category": "person", 
                     "xmin": 0.1 + i * 0.05, "ymin": 0.1, "xmax": 0.2 + i * 0.05, "ymax": 0.4}
                ]
            })
        
        result = service.analyze_video_frames(frames)
        
        assert result["total_frames_analyzed"] == 10
        assert "activities" in result
        assert "summary" in result
    
    def test_reset(self):
        """Test service reset"""
        from app.services.security.activity_detector import ActivityDetectionService
        
        service = ActivityDetectionService()
        
        # Add some data
        service.analyze_frame(
            frame_number=1,
            timestamp=1.0,
            detections=[{"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.3, "ymax": 0.5}]
        )
        
        assert len(service.frame_history) > 0
        
        service.reset()
        
        assert len(service.frame_history) == 0


class TestActivityTypes:
    """Tests for activity types"""
    
    def test_activity_type_values(self):
        """Test activity type enum values"""
        from app.services.security.activity_detector import ActivityType
        
        assert ActivityType.INTRUSION.value == "intrusion"
        assert ActivityType.LOITERING.value == "loitering"
        assert ActivityType.CROWD_FORMING.value == "crowd_forming"
    
    def test_alert_severity_values(self):
        """Test alert severity enum values"""
        from app.services.security.activity_detector import AlertSeverity
        
        assert AlertSeverity.LOW.value == "low"
        assert AlertSeverity.CRITICAL.value == "critical"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
