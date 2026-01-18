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
import os


@dataclass
class DetectionResult:
    """Comprehensive scene detection result from AI analysis"""
    scene_summary: str
    primary_objects: Dict
    environment: Dict
    notable_features: List[str]
    ecological_assessment: str
    confidence: float
    bounding_boxes: List[Dict]
    frame_number: Optional[int] = None
    timestamp: Optional[datetime] = None
    
    # Legacy fields for backward compatibility
    @property
    def species(self) -> str:
        """Get primary species for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        if animals and len(animals) > 0:
            return animals[0].get('species', 'Various')
        trees = self.primary_objects.get('trees', {})
        if trees.get('total_count', 0) > 0:
            tree_types = trees.get('types', [])
            if tree_types:
                return tree_types[0].get('tree_type', 'Trees')
        return 'None'
    
    @property
    def count(self) -> int:
        """Get primary object count for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        if animals and len(animals) > 0:
            return animals[0].get('count', 0)
        trees = self.primary_objects.get('trees', {})
        return trees.get('total_count', 0)
    
    @property
    def behavior(self) -> str:
        """Get behavior for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        if animals and len(animals) > 0:
            return animals[0].get('behavior', '')
        return ''
    
    @property
    def description(self) -> str:
        """Get description for backward compatibility"""
        return self.scene_summary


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
        
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')
        self.model_name = model or os.getenv('GEMINI_MODEL', 'gemini-2.0-flash-exp')
        
        self.client = genai.Client(api_key=self.api_key)
        self.types = types
        
        # Enhanced detection schema for comprehensive scene analysis
        self.detection_schema = {
            "type": "object",
            "properties": {
                "scene_summary": {
                    "type": "string",
                    "description": "Comprehensive summary of the entire scene - what you see overall"
                },
                "primary_objects": {
                    "type": "object",
                    "properties": {
                        "animals": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "species": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "behavior": {"type": "string"}
                                }
                            }
                        },
                        "trees": {
                            "type": "object",
                            "properties": {
                                "total_count": {"type": "integer"},
                                "types": {
                                    "type": "array",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "tree_type": {"type": "string", "description": "e.g., mangrove, palm, oak, pine"},
                                            "count": {"type": "integer"}
                                        }
                                    }
                                },
                                "density": {"type": "string", "enum": ["sparse", "moderate", "dense"]}
                            }
                        }
                    }
                },
                "environment": {
                    "type": "object",
                    "properties": {
                        "water_bodies": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string", "description": "river, lake, ocean, pond, wetland, stream"},
                                    "size": {"type": "string", "enum": ["small", "medium", "large"]},
                                    "condition": {"type": "string", "description": "Water quality/condition assessment"},
                                    "clarity": {"type": "string", "enum": ["clear", "turbid", "polluted", "unknown"]},
                                    "estimated_area": {"type": "number", "description": "Estimated area in square meters if determinable"}
                                }
                            }
                        },
                        "terrain_type": {"type": "string", "description": "Primary terrain classification"},
                        "terrain_condition": {"type": "string", "description": "Soil/ground condition (dry, wet, eroded, etc.)"},
                        "vegetation_coverage": {"type": "string", "description": "Overall vegetation coverage percentage or description"},
                        "vegetation_health": {"type": "string", "enum": ["healthy", "stressed", "declining", "dead", "unknown"]},
                        "biodiversity_indicator": {"type": "string", "description": "Assessment of biodiversity level"},
                        "weather_visible": {"type": "string", "description": "Visible weather conditions"},
                        "air_quality_indicators": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Visible air quality indicators (smoke, haze, pollution, etc.)"
                        },
                        "human_impact": {
                            "type": "object",
                            "properties": {
                                "presence": {"type": "boolean", "description": "Whether human activity is visible"},
                                "types": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "Types of human impact (buildings, roads, agriculture, pollution, etc.)"
                                },
                                "severity": {"type": "string", "enum": ["none", "low", "moderate", "high"]}
                            }
                        },
                        "climate_indicators": {
                            "type": "object",
                            "properties": {
                                "temperature_indicators": {"type": "string", "description": "Visible temperature indicators"},
                                "precipitation_evidence": {"type": "string", "description": "Evidence of recent precipitation"},
                                "seasonal_markers": {"type": "string", "description": "Seasonal indicators visible"}
                            }
                        },
                        "ecosystem_health": {
                            "type": "object",
                            "properties": {
                                "overall_score": {"type": "number", "description": "Ecosystem health score 0-100"},
                                "threats": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "Identified threats or concerns"
                                },
                                "positive_indicators": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "Positive ecosystem indicators"
                                }
                            }
                        }
                    }
                },
                "notable_features": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of notable features (buildings, roads, unique formations, etc.)"
                },
                "ecological_assessment": {
                    "type": "string",
                    "description": "Brief ecological assessment of the area"
                },
                "confidence": {
                    "type": "number",
                    "description": "Overall confidence score (0-1)"
                },
                "bounding_boxes": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "ymin": {"type": "number"},
                            "xmin": {"type": "number"},
                            "ymax": {"type": "number"},
                            "xmax": {"type": "number"},
                            "label": {"type": "string"},
                            "confidence": {"type": "number"},
                            "category": {"type": "string", "enum": ["animal", "tree", "water", "structure", "other"]}
                        },
                        "required": ["ymin", "xmin", "ymax", "xmax", "label", "confidence"]
                    }
                }
            },
            "required": ["scene_summary", "primary_objects", "environment", "confidence", "bounding_boxes"]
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
                    prompt,
                            self.types.Part.from_bytes(
                                data=image_data,
                                mime_type="image/jpeg"
                    )
                ],
                config=self.types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=self.detection_schema
                )
            )
            
            # Parse response
            result_json = json.loads(response.text)
            
            # Filter bounding boxes by confidence
            filtered_boxes = [
                box for box in result_json.get('bounding_boxes', [])
                if box.get('confidence', 0) >= options.min_confidence
            ]
            
            return DetectionResult(
                scene_summary=result_json.get('scene_summary', ''),
                primary_objects=result_json.get('primary_objects', {}),
                environment=result_json.get('environment', {}),
                notable_features=result_json.get('notable_features', []),
                ecological_assessment=result_json.get('ecological_assessment', ''),
                confidence=result_json.get('confidence', 0),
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
        base_prompt = """Analyze this aerial/drone image comprehensively and provide detailed environmental scene analysis.

PERFORM COMPREHENSIVE ENVIRONMENTAL ASSESSMENT:

1. **Primary Objects & Wildlife:**
   - Animals: Identify species, count individuals, observe behavior patterns, note group dynamics
   - Trees & Vegetation: Classify tree types (mangrove, palm, deciduous, coniferous, etc.), count trees, assess density
   - Flora: Identify plant species, assess vegetation diversity
   
2. **Environmental Features - Detailed Analysis:**
   - Water Bodies: Identify all water features (river, lake, ocean, pond, wetland, stream)
     * Assess water condition (clear, turbid, polluted)
     * Estimate size/area if possible
     * Note water level indicators
   - Terrain: Classify terrain type (forest, grassland, mountainous, coastal, delta, desert, etc.)
     * Assess soil/ground condition (dry, wet, eroded, compacted, etc.)
   - Vegetation: Assess coverage percentage, health status, diversity
     * Note vegetation patterns and distribution
   
3. **Ecosystem Health Assessment:**
   - Biodiversity: Assess species diversity and ecosystem richness
   - Ecosystem Health Score: Rate overall ecosystem health (0-100)
   - Threats: Identify visible threats (pollution, erosion, deforestation, etc.)
   - Positive Indicators: Note healthy ecosystem signs (diverse wildlife, healthy vegetation, etc.)
   
4. **Climate & Weather Indicators:**
   - Visible weather conditions (sunny, cloudy, rainy, foggy, etc.)
   - Temperature indicators (snow, ice, heat haze, etc.)
   - Precipitation evidence (wet ground, puddles, flooding, etc.)
   - Seasonal markers (leaf colors, flowering, migration patterns, etc.)
   
5. **Human Impact Assessment:**
   - Infrastructure: Buildings, roads, bridges, dams, etc.
   - Agricultural Activity: Farmland, crops, irrigation systems
   - Industrial Activity: Factories, mining, construction
   - Pollution Indicators: Smoke, waste, oil slicks, etc.
   - Severity: Assess level of human impact (none, low, moderate, high)
   
6. **Air Quality Indicators:**
   - Visible air quality markers (smoke, haze, smog, dust, etc.)
   - Atmospheric clarity assessment
   
7. **Landscape Elements:**
   - Natural formations (hills, valleys, cliffs, etc.)
   - Man-made structures
   - Transportation infrastructure
   - Unique geological features
   
8. **Comprehensive Scene Description:**
   - Overall scene summary with key observations
   - Notable features and anomalies
   - Ecological assessment and health evaluation
   - Environmental concerns or positive developments
   - Recommendations for monitoring or action

9. **Bounding Boxes:**
   - For each significant object, animal, tree group, or feature
   - Provide normalized coordinates (0-1) with xmin, ymin, xmax, ymax
   - Include descriptive labels and confidence scores
   - Categorize: animal, tree, water, structure, or other

Return detailed results as structured JSON. Be thorough, specific, and accurate. Focus on environmental health, biodiversity, and any changes or concerns visible in the scene."""
        
        sensitivity_modifiers = {
            'low': "\n\n**Analysis Mode**: Conservative - Only report clearly visible, high-confidence findings. Focus on obvious features.",
            'medium': "\n\n**Analysis Mode**: Balanced - Report all reasonably visible features with moderate confidence. Include subtle indicators.",
            'high': "\n\n**Analysis Mode**: Comprehensive - Report all potential features, even subtle ones. Include low-confidence observations with appropriate confidence scores."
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
