"""
Video Processing Service - Dedicated service for video frame extraction and batch video analysis.
Supports MP4, AVI, MOV, MKV, WebM formats with memory-efficient streaming.
Includes frame deduplication to skip similar/duplicate frames.
"""
import os
import tempfile
import base64
from typing import List, Optional, Dict, Any, Generator, Tuple, Callable
from datetime import datetime
from dataclasses import dataclass, field
from enum import Enum
import asyncio
import uuid
import hashlib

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
    is_unique: bool = True  # Whether this frame is sufficiently different from previous
    similarity_score: float = 0.0  # Similarity to previous frame (0-1, 0=different, 1=identical)
    perceptual_hash: str = ""  # Perceptual hash for quick comparison
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'frame_number': self.frame_number,
            'timestamp': self.timestamp,
            'timestamp_formatted': self.timestamp_formatted,
            'width': self.width,
            'height': self.height,
            'extraction_index': self.extraction_index,
            'is_unique': self.is_unique,
            'similarity_score': round(self.similarity_score, 3)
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
    skipped_similar_frames: int = 0  # Frames skipped due to similarity
    unique_frames: int = 0  # Unique frames extracted
    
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
            'skipped_similar_frames': self.skipped_similar_frames,
            'unique_frames': self.unique_frames,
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
    Includes frame deduplication to skip similar/duplicate frames.
    """
    
    # Supported video extensions
    SUPPORTED_EXTENSIONS = {'.mp4', '.avi', '.mov', '.mkv', '.webm'}
    
    # Default settings
    DEFAULT_FRAME_INTERVAL = 1.0  # 1 frame per second
    DEFAULT_MAX_FRAMES = 60
    DEFAULT_JPEG_QUALITY = 95
    DEFAULT_SIMILARITY_THRESHOLD = 0.92  # Skip frames with >92% similarity
    DEFAULT_PHASH_SIZE = 16  # Perceptual hash size (16x16)
    DEFAULT_ENABLE_DEDUP = True  # Enable frame deduplication by default
    
    def __init__(self):
        """Initialize video processing service."""
        self.frame_interval = float(os.getenv('VIDEO_FRAME_INTERVAL', str(self.DEFAULT_FRAME_INTERVAL)))
        self.max_frames = int(os.getenv('VIDEO_MAX_FRAMES', str(self.DEFAULT_MAX_FRAMES)))
        self.similarity_threshold = float(os.getenv('VIDEO_SIMILARITY_THRESHOLD', str(self.DEFAULT_SIMILARITY_THRESHOLD)))
        self.enable_dedup = os.getenv('VIDEO_ENABLE_DEDUP', 'true').lower() == 'true'
        self._progress_trackers: Dict[str, VideoProcessingProgress] = {}
    
    def _compute_perceptual_hash(self, frame: np.ndarray, hash_size: int = 16) -> str:
        """
        Compute perceptual hash (pHash) for a frame.
        Similar images will have similar hashes.
        
        Args:
            frame: BGR frame from OpenCV
            hash_size: Size of the hash (higher = more precision)
            
        Returns:
            Hex string hash
        """
        # Convert to grayscale
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Resize to hash_size+1 for DCT
        resized = cv2.resize(gray, (hash_size + 1, hash_size), interpolation=cv2.INTER_AREA)
        
        # Compute differences between adjacent pixels
        diff = resized[:, 1:] > resized[:, :-1]
        
        # Convert to hash
        hash_bits = diff.flatten()
        hash_int = sum([2**i for i, v in enumerate(hash_bits) if v])
        
        return format(hash_int, 'x').zfill(hash_size * hash_size // 4)
    
    def _compute_histogram_similarity(self, frame1: np.ndarray, frame2: np.ndarray) -> float:
        """
        Compute histogram similarity between two frames.
        
        Args:
            frame1: First BGR frame
            frame2: Second BGR frame
            
        Returns:
            Similarity score 0-1 (1 = identical)
        """
        # Convert to HSV for better color comparison
        hsv1 = cv2.cvtColor(frame1, cv2.COLOR_BGR2HSV)
        hsv2 = cv2.cvtColor(frame2, cv2.COLOR_BGR2HSV)
        
        # Compute histograms
        hist1 = cv2.calcHist([hsv1], [0, 1], None, [50, 60], [0, 180, 0, 256])
        hist2 = cv2.calcHist([hsv2], [0, 1], None, [50, 60], [0, 180, 0, 256])
        
        # Normalize
        cv2.normalize(hist1, hist1, 0, 1, cv2.NORM_MINMAX)
        cv2.normalize(hist2, hist2, 0, 1, cv2.NORM_MINMAX)
        
        # Compare using correlation
        similarity = cv2.compareHist(hist1, hist2, cv2.HISTCMP_CORREL)
        
        return max(0.0, similarity)  # Ensure non-negative
    
    def _compute_structural_similarity(self, frame1: np.ndarray, frame2: np.ndarray) -> float:
        """
        Compute structural similarity (simplified SSIM approximation).
        Uses downscaled grayscale comparison for speed.
        
        Args:
            frame1: First BGR frame
            frame2: Second BGR frame
            
        Returns:
            Similarity score 0-1 (1 = identical)
        """
        # Convert to grayscale and resize for speed
        size = (64, 64)
        gray1 = cv2.cvtColor(frame1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(frame2, cv2.COLOR_BGR2GRAY)
        
        small1 = cv2.resize(gray1, size, interpolation=cv2.INTER_AREA)
        small2 = cv2.resize(gray2, size, interpolation=cv2.INTER_AREA)
        
        # Compute mean absolute difference
        diff = np.abs(small1.astype(float) - small2.astype(float))
        mean_diff = np.mean(diff) / 255.0
        
        # Convert to similarity (0 diff = 1.0 similarity)
        return 1.0 - mean_diff
    
    def _hamming_distance(self, hash1: str, hash2: str) -> int:
        """Compute Hamming distance between two hex hashes."""
        if len(hash1) != len(hash2):
            return max(len(hash1), len(hash2)) * 4  # Max distance
        
        distance = 0
        for c1, c2 in zip(hash1, hash2):
            # XOR the hex digits and count bits
            xor = int(c1, 16) ^ int(c2, 16)
            distance += bin(xor).count('1')
        
        return distance
    
    def _compute_frame_similarity(
        self,
        frame: np.ndarray,
        prev_frame: np.ndarray,
        prev_hash: Optional[str] = None
    ) -> Tuple[float, str]:
        """
        Compute overall similarity between current and previous frame.
        Uses a combination of perceptual hash and histogram comparison.
        
        Args:
            frame: Current BGR frame
            prev_frame: Previous BGR frame
            prev_hash: Previous frame's perceptual hash (optional, for optimization)
            
        Returns:
            Tuple of (similarity_score, current_frame_hash)
        """
        # Compute perceptual hash
        current_hash = self._compute_perceptual_hash(frame)
        
        if prev_hash:
            # Quick hash comparison first
            hash_distance = self._hamming_distance(current_hash, prev_hash)
            max_distance = len(current_hash) * 4  # 4 bits per hex char
            hash_similarity = 1.0 - (hash_distance / max_distance)
            
            # If hashes are very similar, do more detailed comparison
            if hash_similarity > 0.8:
                hist_similarity = self._compute_histogram_similarity(frame, prev_frame)
                struct_similarity = self._compute_structural_similarity(frame, prev_frame)
                
                # Weighted combination (hash=40%, histogram=30%, structural=30%)
                similarity = (0.4 * hash_similarity + 0.3 * hist_similarity + 0.3 * struct_similarity)
            else:
                similarity = hash_similarity
        else:
            # First frame comparison with structural similarity
            hist_similarity = self._compute_histogram_similarity(frame, prev_frame)
            struct_similarity = self._compute_structural_similarity(frame, prev_frame)
            similarity = (0.5 * hist_similarity + 0.5 * struct_similarity)
        
        return similarity, current_hash
    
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
        progress_callback: Optional[Callable[[int, int], None]] = None,
        enable_dedup: Optional[bool] = None,
        similarity_threshold: Optional[float] = None
    ) -> Generator[ExtractedFrame, None, None]:
        """
        Extract frames from video at specified interval.
        Memory-efficient generator that yields frames one at a time.
        Skips similar/duplicate frames when deduplication is enabled.
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions
            max_frames: Maximum number of frames to extract
            filename: Original filename
            progress_callback: Optional callback(extracted, total)
            enable_dedup: Enable frame deduplication (default from settings)
            similarity_threshold: Skip frames with similarity > threshold (0-1)
            
        Yields:
            ExtractedFrame objects (only unique frames if dedup enabled)
        """
        interval = interval_seconds if interval_seconds is not None else self.frame_interval
        max_count = max_frames if max_frames is not None else self.max_frames
        dedup = enable_dedup if enable_dedup is not None else self.enable_dedup
        threshold = similarity_threshold if similarity_threshold is not None else self.similarity_threshold
        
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
            unique_count = 0
            skipped_count = 0
            
            # For deduplication
            prev_frame: Optional[np.ndarray] = None
            prev_hash: Optional[str] = None
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                if frame_count % frame_interval == 0:
                    is_unique = True
                    similarity_score = 0.0
                    current_hash = ""
                    
                    # Check for similarity with previous frame
                    if dedup and prev_frame is not None:
                        similarity_score, current_hash = self._compute_frame_similarity(
                            frame, prev_frame, prev_hash
                        )
                        
                        # Skip if too similar
                        if similarity_score >= threshold:
                            is_unique = False
                            skipped_count += 1
                            frame_count += 1
                            continue
                    elif dedup:
                        # First frame - compute hash for next comparison
                        current_hash = self._compute_perceptual_hash(frame)
                    
                    # Update previous frame for next comparison
                    if dedup:
                        prev_frame = frame.copy()
                        prev_hash = current_hash
                    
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
                        extraction_index=extracted_count,
                        is_unique=is_unique,
                        similarity_score=similarity_score,
                        perceptual_hash=current_hash
                    )
                    
                    extracted_count += 1
                    unique_count += 1
                    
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
        filename: str = "video.mp4",
        enable_dedup: Optional[bool] = None,
        similarity_threshold: Optional[float] = None
    ) -> Tuple[List[ExtractedFrame], VideoMetadata, Dict[str, int]]:
        """
        Extract all frames at once (for smaller videos).
        Automatically skips similar/duplicate frames.
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions
            max_frames: Maximum frames to extract
            filename: Original filename
            enable_dedup: Enable frame deduplication
            similarity_threshold: Similarity threshold for skipping frames
            
        Returns:
            Tuple of (list of unique frames, video metadata, dedup stats)
        """
        metadata = self.get_video_metadata(video_data, filename)
        frames = list(self.extract_frames(
            video_data,
            interval_seconds,
            max_frames,
            filename,
            enable_dedup=enable_dedup,
            similarity_threshold=similarity_threshold
        ))
        
        # Calculate dedup stats
        dedup_stats = {
            'total_extracted': len(frames),
            'unique_frames': len([f for f in frames if f.is_unique]),
            'average_similarity': sum(f.similarity_score for f in frames) / len(frames) if frames else 0
        }
        return frames, metadata, dedup_stats
    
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
