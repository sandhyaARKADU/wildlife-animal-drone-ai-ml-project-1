"""
VisionAI Platform - SDK Data Models
"""
from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any
from datetime import datetime


@dataclass
class BoundingBox:
    """Bounding box for a detected object."""
    xmin: float
    ymin: float
    xmax: float
    ymax: float
    label: str
    confidence: float
    category: str = "other"
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "BoundingBox":
        return cls(
            xmin=data.get("xmin", 0),
            ymin=data.get("ymin", 0),
            xmax=data.get("xmax", 0),
            ymax=data.get("ymax", 0),
            label=data.get("label", ""),
            confidence=data.get("confidence", 0),
            category=data.get("category", "other"),
        )


@dataclass
class Detection:
    """Detection result from image/video analysis."""
    id: str
    species: Optional[str] = None
    count: int = 0
    confidence: float = 0.0
    behavior: Optional[str] = None
    description: Optional[str] = None
    scene_summary: Optional[str] = None
    bounding_boxes: List[BoundingBox] = field(default_factory=list)
    primary_objects: Optional[Dict[str, Any]] = None
    environment: Optional[Dict[str, Any]] = None
    analysis_mode: Optional[str] = None
    timestamp: Optional[str] = None
    source_file: Optional[str] = None
    frame_number: Optional[int] = None
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Detection":
        boxes = [BoundingBox.from_dict(b) for b in data.get("bounding_boxes", [])]
        return cls(
            id=data.get("id", ""),
            species=data.get("species"),
            count=data.get("count", 0),
            confidence=data.get("confidence", 0),
            behavior=data.get("behavior"),
            description=data.get("description"),
            scene_summary=data.get("scene_summary"),
            bounding_boxes=boxes,
            primary_objects=data.get("primary_objects"),
            environment=data.get("environment"),
            analysis_mode=data.get("analysis_mode"),
            timestamp=data.get("timestamp"),
            source_file=data.get("source_file"),
            frame_number=data.get("frame_number"),
        )


@dataclass
class AnalysisResult:
    """Result from single image analysis."""
    success: bool
    detection: Detection
    analysis_method: str
    decision_factors: Optional[Dict[str, Any]] = None
    images: Optional[Dict[str, str]] = None
    environment_analysis_id: Optional[str] = None
    message: Optional[str] = None
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AnalysisResult":
        detection_data = data.get("detection", {})
        return cls(
            success=data.get("success", False),
            detection=Detection.from_dict(detection_data),
            analysis_method=data.get("analysis_method", "unknown"),
            decision_factors=data.get("decision_factors"),
            images=data.get("images"),
            environment_analysis_id=data.get("environment_analysis_id"),
            message=data.get("message"),
        )


@dataclass
class VideoMetadata:
    """Video file metadata."""
    filename: str
    duration_seconds: float
    fps: float
    resolution: str
    total_frames: int = 0
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "VideoMetadata":
        return cls(
            filename=data.get("filename", ""),
            duration_seconds=data.get("duration_seconds", 0),
            fps=data.get("fps", 0),
            resolution=data.get("resolution", ""),
            total_frames=data.get("total_frames", 0),
        )


@dataclass
class VideoSummary:
    """Summary of video analysis."""
    overall_description: str
    key_observations: List[str]
    scene_type: str
    confidence: float
    frames_with_detections: int = 0
    duration_seconds: float = 0
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "VideoSummary":
        return cls(
            overall_description=data.get("overall_description", ""),
            key_observations=data.get("key_observations", []),
            scene_type=data.get("scene_type", "unknown"),
            confidence=data.get("confidence", 0),
            frames_with_detections=data.get("frames_with_detections", 0),
            duration_seconds=data.get("duration_seconds", 0),
        )


@dataclass
class VideoAnalysisResult:
    """Result from video analysis."""
    success: bool
    video_metadata: VideoMetadata
    analysis_summary: Dict[str, Any]
    video_summary: VideoSummary
    aggregated_objects: Dict[str, Any]
    detections: List[Detection]
    message: Optional[str] = None
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "VideoAnalysisResult":
        detections = [Detection.from_dict(d) for d in data.get("detections", [])]
        return cls(
            success=data.get("success", False),
            video_metadata=VideoMetadata.from_dict(data.get("video_metadata", {})),
            analysis_summary=data.get("analysis_summary", {}),
            video_summary=VideoSummary.from_dict(data.get("video_summary", {})),
            aggregated_objects=data.get("aggregated_objects", {}),
            detections=detections,
            message=data.get("message"),
        )


@dataclass
class BatchJob:
    """Batch processing job."""
    job_id: str
    status: str
    mission_id: Optional[str] = None
    total_files: int = 0
    processed_files: int = 0
    failed_files: int = 0
    progress_percent: float = 0.0
    detection_count: int = 0
    current_file: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    duration_seconds: Optional[float] = None
    errors: List[str] = field(default_factory=list)
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "BatchJob":
        return cls(
            job_id=data.get("job_id", ""),
            status=data.get("status", "unknown"),
            mission_id=data.get("mission_id"),
            total_files=data.get("total_files", 0),
            processed_files=data.get("processed_files", 0),
            failed_files=data.get("failed_files", 0),
            progress_percent=data.get("progress_percent", 0),
            detection_count=data.get("detection_count", 0),
            current_file=data.get("current_file"),
            started_at=data.get("started_at"),
            completed_at=data.get("completed_at"),
            duration_seconds=data.get("duration_seconds"),
            errors=data.get("errors", []),
        )
    
    @property
    def is_complete(self) -> bool:
        return self.status in ("completed", "failed", "cancelled")
    
    @property
    def is_successful(self) -> bool:
        return self.status == "completed"


@dataclass
class Mission:
    """Analysis mission."""
    id: str
    name: str
    status: str
    source_type: str
    created_at: Optional[str] = None
    completed_at: Optional[str] = None
    detection_count: int = 0
    processed_frames: int = 0
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Mission":
        return cls(
            id=data.get("id", ""),
            name=data.get("name", ""),
            status=data.get("status", "unknown"),
            source_type=data.get("source_type", "unknown"),
            created_at=data.get("created_at"),
            completed_at=data.get("completed_at"),
            detection_count=data.get("detection_count", 0),
            processed_frames=data.get("processed_frames", 0),
        )
