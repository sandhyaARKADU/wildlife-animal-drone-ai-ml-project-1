"""
Media Processing Service - handles video frame extraction and batch processing.
"""
import os
import tempfile
from typing import List, Optional, Dict, Any, Generator
from datetime import datetime
import uuid

import cv2
import numpy as np
from PIL import Image
import io

from flask import current_app


class ProcessingService:
    """
    Service for processing media files (images and videos).
    """
    
    def __init__(self):
        """Initialize processing service."""
        self.frame_interval = current_app.config.get('FRAME_EXTRACTION_INTERVAL', 5)
    
    def extract_frames_from_video(
        self,
        video_data: bytes,
        interval_seconds: Optional[int] = None,
        max_frames: Optional[int] = None
    ) -> Generator[Dict[str, Any], None, None]:
        """
        Extract frames from video at specified interval.
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions (default from config)
            max_frames: Maximum number of frames to extract
            
        Yields:
            Dict with frame data, timestamp, and frame number
        """
        interval = interval_seconds or self.frame_interval
        
        # Write video to temp file (cv2 needs file path)
        with tempfile.NamedTemporaryFile(suffix='.mp4', delete=False) as tmp:
            tmp.write(video_data)
            tmp_path = tmp.name
        
        try:
            cap = cv2.VideoCapture(tmp_path)
            
            if not cap.isOpened():
                raise ValueError("Could not open video file")
            
            fps = cap.get(cv2.CAP_PROP_FPS)
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration = total_frames / fps if fps > 0 else 0
            
            # Calculate frame interval
            frame_interval = int(fps * interval)
            if frame_interval < 1:
                frame_interval = 1
            
            frame_count = 0
            extracted_count = 0
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Extract frame at interval
                if frame_count % frame_interval == 0:
                    # Convert BGR to RGB
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    
                    # Convert to JPEG bytes
                    pil_image = Image.fromarray(frame_rgb)
                    buffer = io.BytesIO()
                    pil_image.save(buffer, format='JPEG', quality=85)
                    frame_bytes = buffer.getvalue()
                    
                    timestamp = frame_count / fps if fps > 0 else 0
                    
                    yield {
                        'frame_data': frame_bytes,
                        'frame_number': frame_count,
                        'timestamp': timestamp,
                        'width': frame.shape[1],
                        'height': frame.shape[0]
                    }
                    
                    extracted_count += 1
                    
                    if max_frames and extracted_count >= max_frames:
                        break
                
                frame_count += 1
            
            cap.release()
            
        finally:
            # Clean up temp file
            os.unlink(tmp_path)
    
    def get_video_metadata(self, video_data: bytes) -> Dict[str, Any]:
        """
        Get video metadata.
        
        Args:
            video_data: Video file bytes
            
        Returns:
            Dict with duration, fps, resolution, etc.
        """
        with tempfile.NamedTemporaryFile(suffix='.mp4', delete=False) as tmp:
            tmp.write(video_data)
            tmp_path = tmp.name
        
        try:
            cap = cv2.VideoCapture(tmp_path)
            
            if not cap.isOpened():
                raise ValueError("Could not open video file")
            
            fps = cap.get(cv2.CAP_PROP_FPS)
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration = total_frames / fps if fps > 0 else 0
            
            cap.release()
            
            return {
                'duration': duration,
                'fps': fps,
                'width': width,
                'height': height,
                'total_frames': total_frames,
                'codec': 'unknown'  # Could extract with cv2.CAP_PROP_FOURCC
            }
            
        finally:
            os.unlink(tmp_path)
    
    def process_image(self, image_data: bytes) -> Dict[str, Any]:
        """
        Process an image file.
        
        Args:
            image_data: Image file bytes
            
        Returns:
            Dict with processed image data and metadata
        """
        # Open image with PIL
        pil_image = Image.open(io.BytesIO(image_data))
        
        # Get metadata
        width, height = pil_image.size
        mode = pil_image.mode
        format_type = pil_image.format
        
        # Convert to RGB if necessary
        if mode != 'RGB':
            pil_image = pil_image.convert('RGB')
        
        # Optionally resize if too large
        max_dimension = 2048
        if width > max_dimension or height > max_dimension:
            ratio = min(max_dimension / width, max_dimension / height)
            new_size = (int(width * ratio), int(height * ratio))
            pil_image = pil_image.resize(new_size, Image.Resampling.LANCZOS)
        
        # Convert to JPEG bytes
        buffer = io.BytesIO()
        pil_image.save(buffer, format='JPEG', quality=85)
        processed_bytes = buffer.getvalue()
        
        return {
            'image_data': processed_bytes,
            'original_width': width,
            'original_height': height,
            'processed_width': pil_image.size[0],
            'processed_height': pil_image.size[1],
            'format': format_type
        }
    
    def create_thumbnail(
        self,
        image_data: bytes,
        size: tuple = (200, 200)
    ) -> bytes:
        """
        Create a thumbnail from image.
        
        Args:
            image_data: Image bytes
            size: Thumbnail size (width, height)
            
        Returns:
            Thumbnail image bytes
        """
        pil_image = Image.open(io.BytesIO(image_data))
        
        if pil_image.mode != 'RGB':
            pil_image = pil_image.convert('RGB')
        
        pil_image.thumbnail(size, Image.Resampling.LANCZOS)
        
        buffer = io.BytesIO()
        pil_image.save(buffer, format='JPEG', quality=75)
        return buffer.getvalue()
    
    def extract_gps_from_exif(self, image_data: bytes) -> Optional[Dict[str, float]]:
        """
        Extract GPS coordinates from image EXIF data.
        
        Args:
            image_data: Image bytes
            
        Returns:
            Dict with latitude, longitude, altitude (if available)
        """
        try:
            pil_image = Image.open(io.BytesIO(image_data))
            exif = pil_image._getexif()
            
            if not exif:
                return None
            
            # EXIF GPS tags
            GPS_TAGS = {
                1: 'GPSLatitudeRef',
                2: 'GPSLatitude',
                3: 'GPSLongitudeRef',
                4: 'GPSLongitude',
                6: 'GPSAltitude'
            }
            
            gps_info = {}
            for tag, value in exif.items():
                if tag == 34853:  # GPSInfo tag
                    for gps_tag, gps_value in value.items():
                        if gps_tag in GPS_TAGS:
                            gps_info[GPS_TAGS[gps_tag]] = gps_value
            
            if not gps_info:
                return None
            
            # Convert to decimal degrees
            def convert_to_degrees(value):
                d, m, s = value
                return d + (m / 60.0) + (s / 3600.0)
            
            lat = convert_to_degrees(gps_info.get('GPSLatitude', (0, 0, 0)))
            if gps_info.get('GPSLatitudeRef') == 'S':
                lat = -lat
            
            lon = convert_to_degrees(gps_info.get('GPSLongitude', (0, 0, 0)))
            if gps_info.get('GPSLongitudeRef') == 'W':
                lon = -lon
            
            result = {
                'latitude': lat,
                'longitude': lon
            }
            
            if 'GPSAltitude' in gps_info:
                result['altitude'] = float(gps_info['GPSAltitude'])
            
            return result
            
        except Exception as e:
            print(f"EXIF extraction error: {str(e)}")
            return None

