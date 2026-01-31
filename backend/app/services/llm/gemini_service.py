"""
Gemini Vision Service - Google Gemini-based image analysis (Enhanced v2)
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
    
    Enhanced v2:
    - Better prompts for object detection with bounding boxes
    - Improved counting for buildings, vehicles, people
    - Better urban scene analysis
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
        min_confidence: float = 0.2,
        sensitivity: str = 'high',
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
        
        # Detect image format
        mime_type = self._detect_mime_type(image_data)
        
        try:
            # Call Gemini API
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=[
                    prompt,
                    self.types.Part.from_bytes(
                        data=image_data,
                        mime_type=mime_type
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
            
            # Calculate objects count from high confidence counts
            high_conf_counts = result.get('high_confidence_counts', {})
            total_counted = sum(
                v for v in high_conf_counts.values() 
                if isinstance(v, (int, float))
            )
            
            # Use the higher of: reported count, counted objects, or bounding boxes
            objects_count = max(
                result.get('objects_count', 0),
                total_counted,
                len(filtered_boxes)
            )
            
            return {
                'scene_brief': result.get('scene_brief', ''),
                'scene_classification': result.get('scene_classification', 'mixed_other'),
                'scene_summary': result.get('scene_summary', ''),
                'high_confidence_counts': high_conf_counts,
                'primary_objects': result.get('primary_objects', {}),
                'environment': result.get('environment', {}),
                'notable_features': result.get('notable_features', []),
                'ecological_assessment': result.get('ecological_assessment', ''),
                'confidence': result.get('confidence', 0),
                'bounding_boxes': filtered_boxes,
                'detected_categories': result.get('detected_categories', []),
                'objects_count': objects_count,
                'analysis_metadata': {
                    'model': self.model_name,
                    'sensitivity': sensitivity,
                    'mode': 'llm'
                },
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            raise Exception(f"Gemini analysis error: {e}")
    
    def _detect_mime_type(self, image_data: bytes) -> str:
        """Detect image MIME type from magic bytes"""
        if image_data[:4] == b'\x89PNG':
            return "image/png"
        elif image_data[:2] == b'\xff\xd8':
            return "image/jpeg"
        elif image_data[:4] == b'RIFF' and image_data[8:12] == b'WEBP':
            return "image/webp"
        elif image_data[:3] == b'GIF':
            return "image/gif"
        else:
            return "image/jpeg"  # Default fallback
    
    def _build_prompt(self, sensitivity: str, include_text: bool, detailed: bool) -> str:
        """Build the analysis prompt based on options"""
        
        base_prompt = """You are an advanced AI vision system specialized in comprehensive image analysis.

## YOUR TASK: DETAILED IMAGE ANALYSIS WITH OBJECT DETECTION

### STEP 1: SCENE BRIEF (REQUIRED - 2-3 sentences)
Describe what this image shows. What is the main subject? What type of scene is this?
Example: "This is an aerial photograph of the New York City skyline, featuring the iconic Empire State Building prominently in the center. The image shows a dense urban landscape with numerous skyscrapers and buildings stretching to the horizon."

### STEP 2: SCENE CLASSIFICATION
Classify this scene into ONE of these categories:
- urban_city (cities, downtown areas, skyscrapers)
- suburban (residential areas, houses)
- rural_countryside (farms, fields)
- forest_woodland (dense trees, forests)
- coastal_beach (beaches, oceans)
- wetland_mangrove (wetlands, mangroves)
- water_body (lakes, rivers)
- mountain_highland (mountains, hills)
- desert_arid (deserts)
- indoor (interior spaces)
- mixed_other (combination scenes)

### STEP 3: COUNT ALL VISIBLE OBJECTS (CRITICAL!)
For each object type, provide an exact count. ONLY count objects you're 90%+ confident about.

**Buildings & Structures:**
- skyscrapers: [count exactly]
- buildings: [count exactly - all buildings including offices, apartments]
- houses: [count exactly]
- bridges: [count exactly]
- towers: [count exactly]

**Vehicles:**
- cars: [count exactly]
- trucks: [count exactly]
- boats: [count exactly]
- planes: [count exactly]
- buses: [count exactly]

**Nature:**
- trees: [count exactly]
- palm_trees: [count exactly]
- water_bodies: [count exactly - lakes, rivers, ocean areas]

**Living Things:**
- people: [count exactly]
- birds: [count exactly]
- animals: [count exactly - specify type]

### STEP 4: PROVIDE BOUNDING BOXES
For the most prominent objects (up to 20), provide normalized bounding box coordinates:
- xmin, ymin: top-left corner (0.0 to 1.0)
- xmax, ymax: bottom-right corner (0.0 to 1.0)
- label: specific object name (e.g., "Empire State Building", "yellow taxi", "oak tree")
- confidence: your confidence level (0.0 to 1.0)
- category: general category (building, vehicle, person, animal, plant, infrastructure, object)

IMPORTANT: Actually draw mental bounding boxes around objects. Be specific!

### STEP 5: ENVIRONMENT ANALYSIS
- scene_type: indoor/outdoor
- location_type: specific location description
- weather_visible: weather conditions if visible
- lighting: lighting conditions
- time_of_day: morning/afternoon/evening/night/unknown

### STEP 6: NOTABLE FEATURES
List 3-5 notable features or landmarks visible in the image.

### STEP 7: ASSESSMENT
Provide an overall assessment of the scene - what's significant about it?

### OUTPUT REQUIREMENTS:
1. Be SPECIFIC - name exact objects, buildings, landmarks when recognizable
2. COUNT accurately - don't estimate, count what you see
3. BOUNDING BOXES must be provided for major objects
4. objects_count should equal total number of distinct objects detected
5. confidence should reflect your overall analysis confidence"""

        sensitivity_modifiers = {
            'low': """

**Analysis Mode: CONSERVATIVE**
- Only report clearly visible, high-confidence findings
- Focus on major, prominent elements
- Minimum confidence: 0.7
- Prioritize accuracy over completeness""",
            
            'medium': """

**Analysis Mode: BALANCED**
- Report all reasonably visible features
- Include moderately confident observations
- Minimum confidence: 0.5
- Balance accuracy and completeness""",
            
            'high': """

**Analysis Mode: COMPREHENSIVE**
- Report ALL visible elements including small/distant objects
- Include observations with lower confidence (mark accordingly)
- Minimum confidence: 0.3
- Count EVERYTHING you can identify
- Look for partially visible or obscured objects
- Detect fine details"""
        }
        
        prompt = base_prompt + sensitivity_modifiers.get(sensitivity, sensitivity_modifiers['high'])
        
        if include_text:
            prompt += """

**TEXT DETECTION ENABLED**
- Read ALL visible text (signs, labels, billboards, etc.)
- Include text in original language
- Provide translation if not English"""
        
        if detailed:
            prompt += """

**DETAILED MODE**
- Provide rich descriptions for detected objects
- Note colors, materials, conditions
- Describe spatial relationships
- Include architectural styles for buildings"""
        
        prompt += """

Return your analysis as structured JSON. Be thorough and accurate!"""
        
        return prompt
    
    def _build_detection_schema(self) -> dict:
        """Build the JSON schema for structured output"""
        return {
            "type": "object",
            "properties": {
                "scene_brief": {
                    "type": "string",
                    "description": "2-3 sentence overview of what this image shows"
                },
                "scene_classification": {
                    "type": "string",
                    "enum": ["urban_city", "suburban", "rural_countryside", "forest_woodland", 
                             "coastal_beach", "wetland_mangrove", "water_body", "mountain_highland", 
                             "desert_arid", "indoor", "mixed_other"],
                    "description": "Primary classification of the scene type"
                },
                "scene_summary": {
                    "type": "string",
                    "description": "Detailed summary of everything visible in the image"
                },
                "high_confidence_counts": {
                    "type": "object",
                    "description": "Exact counts of objects with >=90% confidence",
                    "properties": {
                        "trees": {"type": "integer"},
                        "buildings": {"type": "integer"},
                        "skyscrapers": {"type": "integer"},
                        "houses": {"type": "integer"},
                        "people": {"type": "integer"},
                        "vehicles": {"type": "integer"},
                        "cars": {"type": "integer"},
                        "trucks": {"type": "integer"},
                        "buses": {"type": "integer"},
                        "birds": {"type": "integer"},
                        "animals": {"type": "integer"},
                        "water_bodies": {"type": "integer"},
                        "palm_trees": {"type": "integer"},
                        "boats": {"type": "integer"},
                        "roads": {"type": "integer"},
                        "bridges": {"type": "integer"},
                        "towers": {"type": "integer"},
                        "planes": {"type": "integer"}
                    }
                },
                "primary_objects": {
                    "type": "object",
                    "properties": {
                        "buildings": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {"type": "string"},
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "style": {"type": "string"},
                                    "height": {"type": "string"}
                                }
                            }
                        },
                        "animals": {
                            "type": "array",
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
                        "vehicles": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "color": {"type": "string"},
                                    "details": {"type": "string"}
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
                        }
                    }
                },
                "notable_features": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "3-5 notable features or landmarks visible"
                },
                "ecological_assessment": {"type": "string"},
                "detected_categories": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of all detected object categories"
                },
                "objects_count": {
                    "type": "integer",
                    "description": "Total number of distinct objects detected"
                },
                "confidence": {
                    "type": "number",
                    "description": "Overall analysis confidence (0-1)"
                },
                "bounding_boxes": {
                    "type": "array",
                    "description": "Bounding boxes for prominent objects",
                    "items": {
                        "type": "object",
                        "properties": {
                            "xmin": {"type": "number", "description": "Left edge (0-1)"},
                            "ymin": {"type": "number", "description": "Top edge (0-1)"},
                            "xmax": {"type": "number", "description": "Right edge (0-1)"},
                            "ymax": {"type": "number", "description": "Bottom edge (0-1)"},
                            "label": {"type": "string", "description": "Specific object label"},
                            "confidence": {"type": "number", "description": "Detection confidence (0-1)"},
                            "category": {"type": "string", "description": "Object category"}
                        },
                        "required": ["xmin", "ymin", "xmax", "ymax", "label", "confidence"]
                    }
                }
            },
            "required": ["scene_brief", "scene_classification", "scene_summary", 
                        "high_confidence_counts", "primary_objects", "environment", 
                        "confidence", "bounding_boxes", "detected_categories", "objects_count"]
        }


# Singleton instance
_service: Optional[GeminiVisionService] = None


def get_gemini_service() -> GeminiVisionService:
    """Get singleton Gemini service instance"""
    global _service
    if _service is None:
        _service = GeminiVisionService()
    return _service
