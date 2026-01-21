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
                'scene_brief': result.get('scene_brief', ''),
                'scene_classification': result.get('scene_classification', 'mixed_other'),
                'scene_summary': result.get('scene_summary', ''),
                'high_confidence_counts': result.get('high_confidence_counts', {}),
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
        
        base_prompt = """You are an advanced AI vision system for comprehensive image and video analysis.

## YOUR TASK: COMPREHENSIVE IMAGE/VIDEO ANALYSIS

### FIRST: PROVIDE A SCENE BRIEF (2-3 sentences)
Start by describing WHAT this image/video shows overall. What is the main subject? What type of scene is this? Give a brief, informative summary that captures the essence of the visual content.

### SCENE CLASSIFICATION
Classify this scene into one of these categories:
- **Urban City**: Skyscrapers, city streets, downtown areas, metropolitan scenes
- **Suburban**: Residential neighborhoods, houses, suburbs
- **Rural/Countryside**: Farmland, fields, countryside landscapes
- **Forest/Woodland**: Dense trees, forest areas, woodland
- **Coastal/Beach**: Ocean, beaches, shorelines, coastal areas
- **Wetland/Mangrove**: Mangrove forests, swamps, marshes, wetlands
- **Water Body**: Lakes, rivers, ponds, reservoirs
- **Mountain/Highland**: Mountains, hills, elevated terrain
- **Desert/Arid**: Desert landscapes, arid regions
- **Indoor**: Interior spaces, buildings inside
- **Mixed/Other**: Combination or other scene types

### COMPREHENSIVE OBJECT DETECTION

Detect and count ALL visible elements. **IMPORTANT: Only include counts for objects with ≥90% confidence.**

#### Natural Elements:
- **Trees**: Count total trees, identify types (mangrove trees, palm trees, pine trees, oak, etc.)
- **Vegetation**: Grass, shrubs, bushes, flowers, crops
- **Water**: Rivers, lakes, ocean, ponds, streams, puddles
- **Sky**: Clear, cloudy, sunset, sunrise
- **Terrain**: Plain land, hills, mountains, beaches, soil

#### Wildlife & Animals:
- **Birds**: Species and count (eagles, herons, pelicans, sparrows, etc.)
- **Mammals**: Species and count (deer, elephants, dogs, cats, etc.)
- **Marine Life**: Fish, dolphins, turtles, etc.
- **Other Animals**: Reptiles, insects, etc.

#### Human & Urban Elements:
- **People**: Count and activities
- **Buildings**: Houses, offices, skyscrapers, shops, warehouses
- **Infrastructure**: Roads, bridges, power lines, poles
- **Vehicles**: Cars, trucks, boats, planes

#### Other Objects:
- **Equipment**: Machinery, tools, furniture
- **Signs & Text**: Read all visible text

### ENVIRONMENT ANALYSIS
- Scene type (indoor/outdoor)
- Location type (specific environment)
- Weather conditions visible
- Lighting conditions
- Time of day estimate

### HIGH CONFIDENCE COUNTS (≥90% confidence only)
Provide a separate section listing ONLY objects you can count with ≥90% certainty:
- Format: "object_name: count"
- Example: "trees: 15", "birds: 3", "buildings: 2"

### BOUNDING BOXES
For each significant object:
- Normalized coordinates (0-1): xmin, ymin, xmax, ymax
- Label, confidence score, category

### GUIDELINES:
1. **SCENE BRIEF FIRST** - Always start with 2-3 sentence overview
2. **BE SPECIFIC** - Use precise names (mangrove tree vs just tree, skyscraper vs building)
3. **HIGH CONFIDENCE COUNTS** - Only count objects you're ≥90% sure about
4. **CLASSIFY THE SCENE** - What type of environment is this?
5. **BE THOROUGH** - Detect everything visible"""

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
                "scene_brief": {
                    "type": "string",
                    "description": "2-3 sentence overview of what this image shows - the main subject and scene type"
                },
                "scene_classification": {
                    "type": "string",
                    "enum": ["urban_city", "suburban", "rural_countryside", "forest_woodland", "coastal_beach", "wetland_mangrove", "water_body", "mountain_highland", "desert_arid", "indoor", "mixed_other"],
                    "description": "Primary classification of the scene type"
                },
                "scene_summary": {
                    "type": "string",
                    "description": "Comprehensive detailed summary of EVERYTHING visible in the image"
                },
                "high_confidence_counts": {
                    "type": "object",
                    "description": "Object counts with >=90% confidence only",
                    "properties": {
                        "trees": {"type": "integer"},
                        "buildings": {"type": "integer"},
                        "people": {"type": "integer"},
                        "vehicles": {"type": "integer"},
                        "birds": {"type": "integer"},
                        "animals": {"type": "integer"},
                        "water_bodies": {"type": "integer"},
                        "skyscrapers": {"type": "integer"},
                        "houses": {"type": "integer"},
                        "mangrove_trees": {"type": "integer"},
                        "palm_trees": {"type": "integer"},
                        "boats": {"type": "integer"},
                        "roads": {"type": "integer"}
                    }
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
            "required": ["scene_brief", "scene_classification", "scene_summary", "high_confidence_counts", "primary_objects", "environment", "confidence", "bounding_boxes", "detected_categories", "objects_count"]
        }


# Singleton instance
_service: Optional[GeminiVisionService] = None


def get_gemini_service() -> GeminiVisionService:
    """Get singleton Gemini service instance"""
    global _service
    if _service is None:
        _service = GeminiVisionService()
    return _service
