"""
Media Processing Service - handles video frame extraction, batch processing, and image annotation.
"""
import os
import tempfile
import base64
from typing import List, Optional, Dict, Any, Generator, Tuple, Union
from datetime import datetime
import uuid

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import io
import os


class ProcessingService:
    """
    Service for processing media files (images and videos).
    Includes frame deduplication to skip similar/duplicate frames.
    """
    
    # Default deduplication settings
    DEFAULT_SIMILARITY_THRESHOLD = 0.92  # Skip frames with >92% similarity
    DEFAULT_ENABLE_DEDUP = True
    
    def __init__(self):
        """Initialize processing service."""
        self.frame_interval = int(os.getenv('FRAME_EXTRACTION_INTERVAL', '5'))
        self.similarity_threshold = float(os.getenv('VIDEO_SIMILARITY_THRESHOLD', str(self.DEFAULT_SIMILARITY_THRESHOLD)))
        self.enable_dedup = os.getenv('VIDEO_ENABLE_DEDUP', 'true').lower() == 'true'
    
    def _compute_perceptual_hash(self, frame: np.ndarray, hash_size: int = 16) -> str:
        """
        Compute perceptual hash (pHash) for a frame.
        Similar images will have similar hashes.
        """
        # Convert to grayscale
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Resize to hash_size+1 for difference calculation
        resized = cv2.resize(gray, (hash_size + 1, hash_size), interpolation=cv2.INTER_AREA)
        
        # Compute differences between adjacent pixels
        diff = resized[:, 1:] > resized[:, :-1]
        
        # Convert to hash
        hash_bits = diff.flatten()
        hash_int = sum([2**i for i, v in enumerate(hash_bits) if v])
        
        return format(hash_int, 'x').zfill(hash_size * hash_size // 4)
    
    def _hamming_distance(self, hash1: str, hash2: str) -> int:
        """Compute Hamming distance between two hex hashes."""
        if len(hash1) != len(hash2):
            return max(len(hash1), len(hash2)) * 4
        
        distance = 0
        for c1, c2 in zip(hash1, hash2):
            xor = int(c1, 16) ^ int(c2, 16)
            distance += bin(xor).count('1')
        
        return distance
    
    def _compute_histogram_similarity(self, frame1: np.ndarray, frame2: np.ndarray) -> float:
        """Compute histogram similarity between two frames."""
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
        
        return max(0.0, similarity)
    
    def _compute_structural_similarity(self, frame1: np.ndarray, frame2: np.ndarray) -> float:
        """Compute structural similarity (simplified SSIM approximation)."""
        size = (64, 64)
        gray1 = cv2.cvtColor(frame1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(frame2, cv2.COLOR_BGR2GRAY)
        
        small1 = cv2.resize(gray1, size, interpolation=cv2.INTER_AREA)
        small2 = cv2.resize(gray2, size, interpolation=cv2.INTER_AREA)
        
        diff = np.abs(small1.astype(float) - small2.astype(float))
        mean_diff = np.mean(diff) / 255.0
        
        return 1.0 - mean_diff
    
    def _compute_frame_similarity(
        self,
        frame: np.ndarray,
        prev_frame: np.ndarray,
        prev_hash: Optional[str] = None
    ) -> Tuple[float, str]:
        """
        Compute overall similarity between current and previous frame.
        Uses a combination of perceptual hash and histogram comparison.
        
        Returns:
            Tuple of (similarity_score, current_frame_hash)
        """
        current_hash = self._compute_perceptual_hash(frame)
        
        if prev_hash:
            # Quick hash comparison first
            hash_distance = self._hamming_distance(current_hash, prev_hash)
            max_distance = len(current_hash) * 4
            hash_similarity = 1.0 - (hash_distance / max_distance)
            
            if hash_similarity > 0.8:
                # Do more detailed comparison for similar hashes
                hist_similarity = self._compute_histogram_similarity(frame, prev_frame)
                struct_similarity = self._compute_structural_similarity(frame, prev_frame)
                similarity = (0.4 * hash_similarity + 0.3 * hist_similarity + 0.3 * struct_similarity)
            else:
                similarity = hash_similarity
        else:
            hist_similarity = self._compute_histogram_similarity(frame, prev_frame)
            struct_similarity = self._compute_structural_similarity(frame, prev_frame)
            similarity = (0.5 * hist_similarity + 0.5 * struct_similarity)
        
        return similarity, current_hash
    
    def extract_frames_from_video(
        self,
        video_data: bytes,
        interval_seconds: Optional[float] = None,
        max_frames: Optional[int] = None,
        enable_dedup: Optional[bool] = None,
        similarity_threshold: Optional[float] = None
    ) -> Generator[Dict[str, Any], None, None]:
        """
        Extract frames from video at specified interval.
        Automatically skips similar/duplicate frames when deduplication is enabled.
        
        Args:
            video_data: Video file bytes
            interval_seconds: Seconds between frame extractions (default from config)
                              Use 0.5 for 2 frames/second, 1.0 for 1 frame/second, etc.
            max_frames: Maximum number of frames to extract
            enable_dedup: Enable frame deduplication (default from settings)
            similarity_threshold: Skip frames with similarity > threshold (0-1)
            
        Yields:
            Dict with frame data, timestamp, and frame number (only unique frames)
        """
        interval = float(interval_seconds) if interval_seconds is not None else float(self.frame_interval)
        dedup = enable_dedup if enable_dedup is not None else self.enable_dedup
        threshold = similarity_threshold if similarity_threshold is not None else self.similarity_threshold
        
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
            
            # Calculate frame interval (supports sub-second intervals)
            # For 2 frames/second at 30fps: interval=0.5, frame_interval=15
            frame_interval = max(1, int(fps * interval))
            
            # For very short intervals, ensure we get enough frames
            if interval < 1.0 and fps > 0:
                # Calculate frames per second we want to extract
                target_fps = 1.0 / interval  # e.g., 0.5 interval = 2 fps extraction
                frame_interval = max(1, int(fps / target_fps))
            
            frame_count = 0
            extracted_count = 0
            skipped_count = 0
            
            # For deduplication
            prev_frame: Optional[np.ndarray] = None
            prev_hash: Optional[str] = None
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Extract frame at interval
                if frame_count % frame_interval == 0:
                    is_unique = True
                    similarity_score = 0.0
                    current_hash = ""
                    
                    # Check for similarity with previous frame
                    if dedup and prev_frame is not None:
                        similarity_score, current_hash = self._compute_frame_similarity(
                            frame, prev_frame, prev_hash
                        )
                        
                        # Skip if too similar to previous frame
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
                    
                    # Convert to high-quality JPEG bytes for better analysis
                    pil_image = Image.fromarray(frame_rgb)
                    buffer = io.BytesIO()
                    pil_image.save(buffer, format='JPEG', quality=95)  # Higher quality for better analysis
                    frame_bytes = buffer.getvalue()
                    
                    timestamp = frame_count / fps if fps > 0 else 0
                    
                    yield {
                        'frame_data': frame_bytes,
                        'frame_number': frame_count,
                        'timestamp': timestamp,
                        'timestamp_formatted': f"{int(timestamp // 60):02d}:{timestamp % 60:05.2f}",
                        'width': frame.shape[1],
                        'height': frame.shape[0],
                        'extraction_index': extracted_count,
                        'is_unique': is_unique,
                        'similarity_score': round(similarity_score, 3),
                        'skipped_similar': skipped_count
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
    
    def annotate_image_with_detections(
        self,
        image_data: bytes,
        bounding_boxes: List[Dict[str, Any]],
        return_base64: bool = True
    ) -> Union[str, bytes]:
        """
        Draw bounding boxes with labels and confidence on an image.
        
        Args:
            image_data: Original image bytes
            bounding_boxes: List of bounding box dicts with keys:
                - xmin, ymin, xmax, ymax: Box coordinates
                - label: Object label
                - confidence: Detection confidence (0-1)
                - category: Object category (optional)
            return_base64: If True, return base64 string; else return bytes
            
        Returns:
            Annotated image as base64 string or bytes
        """
        # Load image
        pil_image = Image.open(io.BytesIO(image_data))
        if pil_image.mode != 'RGB':
            pil_image = pil_image.convert('RGB')
        
        # Convert to numpy for OpenCV drawing
        img_array = np.array(pil_image)
        img_cv = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
        
        # Get image dimensions for scaling
        height, width = img_cv.shape[:2]
        
        # Define colors for different categories
        category_colors = {
            'animal': (0, 255, 100),      # Green
            'person': (255, 100, 100),    # Blue
            'vehicle': (100, 100, 255),   # Red
            'plant': (100, 255, 100),     # Light green
            'tree': (50, 200, 50),        # Dark green
            'building': (200, 200, 200),  # Gray
            'object': (255, 200, 100),    # Light blue
            'other': (255, 255, 100),     # Cyan
        }
        
        for box in bounding_boxes:
            # Get coordinates - handle both normalized (0-1) and pixel coordinates
            xmin = box.get('xmin', 0)
            ymin = box.get('ymin', 0)
            xmax = box.get('xmax', 0)
            ymax = box.get('ymax', 0)
            
            # Check if coordinates are normalized (0.0 to 1.0 range)
            # If all coordinates are <= 1.0, they are likely normalized
            if all(0 <= coord <= 1.0 for coord in [xmin, ymin, xmax, ymax]) and max(xmax, ymax) <= 1.0:
                # Convert normalized coordinates to pixel coordinates
                x1 = int(xmin * width)
                y1 = int(ymin * height)
                x2 = int(xmax * width)
                y2 = int(ymax * height)
            else:
                # Already pixel coordinates
                x1 = int(xmin)
                y1 = int(ymin)
                x2 = int(xmax)
                y2 = int(ymax)
            
            # Skip invalid boxes
            if x1 >= x2 or y1 >= y2:
                continue
            
            # Clamp to image boundaries
            x1 = max(0, min(x1, width - 1))
            y1 = max(0, min(y1, height - 1))
            x2 = max(0, min(x2, width))
            y2 = max(0, min(y2, height))
            
            # Get label and confidence
            label = box.get('label', 'object')
            confidence = box.get('confidence', 0)
            category = box.get('category', 'other').lower()
            
            # Get color for category
            color = category_colors.get(category, category_colors['other'])
            
            # Draw bounding box (thicker for larger images)
            thickness = max(2, min(4, width // 400))
            cv2.rectangle(img_cv, (x1, y1), (x2, y2), color, thickness)
            
            # Create label text with confidence
            conf_percent = int(confidence * 100)
            label_text = f"{label}: {conf_percent}%"
            
            # Calculate text size and position
            font_scale = max(0.5, min(1.0, width / 1000))
            font_thickness = max(1, int(font_scale * 2))
            (text_width, text_height), baseline = cv2.getTextSize(
                label_text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thickness
            )
            
            # Draw label background
            label_y = max(y1 - 5, text_height + 10)
            cv2.rectangle(
                img_cv,
                (x1, label_y - text_height - 10),
                (x1 + text_width + 10, label_y + 5),
                color,
                -1  # Filled
            )
            
            # Draw label text (white on colored background)
            cv2.putText(
                img_cv,
                label_text,
                (x1 + 5, label_y - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                font_scale,
                (255, 255, 255),  # White text
                font_thickness,
                cv2.LINE_AA
            )
        
        # Convert back to RGB and encode as JPEG
        img_rgb = cv2.cvtColor(img_cv, cv2.COLOR_BGR2RGB)
        pil_result = Image.fromarray(img_rgb)
        buffer = io.BytesIO()
        pil_result.save(buffer, format='JPEG', quality=90)
        image_bytes = buffer.getvalue()
        
        if return_base64:
            return base64.b64encode(image_bytes).decode('utf-8')
        return image_bytes
    
    def image_to_base64(self, image_data: bytes) -> str:
        """
        Convert image bytes to base64 string.
        
        Args:
            image_data: Image bytes
            
        Returns:
            Base64 encoded string
        """
        return base64.b64encode(image_data).decode('utf-8')
    
    def create_thumbnail_base64(
        self,
        image_data: bytes,
        size: Tuple[int, int] = (200, 150)
    ) -> str:
        """
        Create a thumbnail and return as base64.
        
        Args:
            image_data: Original image bytes
            size: Thumbnail size
            
        Returns:
            Base64 encoded thumbnail
        """
        thumbnail_bytes = self.create_thumbnail(image_data, size)
        return base64.b64encode(thumbnail_bytes).decode('utf-8')

