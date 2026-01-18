"""
Image Processing Utilities
Helper functions for image manipulation and processing
"""
import io
from typing import Tuple, Optional
from PIL import Image
import cv2
import numpy as np


def resize_image(image_data: bytes, max_size: Tuple[int, int] = (1920, 1920)) -> bytes:
    """
    Resize image while maintaining aspect ratio.
    
    Args:
        image_data: Image bytes
        max_size: Maximum dimensions (width, height)
    
    Returns:
        Resized image bytes
    """
    image = Image.open(io.BytesIO(image_data))
    image.thumbnail(max_size, Image.Resampling.LANCZOS)
    
    if image.mode != 'RGB':
        image = image.convert('RGB')
    
    buffer = io.BytesIO()
    image.save(buffer, format='JPEG', quality=85)
    return buffer.getvalue()


def validate_image_format(image_data: bytes) -> bool:
    """
    Validate that image data is in a supported format.
    
    Args:
        image_data: Image bytes
    
    Returns:
        True if valid image format
    """
    try:
        image = Image.open(io.BytesIO(image_data))
        image.verify()
        return True
    except Exception:
        return False


def get_image_dimensions(image_data: bytes) -> Optional[Tuple[int, int]]:
    """
    Get image dimensions.
    
    Args:
        image_data: Image bytes
    
    Returns:
        (width, height) tuple or None if invalid
    """
    try:
        image = Image.open(io.BytesIO(image_data))
        return image.size
    except Exception:
        return None


def normalize_bounding_box(
    xmin: float,
    ymin: float,
    xmax: float,
    ymax: float,
    image_width: int,
    image_height: int
) -> Tuple[float, float, float, float]:
    """
    Normalize bounding box coordinates to 0-1 range.
    
    Args:
        xmin, ymin, xmax, ymax: Pixel coordinates
        image_width, image_height: Image dimensions
    
    Returns:
        Normalized coordinates (xmin, ymin, xmax, ymax)
    """
    return (
        xmin / image_width,
        ymin / image_height,
        xmax / image_width,
        ymax / image_height
    )


def denormalize_bounding_box(
    xmin: float,
    ymin: float,
    xmax: float,
    ymax: float,
    image_width: int,
    image_height: int
) -> Tuple[int, int, int, int]:
    """
    Convert normalized bounding box to pixel coordinates.
    
    Args:
        xmin, ymin, xmax, ymax: Normalized coordinates (0-1)
        image_width, image_height: Image dimensions
    
    Returns:
        Pixel coordinates (xmin, ymin, xmax, ymax)
    """
    return (
        int(xmin * image_width),
        int(ymin * image_height),
        int(xmax * image_width),
        int(ymax * image_height)
    )


def extract_key_frames(video_data: bytes, num_frames: int = 10) -> list:
    """
    Extract key frames from video using scene change detection.
    
    Args:
        video_data: Video bytes
        num_frames: Number of key frames to extract
    
    Returns:
        List of frame data (bytes)
    """
    import tempfile
    import os
    
    frames = []
    
    # Write video to temp file
    with tempfile.NamedTemporaryFile(suffix='.mp4', delete=False) as tmp:
        tmp.write(video_data)
        tmp_path = tmp.name
    
    try:
        cap = cv2.VideoCapture(tmp_path)
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        # Extract frames at intervals
        frame_interval = max(1, total_frames // num_frames)
        
        prev_frame = None
        frame_count = 0
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            if frame_count % frame_interval == 0:
                # Simple scene change detection (compare with previous frame)
                if prev_frame is not None:
                    diff = cv2.absdiff(frame, prev_frame)
                    diff_score = np.mean(diff)
                    
                    # Only include if significant change
                    if diff_score > 30:  # Threshold for scene change
                        _, buffer = cv2.imencode('.jpg', frame)
                        frames.append(buffer.tobytes())
                        prev_frame = frame.copy()
                else:
                    # First frame
                    _, buffer = cv2.imencode('.jpg', frame)
                    frames.append(buffer.tobytes())
                    prev_frame = frame.copy()
            
            frame_count += 1
            
            if len(frames) >= num_frames:
                break
        
        cap.release()
        
    finally:
        os.unlink(tmp_path)
    
    return frames
