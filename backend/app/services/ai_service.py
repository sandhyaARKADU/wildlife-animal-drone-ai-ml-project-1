"""
AI Service - Gemini Vision Integration for Wildlife Detection
"""
import base64
import io
import os
import json
import tempfile
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime

from PIL import Image
import cv2
import numpy as np
from flask import current_app


@dataclass
class DetectionResult:
    """Wildlife detection result from AI analysis"""
    species: str
    count: int
    confidence: float
    behavior: str
    description: str
    bounding_boxes: List[Dict]
    frame_number: Optional[int] = None
    timestamp: Optional[datetime] = None


@dataclass
class AnalysisOptions:
    """Options for AI analysis"""
    min_confidence: float = 0.3
    sensitivity: str = 'medium'  # low, medium, high
    extract_gps: bool = True
    frame_interval: float = 2.0  # seconds between frames for video


class AIService:
    """AI service for wildlife detection using Google Gemini"""
    
    def __init__(self, api_key: str = None, model: str = None):
        from google import genai
        from google.genai import types
        
        self.api_key = api_key or current_app.config.get('GEMINI_API_KEY')
        self.model_name = model or current_app.config.get('GEMINI_MODEL', 'gemini-2.0-flash-exp')
        
        self.client = genai.Client(api_key=self.api_key)
        self.types = types
        
        # Detection schema for structured output
        self.detection_schema = {
            "type": "object",
            "properties": {
                "species": {
                    "type": "string",
                    "description": "The identified species of wildlife. If no wildlife is clearly visible, return 'None'."
                },
                "count": {
                    "type": "integer",
                    "description": "The number of individuals of this species detected."
                },
                "confidence": {
                    "type": "number",
                    "description": "Overall confidence score between 0 and 1 for the scene analysis."
                },
                "behavior": {
                    "type": "string",
                    "description": "Brief description of behavior (e.g., grazing, running, resting)."
                },
                "description": {
                    "type": "string",
                    "description": "A short assessment of the situation or environment."
                },
                "bounding_boxes": {
                    "type": "array",
                    "description": "Bounding boxes for each detected animal or animal group.",
                    "items": {
                        "type": "object",
                        "properties": {
                            "ymin": {"type": "number", "description": "Y-coordinate of top edge (0.0-1.0)"},
                            "xmin": {"type": "number", "description": "X-coordinate of left edge (0.0-1.0)"},
                            "ymax": {"type": "number", "description": "Y-coordinate of bottom edge (0.0-1.0)"},
                            "xmax": {"type": "number", "description": "X-coordinate of right edge (0.0-1.0)"},
                            "label": {"type": "string", "description": "Specific label for this box"},
                            "confidence": {"type": "number", "description": "Confidence score (0.0-1.0)"}
                        },
                        "required": ["ymin", "xmin", "ymax", "xmax", "label", "confidence"]
                    }
                }
            },
            "required": ["species", "count", "confidence", "behavior", "description", "bounding_boxes"]
        }
    
    def analyze_image(
        self, 
        image_data: bytes, 
        options: AnalysisOptions = None
    ) -> DetectionResult:
        """
        Analyze a single image for wildlife detection.
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
        
        Returns:
            DetectionResult with species, confidence, bounding boxes, etc.
        """
        options = options or AnalysisOptions()
        
        # Convert to base64 for API
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        
        # Build prompt based on sensitivity
        prompt = self._build_prompt(options.sensitivity)
        
        try:
            # Call Gemini API
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=[
                    self.types.Content(
                        role="user",
                        parts=[
                            self.types.Part.from_text(prompt),
                            self.types.Part.from_bytes(
                                data=image_data,
                                mime_type="image/jpeg"
                            )
                        ]
                    )
                ],
                config=self.types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=self.detection_schema
                )
            )
            
            # Parse response
            result_json = json.loads(response.text)
            
            # Filter by confidence threshold
            if result_json.get('confidence', 0) < options.min_confidence:
                return DetectionResult(
                    species='None',
                    count=0,
                    confidence=result_json.get('confidence', 0),
                    behavior='',
                    description='No wildlife detected above confidence threshold',
                    bounding_boxes=[],
                    timestamp=datetime.utcnow()
                )
            
            # Filter bounding boxes by confidence
            filtered_boxes = [
                box for box in result_json.get('bounding_boxes', [])
                if box.get('confidence', 0) >= options.min_confidence
            ]
            
            return DetectionResult(
                species=result_json.get('species', 'Unknown'),
                count=result_json.get('count', 0),
                confidence=result_json.get('confidence', 0),
                behavior=result_json.get('behavior', ''),
                description=result_json.get('description', ''),
                bounding_boxes=filtered_boxes,
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            raise Exception(f"AI analysis error: {e}")
    
    def analyze_video(
        self, 
        video_data: bytes, 
        options: AnalysisOptions = None
    ) -> List[DetectionResult]:
        """
        Analyze a video for wildlife detection.
        
        Args:
            video_data: Raw video bytes
            options: Analysis options
        
        Returns:
            List of DetectionResults, one per analyzed frame
        """
        options = options or AnalysisOptions()
        
        # Extract frames from video
        frames = self.extract_frames(video_data, options.frame_interval)
        
        results = []
        for frame_number, (frame_data, timestamp) in enumerate(frames):
            try:
                result = self.analyze_image(frame_data, options)
                result.frame_number = frame_number
                result.timestamp = timestamp
                
                # Only include frames with detections
                if result.species != 'None' and result.count > 0:
                    results.append(result)
                    
            except Exception as e:
                # Log error but continue processing
                print(f"Error analyzing frame {frame_number}: {e}")
                continue
        
        return results
    
    def extract_frames(
        self, 
        video_data: bytes, 
        interval_seconds: float = 2.0
    ) -> List[Tuple[bytes, datetime]]:
        """
        Extract frames from video at specified intervals.
        
        Args:
            video_data: Raw video bytes
            interval_seconds: Time between frames
        
        Returns:
            List of (frame_bytes, timestamp) tuples
        """
        frames = []
        
        # Write video to temp file for OpenCV
        with tempfile.NamedTemporaryFile(suffix='.mp4', delete=False) as tmp:
            tmp.write(video_data)
            tmp_path = tmp.name
        
        try:
            cap = cv2.VideoCapture(tmp_path)
            fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
            frame_interval = int(fps * interval_seconds)
            frame_count = 0
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                if frame_count % frame_interval == 0:
                    # Convert frame to JPEG bytes
                    _, buffer = cv2.imencode('.jpg', frame)
                    frame_bytes = buffer.tobytes()
                    
                    # Calculate timestamp
                    timestamp = datetime.utcnow()
                    
                    frames.append((frame_bytes, timestamp))
                
                frame_count += 1
            
            cap.release()
            
        finally:
            # Clean up temp file
            os.unlink(tmp_path)
        
        return frames
    
    def extract_gps_from_image(self, image_data: bytes) -> Optional[Dict]:
        """
        Extract GPS coordinates from image EXIF data.
        
        Args:
            image_data: Raw image bytes
        
        Returns:
            Dict with lat, lng, altitude or None if not available
        """
        try:
            from PIL.ExifTags import TAGS, GPSTAGS
            
            image = Image.open(io.BytesIO(image_data))
            exif = image._getexif()
            
            if not exif:
                return None
            
            gps_info = {}
            for tag_id, value in exif.items():
                tag = TAGS.get(tag_id, tag_id)
                if tag == 'GPSInfo':
                    for gps_tag_id, gps_value in value.items():
                        gps_tag = GPSTAGS.get(gps_tag_id, gps_tag_id)
                        gps_info[gps_tag] = gps_value
            
            if not gps_info:
                return None
            
            # Parse GPS coordinates
            lat = self._parse_gps_coordinate(
                gps_info.get('GPSLatitude'),
                gps_info.get('GPSLatitudeRef', 'N')
            )
            lng = self._parse_gps_coordinate(
                gps_info.get('GPSLongitude'),
                gps_info.get('GPSLongitudeRef', 'E')
            )
            
            if lat is None or lng is None:
                return None
            
            result = {'latitude': lat, 'longitude': lng}
            
            # Add altitude if available
            if 'GPSAltitude' in gps_info:
                alt = float(gps_info['GPSAltitude'])
                if gps_info.get('GPSAltitudeRef', 0) == 1:
                    alt = -alt
                result['altitude'] = alt
            
            return result
            
        except Exception:
            return None
    
    def create_thumbnail(
        self, 
        image_data: bytes, 
        max_size: Tuple[int, int] = (300, 300)
    ) -> bytes:
        """
        Create a thumbnail from image data.
        
        Args:
            image_data: Raw image bytes
            max_size: Maximum dimensions (width, height)
        
        Returns:
            Thumbnail image bytes (JPEG)
        """
        image = Image.open(io.BytesIO(image_data))
        image.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Convert to RGB if necessary (handles RGBA, etc.)
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        buffer = io.BytesIO()
        image.save(buffer, format='JPEG', quality=85)
        return buffer.getvalue()
    
    def _build_prompt(self, sensitivity: str) -> str:
        """Build analysis prompt based on sensitivity level"""
        base_prompt = """Analyze this drone/aerial image for wildlife detection.
        
Identify:
1. Species of any wildlife present
2. Count of individuals
3. Behavior (grazing, running, resting, etc.)
4. Environment description
5. Bounding boxes for each animal/group (normalized 0-1 coordinates)

Return results as JSON with the specified schema."""
        
        sensitivity_modifiers = {
            'low': "\n\nOnly report high-confidence detections (confidence > 0.7).",
            'medium': "\n\nReport medium to high confidence detections.",
            'high': "\n\nReport all potential detections, even with lower confidence."
        }
        
        return base_prompt + sensitivity_modifiers.get(sensitivity, '')
    
    @staticmethod
    def _parse_gps_coordinate(coord, ref) -> Optional[float]:
        """Parse GPS coordinate from EXIF format"""
        if coord is None:
            return None
        
        try:
            degrees = float(coord[0])
            minutes = float(coord[1])
            seconds = float(coord[2])
            
            decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)
            
            if ref in ['S', 'W']:
                decimal = -decimal
            
            return decimal
        except (TypeError, IndexError, ValueError):
            return None
