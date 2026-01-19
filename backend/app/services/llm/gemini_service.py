"""
Gemini Vision Service - Google Gemini-based image analysis
Provides detailed scene understanding with universal object detection
"""
import os
import json
from typing import Dict, List, Optional
from datetime import datetime


class GeminiVisionService:
    """
    LLM-based image analysis using Google Gemini Vision.
    Provides comprehensive scene understanding and object detection.
    """
    
    def __init__(self, api_key: str = None, model: str = None):
        """
        Initialize Gemini Vision Service.
        
        Args:
            api_key: Gemini API key (defaults to GEMINI_API_KEY env var)
            model: Model name (defaults to GEMINI_MODEL env var or gemini-2.0-flash-exp)
        """
        from google import genai
        from google.genai import types
        
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')
        self.model_name = model or os.getenv('GEMINI_MODEL', 'gemini-2.0-flash-exp')
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not set")
        
        self.client = genai.Client(api_key=self.api_key)
        self.types = types
        
        # Detection schema for structured output
        self.detection_schema = self._build_detection_schema()
    
    def analyze(
        self,
        image_data: bytes,
        min_confidence: float = 0.3,
        sensitivity: str = 'medium',
        include_text: bool = True,
        detailed: bool = True
    ) -> Dict:
        """
        Analyze an image for universal object detection.
        
        Args:
            image_data: Raw image bytes
            min_confidence: Minimum confidence threshold
            sensitivity: Detection sensitivity (low, medium, high)
            include_text: Whether to include text/OCR detection
            detailed: Whether to provide detailed descriptions
            
        Returns:
            Dictionary with comprehensive detection results
        """
        # Build prompt
        prompt = self._build_prompt(sensitivity, include_text, detailed)
        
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
            result = json.loads(response.text)
            
            # Filter bounding boxes by confidence
            filtered_boxes = [
                box for box in result.get('bounding_boxes', [])
                if box.get('confidence', 0) >= min_confidence
            ]
            
            return {
                'scene_summary': result.get('scene_summary', ''),
                'primary_objects': result.get('primary_objects', {}),
                'environment': result.get('environment', {}),
                'notable_features': result.get('notable_features', []),
                'ecological_assessment': result.get('ecological_assessment', ''),
                'confidence': result.get('confidence', 0),
                'bounding_boxes': filtered_boxes,
                'detected_categories': result.get('detected_categories', []),
                'objects_count': result.get('objects_count', 0),
                'analysis_metadata': {
                    'model': self.model_name,
                    'sensitivity': sensitivity,
                    'mode': 'llm'
                },
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            raise Exception(f"Gemini analysis error: {e}")
    
    def _build_prompt(self, sensitivity: str, include_text: bool, detailed: bool) -> str:
        """Build the analysis prompt based on options"""
        
        base_prompt = """You are an advanced AI vision system capable of detecting and analyzing ANYTHING in an image.

## YOUR TASK: COMPREHENSIVE IMAGE ANALYSIS

Analyze this image thoroughly and detect ALL visible elements:

### 1. OBJECT DETECTION (Detect EVERYTHING)
- **Animals**: Wildlife, pets, birds, fish, insects, marine life - identify species when possible
- **Plants & Vegetation**: Trees (type & count), flowers, crops, grass, shrubs
- **People**: Count, activities, clothing, age groups
- **Vehicles**: Cars, trucks, bikes, planes, boats, drones - include make/model if visible
- **Buildings & Structures**: Houses, offices, bridges, landmarks, monuments
- **Equipment & Tools**: Machinery, electronics, furniture, appliances
- **Products & Objects**: Food, clothing, sports equipment, art, toys
- **Text & Signs**: Read ALL visible text, signs, logos, labels, license plates

### 2. ENVIRONMENT ANALYSIS
- **Scene Type**: Indoor/outdoor, urban/rural, aerial/ground level
- **Location Type**: Specific environment (office, park, street, beach, forest, etc.)
- **Weather & Lighting**: Time of day, weather conditions, lighting quality
- **Terrain & Ground**: Surface type, condition, materials
- **Water Features**: Any water bodies, condition, type
- **Air Quality**: Visible indicators (smoke, haze, etc.)

### 3. COMPREHENSIVE ASSESSMENT
- **Scene Summary**: What is happening in this image? What's the main subject?
- **Notable Features**: Unique, interesting, or important elements
- **Quality Assessment**: Image quality, visibility, any issues
- **Context Clues**: What can you infer about the location, time, purpose?

### 4. BOUNDING BOXES
For EACH significant object detected:
- Provide normalized coordinates (0-1 range): xmin, ymin, xmax, ymax
- Include descriptive label and confidence score
- Categorize: animal, tree, plant, vehicle, building, person, object, water, text, other

### IMPORTANT GUIDELINES:
1. Be THOROUGH - detect and describe EVERYTHING visible
2. Be SPECIFIC - use precise names, species, brands, types when identifiable
3. Be ACCURATE - only report what you can see, indicate uncertainty when appropriate
4. Count ACCURATELY - provide exact counts or estimates with ranges
5. For text/OCR - read ALL visible text, even partial
6. Include CONTEXT - what's the story this image tells?"""

        sensitivity_modifiers = {
            'low': """

**Analysis Mode: CONSERVATIVE**
- Only report clearly visible, high-confidence findings
- Focus on major, obvious elements
- Minimum confidence threshold: 0.7
- Prioritize accuracy over completeness""",
            
            'medium': """

**Analysis Mode: BALANCED**
- Report all reasonably visible features
- Include moderately confident observations
- Minimum confidence threshold: 0.5
- Balance between accuracy and completeness""",
            
            'high': """

**Analysis Mode: COMPREHENSIVE**
- Report ALL potential features, even subtle ones
- Include low-confidence observations with appropriate scores
- Minimum confidence threshold: 0.3
- Maximize detection - better to include uncertain findings
- Look for hidden or partially visible objects
- Detect fine details and small objects"""
        }
        
        prompt = base_prompt + sensitivity_modifiers.get(sensitivity, sensitivity_modifiers['medium'])
        
        if include_text:
            prompt += """

**TEXT DETECTION ENABLED**
- Use OCR to read ALL visible text
- Include signs, labels, logos, license plates, handwritten notes
- Report text in original language and provide translation if not English"""
        
        if detailed:
            prompt += """

**DETAILED ANALYSIS MODE**
- Provide rich descriptions for each detected element
- Include relationships between objects
- Describe spatial arrangement and composition
- Note colors, textures, patterns, and materials"""
        
        prompt += """

Return your analysis as structured JSON following the exact schema provided. Be as comprehensive and accurate as possible."""
        
        return prompt
    
    def _build_detection_schema(self) -> dict:
        """Build the JSON schema for structured output"""
        return {
            "type": "object",
            "properties": {
                "scene_summary": {
                    "type": "string",
                    "description": "Comprehensive summary of EVERYTHING visible in the image"
                },
                "primary_objects": {
                    "type": "object",
                    "properties": {
                        "animals": {
                            "type": "array",
                            "description": "ALL animals detected",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "species": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "behavior": {"type": "string"},
                                    "age_group": {"type": "string", "enum": ["juvenile", "adult", "unknown"]},
                                    "health_status": {"type": "string"}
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
                                            "tree_type": {"type": "string"},
                                            "count": {"type": "integer"},
                                            "health": {"type": "string", "enum": ["healthy", "stressed", "dying", "dead"]}
                                        }
                                    }
                                },
                                "density": {"type": "string", "enum": ["sparse", "moderate", "dense"]}
                            }
                        },
                        "plants": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "species": {"type": "string"},
                                    "coverage_area": {"type": "string"},
                                    "health": {"type": "string"}
                                }
                            }
                        },
                        "objects": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {"type": "string"},
                                    "category": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "color": {"type": "string"},
                                    "condition": {"type": "string"},
                                    "brand": {"type": "string"},
                                    "details": {"type": "string"}
                                }
                            }
                        },
                        "people": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "count": {"type": "integer"},
                                    "activity": {"type": "string"},
                                    "attire": {"type": "string"},
                                    "age_group": {"type": "string"}
                                }
                            }
                        },
                        "text_detected": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "text": {"type": "string"},
                                    "type": {"type": "string"},
                                    "language": {"type": "string"}
                                }
                            }
                        }
                    }
                },
                "environment": {
                    "type": "object",
                    "properties": {
                        "scene_type": {"type": "string"},
                        "location_type": {"type": "string"},
                        "water_bodies": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "size": {"type": "string", "enum": ["small", "medium", "large"]},
                                    "condition": {"type": "string"},
                                    "clarity": {"type": "string", "enum": ["clear", "turbid", "polluted", "unknown"]}
                                }
                            }
                        },
                        "terrain_type": {"type": "string"},
                        "terrain_condition": {"type": "string"},
                        "vegetation_coverage": {"type": "string"},
                        "vegetation_health": {"type": "string", "enum": ["healthy", "stressed", "declining", "dead", "unknown", "n/a"]},
                        "weather_visible": {"type": "string"},
                        "lighting": {"type": "string"},
                        "time_of_day": {"type": "string", "enum": ["morning", "afternoon", "evening", "night", "unknown"]},
                        "human_impact": {
                            "type": "object",
                            "properties": {
                                "presence": {"type": "boolean"},
                                "types": {"type": "array", "items": {"type": "string"}},
                                "severity": {"type": "string", "enum": ["none", "low", "moderate", "high"]}
                            }
                        },
                        "ecosystem_health": {
                            "type": "object",
                            "properties": {
                                "overall_score": {"type": "number"},
                                "threats": {"type": "array", "items": {"type": "string"}},
                                "positive_indicators": {"type": "array", "items": {"type": "string"}}
                            }
                        }
                    }
                },
                "notable_features": {
                    "type": "array",
                    "items": {"type": "string"}
                },
                "ecological_assessment": {"type": "string"},
                "detected_categories": {
                    "type": "array",
                    "items": {"type": "string"}
                },
                "objects_count": {"type": "integer"},
                "confidence": {"type": "number"},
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
                            "category": {"type": "string"}
                        },
                        "required": ["ymin", "xmin", "ymax", "xmax", "label", "confidence"]
                    }
                }
            },
            "required": ["scene_summary", "primary_objects", "environment", "confidence", "bounding_boxes", "detected_categories", "objects_count"]
        }


# Singleton instance
_service: Optional[GeminiVisionService] = None


def get_gemini_service() -> GeminiVisionService:
    """Get singleton Gemini service instance"""
    global _service
    if _service is None:
        _service = GeminiVisionService()
    return _service
