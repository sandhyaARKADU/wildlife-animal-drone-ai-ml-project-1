"""
Video Processing Service - Dedicated service for video frame extraction and batch video analysis.
Supports MP4, AVI, MOV, MKV, WebM formats with memory-efficient streaming.
"""
import os
import tempfile
import base64
from typing import List, Optional, Dict, Any, Generator, Tuple, Callable
from datetime import datetime
from dataclasses import dataclass
from enum import Enum
import asyncio
import uuid

import cv2
import numpy as np
from PIL import Image
import io


class VideoFormat(Enum):
    """Supported video formats"""
    MP4 = "mp4"
    AVI = "avi"
    MOV = "mov"
    MKV = "mkv"
    WEBM = "webm"


@dataclass
class VideoMetadata:
    """Video file metadata"""
    duration: float
    fps: float
    width: int
    height: int
    total_frames: int
    codec: str
    format: str
    file_size: int = 0
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'duration': self.duration,
            'fps': self.fps,
            'width': self.width,
            'height': self.height,
            'total_frames': self.total_frames,
            'codec': self.codec,
            'format': self.format,
            'file_size': self.file_size,
            'resolution': f"{self.width}x{self.height}"
        }


@dataclass
class ExtractedFrame:
    """Represents an extracted video frame"""
    frame_data: bytes
    frame_number: int
    timestamp: float
    timestamp_formatted: str
    width: int
    height: int
    extraction_index: int
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'frame_number': self.frame_number,
            'timestamp': self.timestamp,
            'timestamp_formatted': self.timestamp_formatted,
            'width': self.width,
            'height': self.height,
            'extraction_index': self.extraction_index
        }


@dataclass
class VideoProcessingProgress:
    """Progress tracking for video processing"""
    video_id: str
    total_frames: int
    extracted_frames: int
    analyzed_frames: int
    current_timestamp: float
    duration: float
    status: str  # extracting, analyzing, completed, failed
    error_message: Optional[str] = None
    
    @property
    def extraction_percent(self) -> float:
        if self.total_frames == 0:
            return 0
        return (self.extracted_frames / self.total_frames) * 100
    
    @property
    def analysis_percent(self) -> float:
        if self.extracted_frames == 0:
            return 0
        return (self.analyzed_frames / self.extracted_frames) * 100
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'video_id': self.video_id,
            'total_frames': self.total_frames,
            'extracted_frames': self.extracted_frames,
            'analyzed_frames': self.analyzed_frames,
            'extraction_percent': round(self.extraction_percent, 1),
            'analysis_percent': round(self.analysis_percent, 1),
            'current_timestamp': self.current_timestamp,
            'duration': self.duration,
            'status': self.status,
            'error_message': self.error_message
        }


class VideoProcessingService:
    """
    Service for processing video files with memory-efficient streaming.
    Supports batch video processing with progress tracking.
    """
    
    # Supported video extensions
    SUPPORTED_EXTENSIONS = {'.mp4', '.avi', '.mov', '.mkv', '.webm'}
    
    # Default settings
    DEFAULT_FRAME_INTERVAL = 1.0  # 1 frame per second
    DEFAULT_MAX_FRAMES = 60
    DEFAULT_JPEG_QUALITY = 95
    
    def __init__(self):
        """Initialize video processing service."""
        self.frame_interval = float(os.getenv('VIDEO_FRAME_INTERVAL', str(self.DEFAULT_FRAME_INTERVAL)))
        self.max_frames = int(os.getenv('VIDEO_MAX_FRAMES', str(self.DEFAULT_MAX_FRAMES)))
        self._progress_trackers: Dict[str, VideoProcessingProgress] = {}
    
    @staticmethod
    def is_video_file(filename: str) -> bool:
        """Check if a file is a supported video format."""
        ext = os.path.splitext(filename.lower())[1]
        return ext in VideoProcessingService.SUPPORTED_EXTENSIONS
    
    @staticmethod
    def get_video_extension(filename: str) -> str:
        """Get video file extension."""
        return os.path.splitext(filename.lower())[1]
    
    def get_video_metadata(self, video_data: bytes, filename: str = "video.mp4") -> VideoMetadata:
        """
        Extract metadata from video file.
        
        Args:
            video_data: Video file bytes
            filename: Original filename (for format detection)
            
        Returns:
            VideoMetadata object
        """
        ext = self.get_video_extension(filename)
        
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            tmp.write(video_data)
            tmp_path = tmp.name
        
        try:
            cap = cv2.VideoCapture(tmp_path)
            
            if not cap.isOpened():
                raise ValueError(f"Could not open video file: {filename}")
            
            fps = cap.get(cv2.CAP_PROP_FPS)
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration = total_frames / fps if fps > 0 else 0
            
            # Get codec
            fourcc = int(cap.get(cv2.CAP_PROP_FOURCC))
            codec = "".join([chr((fourcc >> 8 * i) & 0xFF) for i in range(4)])
            
            cap.release()
            
            return VideoMetadata(
                duration=duration,
                fps=fps,
                width=width,
                height=height,
                total_frames=total_frames,
                codec=codec.strip(),
                format=ext.replace('.', ''),
                file_size=len(video_data)
            )
            
        finally:
            os.unlink(tmp_path)
    
    def extract_frames(
        self,
        video_data: bytes,
        interval_seconds: Optional[float] = None,
        max_frames: Optional[int] = None,
        filename: str = "video.mp4",
        progress_callback: Optional[Callable[[int, int], None]] = None
    ) -> Generator[ExtractedFrame, None, None]:
        """
        Extract frames from video at specified interval.
        Memory-efficient generator that yields frames one at a time.
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions
            max_frames: Maximum number of frames to extract
            filename: Original filename
            progress_callback: Optional callback(extracted, total)
            
        Yields:
            ExtractedFrame objects
        """
        interval = interval_seconds if interval_seconds is not None else self.frame_interval
        max_count = max_frames if max_frames is not None else self.max_frames
        
        ext = self.get_video_extension(filename)
        
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            tmp.write(video_data)
            tmp_path = tmp.name
        
        try:
            cap = cv2.VideoCapture(tmp_path)
            
            if not cap.isOpened():
                raise ValueError(f"Could not open video file: {filename}")
            
            fps = cap.get(cv2.CAP_PROP_FPS)
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            
            # Calculate frame interval
            if interval < 1.0 and fps > 0:
                target_fps = 1.0 / interval
                frame_interval = max(1, int(fps / target_fps))
            else:
                frame_interval = max(1, int(fps * interval))
            
            # Estimate total frames to extract
            estimated_extractions = min(max_count, total_frames // frame_interval + 1)
            
            frame_count = 0
            extracted_count = 0
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                if frame_count % frame_interval == 0:
                    # Convert BGR to RGB
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    
                    # Convert to JPEG bytes
                    pil_image = Image.fromarray(frame_rgb)
                    buffer = io.BytesIO()
                    pil_image.save(buffer, format='JPEG', quality=self.DEFAULT_JPEG_QUALITY)
                    frame_bytes = buffer.getvalue()
                    
                    timestamp = frame_count / fps if fps > 0 else 0
                    
                    yield ExtractedFrame(
                        frame_data=frame_bytes,
                        frame_number=frame_count,
                        timestamp=timestamp,
                        timestamp_formatted=f"{int(timestamp // 60):02d}:{timestamp % 60:05.2f}",
                        width=frame.shape[1],
                        height=frame.shape[0],
                        extraction_index=extracted_count
                    )
                    
                    extracted_count += 1
                    
                    if progress_callback:
                        progress_callback(extracted_count, estimated_extractions)
                    
                    if extracted_count >= max_count:
                        break
                
                frame_count += 1
            
            cap.release()
            
        finally:
            os.unlink(tmp_path)
    
    def extract_frames_batch(
        self,
        video_data: bytes,
        interval_seconds: Optional[float] = None,
        max_frames: Optional[int] = None,
        filename: str = "video.mp4"
    ) -> Tuple[List[ExtractedFrame], VideoMetadata]:
        """
        Extract all frames at once (for smaller videos).
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions
            max_frames: Maximum frames to extract
            filename: Original filename
            
        Returns:
            Tuple of (list of frames, video metadata)
        """
        metadata = self.get_video_metadata(video_data, filename)
        frames = list(self.extract_frames(
            video_data,
            interval_seconds,
            max_frames,
            filename
        ))
        return frames, metadata
    
    def extract_key_frames(
        self,
        video_data: bytes,
        num_key_frames: int = 5,
        filename: str = "video.mp4"
    ) -> List[ExtractedFrame]:
        """
        Extract key frames evenly distributed throughout the video.
        
        Args:
            video_data: Video file bytes
            num_key_frames: Number of key frames to extract
            filename: Original filename
            
        Returns:
            List of extracted key frames
        """
        metadata = self.get_video_metadata(video_data, filename)
        
        if metadata.total_frames == 0:
            return []
        
        # Calculate interval to get evenly distributed frames
        if num_key_frames >= metadata.total_frames:
            # Extract all frames
            interval = 1.0 / metadata.fps if metadata.fps > 0 else 1.0
        else:
            interval = metadata.duration / num_key_frames
        
        frames = list(self.extract_frames(
            video_data,
            interval_seconds=interval,
            max_frames=num_key_frames,
            filename=filename
        ))
        
        return frames
    
    def create_progress_tracker(self, video_id: str, metadata: VideoMetadata) -> VideoProcessingProgress:
        """Create a progress tracker for video processing."""
        progress = VideoProcessingProgress(
            video_id=video_id,
            total_frames=metadata.total_frames,
            extracted_frames=0,
            analyzed_frames=0,
            current_timestamp=0,
            duration=metadata.duration,
            status='extracting'
        )
        self._progress_trackers[video_id] = progress
        return progress
    
    def get_progress(self, video_id: str) -> Optional[VideoProcessingProgress]:
        """Get progress tracker for a video."""
        return self._progress_trackers.get(video_id)
    
    def update_progress(
        self,
        video_id: str,
        extracted: Optional[int] = None,
        analyzed: Optional[int] = None,
        timestamp: Optional[float] = None,
        status: Optional[str] = None,
        error: Optional[str] = None
    ):
        """Update progress tracker."""
        progress = self._progress_trackers.get(video_id)
        if not progress:
            return
        
        if extracted is not None:
            progress.extracted_frames = extracted
        if analyzed is not None:
            progress.analyzed_frames = analyzed
        if timestamp is not None:
            progress.current_timestamp = timestamp
        if status is not None:
            progress.status = status
        if error is not None:
            progress.error_message = error
            progress.status = 'failed'
    
    def remove_progress_tracker(self, video_id: str):
        """Remove a progress tracker."""
        self._progress_trackers.pop(video_id, None)
    
    async def process_video_async(
        self,
        video_data: bytes,
        filename: str,
        analyze_func: Callable[[bytes], Dict[str, Any]],
        interval_seconds: Optional[float] = None,
        max_frames: Optional[int] = None,
        video_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Asynchronously process a video - extract frames and analyze each.
        
        Args:
            video_data: Video file bytes
            filename: Original filename
            analyze_func: Function to analyze each frame (receives bytes, returns dict)
            interval_seconds: Frame extraction interval
            max_frames: Maximum frames to analyze
            video_id: Optional video ID for progress tracking
            
        Returns:
            Dict with video metadata, frame results, and aggregated analysis
        """
        video_id = video_id or str(uuid.uuid4())
        
        # Get metadata
        metadata = self.get_video_metadata(video_data, filename)
        
        # Create progress tracker
        progress = self.create_progress_tracker(video_id, metadata)
        
        frame_results = []
        all_detections = []
        errors = []
        
        try:
            # Extract and analyze frames
            for frame in self.extract_frames(
                video_data,
                interval_seconds,
                max_frames,
                filename
            ):
                # Update extraction progress
                self.update_progress(
                    video_id,
                    extracted=frame.extraction_index + 1,
                    timestamp=frame.timestamp,
                    status='analyzing'
                )
                
                try:
                    # Analyze frame (run in thread pool to not block)
                    loop = asyncio.get_event_loop()
                    result = await loop.run_in_executor(
                        None,
                        analyze_func,
                        frame.frame_data
                    )
                    
                    frame_results.append({
                        **frame.to_dict(),
                        'analysis': result
                    })
                    
                    if result.get('detections'):
                        all_detections.extend(result['detections'])
                    
                except Exception as e:
                    errors.append({
                        'frame_number': frame.frame_number,
                        'timestamp': frame.timestamp,
                        'error': str(e)
                    })
                
                # Update analysis progress
                self.update_progress(
                    video_id,
                    analyzed=len(frame_results)
                )
            
            # Mark as completed
            self.update_progress(video_id, status='completed')
            
            return {
                'video_id': video_id,
                'metadata': metadata.to_dict(),
                'frames_extracted': len(frame_results),
                'frames_analyzed': len(frame_results),
                'frame_results': frame_results,
                'all_detections': all_detections,
                'errors': errors,
                'status': 'completed'
            }
            
        except Exception as e:
            self.update_progress(video_id, error=str(e))
            return {
                'video_id': video_id,
                'metadata': metadata.to_dict(),
                'frames_extracted': len(frame_results),
                'frames_analyzed': len(frame_results),
                'frame_results': frame_results,
                'errors': [{'error': str(e)}],
                'status': 'failed'
            }
        finally:
            # Clean up progress tracker after some time
            # In production, this would be handled by a cleanup task
            pass
    
    def frame_to_base64(self, frame: ExtractedFrame) -> str:
        """Convert frame data to base64 string."""
        return base64.b64encode(frame.frame_data).decode('utf-8')
    
    def create_frame_thumbnail(
        self,
        frame: ExtractedFrame,
        size: Tuple[int, int] = (160, 120)
    ) -> str:
        """Create a thumbnail from a frame and return as base64."""
        pil_image = Image.open(io.BytesIO(frame.frame_data))
        pil_image.thumbnail(size, Image.Resampling.LANCZOS)
        
        buffer = io.BytesIO()
        pil_image.save(buffer, format='JPEG', quality=75)
        
        return base64.b64encode(buffer.getvalue()).decode('utf-8')


# Singleton instance
_video_service: Optional[VideoProcessingService] = None


def get_video_processing_service() -> VideoProcessingService:
    """Get singleton VideoProcessingService instance."""
    global _video_service
    if _video_service is None:
        _video_service = VideoProcessingService()
    return _video_service
