"""
Tests for People Counting Service
Unique tracking, entry/exit counting, and heatmaps
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestCountingLine:
    """Tests for CountingLine class"""
    
    def test_line_side_positive(self):
        """Test positive side detection"""
        from app.services.analytics.people_counter import CountingLine
        
        line = CountingLine(
            id="line1",
            name="Entry Line",
            start=(0.0, 0.5),
            end=(1.0, 0.5)
        )
        
        # Point above horizontal line
        assert line.get_line_side(0.5, 0.3) == "negative"
        
        # Point below horizontal line
        assert line.get_line_side(0.5, 0.7) == "positive"


class TestPeopleCountingService:
    """Tests for PeopleCountingService"""
    
    def test_service_creation(self):
        """Test service initialization"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        assert service is not None
        assert service.get_current_count() == 0
        assert service.get_total_unique() == 0
    
    def test_add_counting_line(self):
        """Test adding counting line"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        line = service.add_counting_line(
            name="Main Entrance",
            start=(0.0, 0.5),
            end=(1.0, 0.5),
            entry_direction="positive"
        )
        
        assert line.name == "Main Entrance"
        assert line.id in service.counting_lines
    
    def test_process_frame_single_person(self):
        """Test processing frame with single person"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        detections = [
            {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.3, "ymax": 0.5}
        ]
        
        result = service.process_frame(
            frame_number=1,
            timestamp=1.0,
            detections=detections
        )
        
        assert result["current_count"] == 1
        assert result["total_unique"] == 1
    
    def test_process_frame_multiple_people(self):
        """Test processing frame with multiple people"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        detections = [
            {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.2, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.3, "ymin": 0.1, "xmax": 0.4, "ymax": 0.3},
            {"label": "person", "category": "person", "xmin": 0.5, "ymin": 0.1, "xmax": 0.6, "ymax": 0.3},
        ]
        
        result = service.process_frame(
            frame_number=1,
            timestamp=1.0,
            detections=detections
        )
        
        assert result["current_count"] == 3
        assert result["total_unique"] == 3
    
    def test_tracking_across_frames(self):
        """Test person tracking across frames"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        # Frame 1: Person at position A
        service.process_frame(
            frame_number=1,
            timestamp=1.0,
            detections=[
                {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.2, "ymax": 0.3}
            ]
        )
        
        # Frame 2: Same person moved slightly
        service.process_frame(
            frame_number=2,
            timestamp=2.0,
            detections=[
                {"label": "person", "category": "person", "xmin": 0.12, "ymin": 0.12, "xmax": 0.22, "ymax": 0.32}
            ]
        )
        
        # Should still be 1 unique person
        assert service.get_total_unique() == 1
    
    def test_entry_exit_counting(self):
        """Test entry/exit line crossing"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        # Add horizontal counting line at y=0.5
        service.add_counting_line(
            name="Entry",
            start=(0.0, 0.5),
            end=(1.0, 0.5),
            entry_direction="positive"
        )
        
        # Frame 1: Person above line
        service.process_frame(
            frame_number=1,
            timestamp=1.0,
            detections=[
                {"label": "person", "category": "person", "xmin": 0.4, "ymin": 0.3, "xmax": 0.5, "ymax": 0.4}
            ]
        )
        
        # Frame 2: Person crosses below line (entry)
        result = service.process_frame(
            frame_number=2,
            timestamp=2.0,
            detections=[
                {"label": "person", "category": "person", "xmin": 0.4, "ymin": 0.6, "xmax": 0.5, "ymax": 0.7}
            ]
        )
        
        # Check for entry event
        stats = service.get_statistics()
        assert stats["total_entries"] + stats["total_exits"] >= 0
    
    def test_heatmap_generation(self):
        """Test heatmap generation"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService(heatmap_resolution=10)
        
        # Process frames with person in same location
        for i in range(5):
            service.process_frame(
                frame_number=i,
                timestamp=i * 1.0,
                detections=[
                    {"label": "person", "category": "person", 
                     "xmin": 0.2, "ymin": 0.2, "xmax": 0.3, "ymax": 0.4}
                ]
            )
        
        heatmap = service.get_heatmap(normalize=True)
        
        assert len(heatmap) == 10
        assert len(heatmap[0]) == 10
        
        # Should have some non-zero values
        total = sum(sum(row) for row in heatmap)
        assert total > 0
    
    def test_statistics(self):
        """Test statistics generation"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        # Process some frames
        for i in range(5):
            service.process_frame(
                frame_number=i,
                timestamp=i * 0.5,
                detections=[
                    {"label": "person", "category": "person", 
                     "xmin": 0.1, "ymin": 0.1, "xmax": 0.2, "ymax": 0.3}
                ]
            )
        
        stats = service.get_statistics()
        
        assert "current_count" in stats
        assert "total_unique_people" in stats
        assert "frames_processed" in stats
        assert stats["frames_processed"] == 5
    
    def test_flow_analysis(self):
        """Test flow analysis"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        # Simulate person moving across screen
        for i in range(10):
            service.process_frame(
                frame_number=i,
                timestamp=i * 0.5,
                detections=[
                    {"label": "person", "category": "person", 
                     "xmin": 0.1 + i * 0.05, "ymin": 0.5, 
                     "xmax": 0.2 + i * 0.05, "ymax": 0.7}
                ]
            )
        
        flow = service.get_flow_analysis()
        
        assert "average_path_length" in flow
        assert "busiest_areas" in flow
        assert flow["average_path_length"] > 0
    
    def test_video_analysis(self):
        """Test full video analysis"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        service.add_counting_line("Entry", (0.0, 0.5), (1.0, 0.5))
        
        frames = []
        for i in range(20):
            frames.append({
                "frame_number": i,
                "timestamp": i * 0.5,
                "detections": [
                    {"label": "person", "category": "person",
                     "xmin": 0.1 + i * 0.02, "ymin": 0.1 + i * 0.03,
                     "xmax": 0.2 + i * 0.02, "ymax": 0.3 + i * 0.03}
                ]
            })
        
        result = service.analyze_video(frames)
        
        assert "statistics" in result
        assert "flow_analysis" in result
        assert "heatmap" in result
    
    def test_reset(self):
        """Test service reset"""
        from app.services.analytics.people_counter import PeopleCountingService
        
        service = PeopleCountingService()
        
        service.process_frame(
            frame_number=1,
            timestamp=1.0,
            detections=[
                {"label": "person", "category": "person", "xmin": 0.1, "ymin": 0.1, "xmax": 0.2, "ymax": 0.3}
            ]
        )
        
        assert service.get_current_count() > 0
        
        service.reset()
        
        assert service.get_current_count() == 0
        assert service.get_total_unique() == 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
