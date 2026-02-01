"""
Gemini Vision Service - Google Gemini-based image analysis (Enhanced v3)
Provides comprehensive scene understanding with universal object detection
Supports generalized image/video analysis including survey and CCTV modes
"""
import os
import json
from typing import Dict, List, Optional
from datetime import datetime


class GeminiVisionService:
    """
    LLM-based image analysis using Google Gemini Vision.
    Provides comprehensive scene understanding and object detection.
    
    Enhanced v3:
    - Comprehensive object detection across 20+ categories
    - Time-of-day and lighting analysis
    - Scene explanation and contextual understanding
    - Anomaly detection for survey/CCTV analysis
    - Support for general, survey, and CCTV analysis modes
    """
    
    def __init__(self, api_key: str = None, model: str = None):
        """
        Initialize Gemini Vision Service.
        
        Args:
            api_key: Gemini API key (defaults to GEMINI_API_KEY env var)
            model: Model name (defaults to GEMINI_MODEL env var or gemini-1.5-flash)
        """
        from google import genai
        from google.genai import types
        
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')
        self.model_name = model or os.getenv('GEMINI_MODEL', 'gemini-1.5-flash')
        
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
        detailed: bool = True,
        analysis_mode: str = 'general',
        enable_anomaly_detection: bool = False
    ) -> Dict:
        """
        Analyze an image for universal object detection.
        
        Args:
            image_data: Raw image bytes
            min_confidence: Minimum confidence threshold
            sensitivity: Detection sensitivity (low, medium, high)
            include_text: Whether to include text/OCR detection
            detailed: Whether to provide detailed descriptions
            analysis_mode: Analysis mode - 'general', 'survey', 'cctv', 'environmental'
            enable_anomaly_detection: Whether to detect anomalies
            
        Returns:
            Dictionary with comprehensive detection results
        """
        # Build prompt based on analysis mode
        prompt = self._build_prompt(
            sensitivity, 
            include_text, 
            detailed, 
            analysis_mode,
            enable_anomaly_detection
        )
        
        # Detect image format
        mime_type = self._detect_mime_type(image_data)
        
        try:
            # Call Gemini API - simplified without complex schema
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
                    response_mime_type="application/json"
                )
            )
            
            # Parse response - handle potential formatting issues
            response_text = response.text.strip()
            # Remove markdown code blocks if present
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            result = json.loads(response_text)
            
            # Filter bounding boxes by confidence
            filtered_boxes = [
                box for box in result.get('bounding_boxes', [])
                if box.get('confidence', 0) >= min_confidence
            ]
            
            # Calculate objects count from detected_objects
            detected_objects = result.get('detected_objects', {})
            total_from_detected = sum(
                obj.get('count', 0) for obj in detected_objects.values()
                if isinstance(obj, dict)
            )
            
            # Also check high_confidence_counts for backward compatibility
            high_conf_counts = result.get('high_confidence_counts', {})
            total_counted = sum(
                v for v in high_conf_counts.values() 
                if isinstance(v, (int, float))
            )
            
            # Use the higher of: reported count, counted objects, or bounding boxes
            objects_count = max(
                result.get('objects_count', 0),
                total_from_detected,
                total_counted,
                len(filtered_boxes)
            )
            
            return {
                # New generalized fields
                'scene_overview': result.get('scene_overview', result.get('scene_brief', '')),
                'time_of_day': result.get('time_of_day', 'unknown'),
                'lighting_conditions': result.get('lighting_conditions', 'unknown'),
                'scene_explanation': result.get('scene_explanation', result.get('scene_summary', '')),
                'detected_objects': detected_objects,
                'anomalies_detected': result.get('anomalies_detected', []),
                
                # Existing fields for compatibility
                'scene_brief': result.get('scene_brief', result.get('scene_overview', '')),
                'scene_classification': result.get('scene_classification', 'mixed_other'),
                'scene_summary': result.get('scene_summary', result.get('scene_explanation', '')),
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
                    'mode': 'llm',
                    'analysis_mode': analysis_mode,
                    'anomaly_detection_enabled': enable_anomaly_detection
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
    
    def _build_prompt(
        self, 
        sensitivity: str, 
        include_text: bool, 
        detailed: bool,
        analysis_mode: str = 'general',
        enable_anomaly_detection: bool = False
    ) -> str:
        """Build the analysis prompt based on options and mode"""
        
        base_prompt = """You are an advanced AI vision system specialized in comprehensive image and video frame analysis.

## YOUR TASK: COMPREHENSIVE IMAGE ANALYSIS WITH UNIVERSAL OBJECT DETECTION

### STEP 1: SCENE OVERVIEW (REQUIRED - 2-3 sentences)
Provide a natural, descriptive overview of the image as if describing it to someone who cannot see it.
Include: image source context (drone/camera/satellite if identifiable), environment type (forest, urban, coastal, etc.), 
time of day, weather conditions, and the most prominent subjects or activities.

EXAMPLES of good scene overviews:
- "A dense forest area captured from a drone during late afternoon, showing a herd of elephants walking through thick vegetation along a narrow clearing. The golden sunlight filters through the tree canopy."
- "An urban intersection photographed from street level during morning rush hour, with moderate traffic including cars, buses, and pedestrians crossing at the crosswalk. Clear weather conditions with slight haze."
- "A coastal fishing village viewed from above, featuring colorful boats moored along a wooden pier. The calm blue waters reflect the early morning light, with several fishing nets visible on the shore."

Be specific about what you SEE, not what you assume. Count objects when relevant.

### STEP 2: TIME OF DAY AND LIGHTING ANALYSIS (REQUIRED)
Analyze the lighting conditions to determine:
- time_of_day: Choose ONE from: "dawn", "morning", "midday", "afternoon", "golden_hour", "evening", "dusk", "night", "unknown"
- lighting_conditions: Choose ONE from: "natural_daylight", "natural_overcast", "natural_sunrise", "natural_sunset", "natural_golden_hour", "natural_blue_hour", "artificial_indoor", "artificial_outdoor", "mixed_lighting", "low_light", "night_time", "unknown"

Look for indicators: sun position, shadows, sky colors, artificial lights, etc.

### STEP 3: SCENE CLASSIFICATION
Classify this scene into ONE of these categories:
- urban_city (cities, downtown areas, skyscrapers, commercial districts)
- suburban (residential areas, houses, neighborhoods)
- rural_countryside (farms, agricultural fields, countryside)
- forest_woodland (dense trees, forests, woodland areas)
- coastal_beach (beaches, coastlines, seaside areas)
- coastal_harbor (ports, harbors, marinas)
- wetland_mangrove (wetlands, mangroves, marshes)
- water_body (lakes, rivers, ponds, streams)
- ocean_sea (open ocean, sea views)
- mountain_highland (mountains, hills, highlands)
- desert_arid (deserts, arid regions)
- agricultural (farmland, crop fields, plantations)
- industrial (factories, industrial areas, power plants)
- infrastructure (roads, bridges, power lines, construction)
- religious_cultural (temples, churches, mosques, monuments)
- island (islands, archipelagos)
- indoor (interior spaces, buildings inside)
- mixed_other (combination scenes)

### STEP 4: COMPREHENSIVE OBJECT DETECTION (CRITICAL!)
Identify and count ALL objects in the image. For each category detected, provide:
- count: exact number detected
- confidence: your confidence level (0.0 to 1.0)
- types: array of specific sub-types identified

**NATURAL LANDSCAPE:**
- sky: [count visible sky regions, note cloud types if any]
- clouds: [count distinct cloud formations]
- mountains: [count mountain peaks/ranges visible]
- hills: [count hills]
- valleys: [count valleys]
- rocks: [count notable rock formations]

**WATER BODIES:**
- ocean: [count ocean/sea areas]
- rivers: [count rivers]
- lakes: [count lakes]
- ponds: [count ponds]
- streams: [count streams]
- waterfalls: [count waterfalls]
- coastal_lines: [count distinct coastline segments]
- beaches: [count beach areas]

**VEGETATION:**
- trees: [count all trees - specify types: palm, pine, oak, mangrove, deciduous, etc.]
- forests: [count forest areas]
- grass_areas: [count grass/lawn areas]
- shrubs: [count shrubs/bushes]
- agriculture_fields: [count crop/agricultural fields - specify crop types if identifiable]
- gardens: [count gardens]
- crops: [count crop rows or distinct crop areas]

**WILDLIFE:**
- animals: [count all animals - specify species]
- birds: [count all birds - specify species if identifiable]
- fish: [count fish if visible]
- marine_life: [count marine animals]
- insects: [count notable insects]

**BUILDINGS & STRUCTURES:**
- buildings: [count all buildings - specify type: residential, commercial, industrial]
- houses: [count houses]
- skyscrapers: [count skyscrapers/high-rises]
- temples: [count temples/religious structures]
- churches: [count churches]
- mosques: [count mosques]
- monuments: [count monuments/statues]
- towers: [count towers: cell towers, water towers, transmission towers, etc.]
- bridges: [count bridges]
- dams: [count dams]
- construction_sites: [count construction areas]

**INFRASTRUCTURE:**
- roads: [count roads - specify type: highway, main road, local road, dirt road]
- highways: [count highways/expressways]
- traffic_lights: [count traffic signals]
- street_lights: [count street lamps]
- power_lines: [count power line segments/poles]
- railway_tracks: [count railway lines]
- parking_lots: [count parking areas]
- sidewalks: [count sidewalks/pathways]
- fences: [count fences/walls]

**TRANSPORTATION:**
- cars: [count cars - note colors if distinctive]
- trucks: [count trucks]
- buses: [count buses]
- motorcycles: [count motorcycles]
- bicycles: [count bicycles]
- boats: [count boats - specify type: fishing, cargo, yacht, etc.]
- ships: [count ships]
- airplanes: [count aircraft]
- trains: [count trains]
- helicopters: [count helicopters]

**GEOGRAPHIC FEATURES:**
- islands: [count islands]
- peninsulas: [count peninsulas]
- cliffs: [count cliffs]
- caves: [count visible caves]

**PEOPLE:**
- people: [count all people - note activities if visible]
- crowds: [count crowd areas and estimate density]

### STEP 5: PROVIDE BOUNDING BOXES (up to 30 objects)
For the most prominent objects, provide normalized bounding box coordinates:
- xmin, ymin: top-left corner (0.0 to 1.0)
- xmax, ymax: bottom-right corner (0.0 to 1.0)
- label: specific object name (e.g., "palm tree", "fishing boat", "temple spire")
- confidence: your confidence level (0.0 to 1.0)
- category: general category (building, vehicle, person, animal, vegetation, infrastructure, water_body, landscape, object)

### STEP 6: SCENE EXPLANATION (REQUIRED - detailed paragraph)
Write a comprehensive explanation of the scene that includes:
- Setting description (urban, rural, coastal, etc.)
- Time of day interpretation based on lighting
- Weather conditions if determinable
- Spatial relationships between major elements
- Notable visual characteristics
- Any activity or motion suggested
- Overall atmosphere and mood of the scene

Example: "This image captures a peaceful evening scene at a coastal fishing village. The setting sun casts warm golden light across the calm waters, where several traditional wooden fishing boats are moored near the shore. In the background, a cluster of small houses with colorful roofs dot the hillside, partially obscured by coconut palms. The sky shows the characteristic orange and purple hues of sunset, with a few scattered clouds catching the last rays of daylight. A group of fishermen can be seen on the beach, likely preparing for the next day's catch."

### STEP 7: ENVIRONMENT ANALYSIS
- scene_type: indoor/outdoor/mixed
- location_type: specific location description
- terrain_type: coastal, mountainous, flat, hilly, etc.
- water_bodies: describe any water features
- vegetation_coverage: sparse/moderate/dense/none
- weather_visible: clear, cloudy, rainy, foggy, etc.
- human_impact: level of human presence/development

### STEP 8: NOTABLE FEATURES
List 5-8 notable features, landmarks, or interesting elements visible in the image.

### STEP 9: ASSESSMENT
Provide an overall assessment of the scene - what makes it significant or interesting?
This replaces the previous ecological_assessment for general analysis."""

        # Mode-specific additions
        mode_additions = {
            'survey': """

### SURVEY MODE ADDITIONS:
Focus on infrastructure elements:
- Power line conditions (sagging, damage, vegetation encroachment)
- Road conditions (cracks, potholes, markings)
- Structural integrity of bridges, towers, buildings
- Vegetation clearance around infrastructure
- Any obstructions or hazards""",
            
            'cctv': """

### CCTV/SECURITY MODE ADDITIONS:
Focus on security-relevant elements:
- People presence, count, and activities
- Vehicle movements and parking
- Crowd density and flow
- Any unusual objects or placements
- Access points and entry/exit areas
- Time-sensitive activities""",
            
            'environmental': """

### ENVIRONMENTAL MODE ADDITIONS:
Focus on ecological elements:
- Ecosystem health indicators
- Wildlife presence and behavior
- Vegetation health and coverage
- Water quality indicators
- Human impact assessment
- Conservation concerns"""
        }
        
        prompt = base_prompt
        if analysis_mode in mode_additions:
            prompt += mode_additions[analysis_mode]
        
        # Anomaly detection
        if enable_anomaly_detection:
            prompt += """

### ANOMALY DETECTION (ENABLED)
Analyze the image for any anomalies or unusual conditions:

For each anomaly detected, provide:
- type: category of anomaly (obstruction, damage, intrusion, hazard, unusual_activity, unexpected_object, environmental_change)
- location: where in the image (use descriptive location or bounding box)
- severity: low, medium, high, critical
- description: detailed description of the anomaly
- confidence: your confidence that this is an actual anomaly

Look for:
- Unusual objects or placements
- Obstructions or blockages on roads/paths
- Structural damage or deterioration
- Safety hazards
- Unexpected patterns or behaviors
- Environmental anomalies (pollution, debris, flooding)
- Security concerns (unauthorized access, abandoned objects)"""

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
        
        prompt += sensitivity_modifiers.get(sensitivity, sensitivity_modifiers['high'])
        
        if include_text:
            prompt += """

**TEXT DETECTION ENABLED**
- Read ALL visible text (signs, labels, billboards, banners, etc.)
- Include text in original language
- Provide translation if not English
- Note the type of text (signage, graffiti, label, etc.)"""
        
        if detailed:
            prompt += """

**DETAILED MODE**
- Provide rich descriptions for detected objects
- Note colors, materials, conditions, sizes
- Describe spatial relationships between objects
- Include architectural styles for buildings
- Note any distinctive features or patterns"""
        
        prompt += """

### OUTPUT REQUIREMENTS:
1. Be SPECIFIC - name exact objects, buildings, landmarks when recognizable
2. COUNT accurately - don't estimate, count what you actually see
3. BOUNDING BOXES must be provided for major objects (up to 30)
4. objects_count should equal total number of distinct objects detected
5. confidence should reflect your overall analysis confidence
6. scene_explanation must be a detailed, readable paragraph
7. detected_objects must include counts for ALL categories you detect

Return your analysis as structured JSON. Be thorough and accurate!"""
        
        return prompt
    
    def _build_detection_schema(self) -> dict:
        """Build the JSON schema for structured output with comprehensive object detection"""
        
        # Schema for detected objects with count and confidence
        detected_object_schema = {
            "type": "object",
            "properties": {
                "count": {"type": "integer", "description": "Number of objects detected"},
                "confidence": {"type": "number", "description": "Detection confidence (0-1)"},
                "types": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Specific sub-types identified"
                }
            }
        }
        
        return {
            "type": "object",
            "properties": {
                # New generalized fields
                "scene_overview": {
                    "type": "string",
                    "description": "2-3 sentence comprehensive overview of the image"
                },
                "time_of_day": {
                    "type": "string",
                    "enum": ["dawn", "morning", "midday", "afternoon", "golden_hour", 
                             "evening", "dusk", "night", "unknown"],
                    "description": "Time of day based on lighting analysis"
                },
                "lighting_conditions": {
                    "type": "string",
                    "enum": ["natural_daylight", "natural_overcast", "natural_sunrise", 
                             "natural_sunset", "natural_golden_hour", "natural_blue_hour",
                             "artificial_indoor", "artificial_outdoor", "mixed_lighting",
                             "low_light", "night_time", "unknown"],
                    "description": "Lighting conditions in the scene"
                },
                "scene_explanation": {
                    "type": "string",
                    "description": "Detailed paragraph explaining the scene, setting, atmosphere, and context"
                },
                # Existing fields for compatibility
                "scene_brief": {
                    "type": "string",
                    "description": "2-3 sentence overview of what this image shows"
                },
                "scene_classification": {
                    "type": "string",
                    "enum": ["urban_city", "suburban", "rural_countryside", "forest_woodland", 
                             "coastal_beach", "coastal_harbor", "wetland_mangrove", "water_body",
                             "ocean_sea", "mountain_highland", "desert_arid", "agricultural",
                             "industrial", "infrastructure", "religious_cultural", "island",
                             "indoor", "mixed_other"],
                    "description": "Primary classification of the scene type"
                },
                "scene_summary": {
                    "type": "string",
                    "description": "Detailed summary of everything visible in the image"
                },
                # Comprehensive detected objects with structured counts
                "detected_objects": {
                    "type": "object",
                    "description": "All detected objects with counts and confidence",
                    "properties": {
                        # Natural Landscape
                        "sky": detected_object_schema,
                        "clouds": detected_object_schema,
                        "mountains": detected_object_schema,
                        "hills": detected_object_schema,
                        "valleys": detected_object_schema,
                        "rocks": detected_object_schema,
                        # Water Bodies
                        "ocean": detected_object_schema,
                        "rivers": detected_object_schema,
                        "lakes": detected_object_schema,
                        "ponds": detected_object_schema,
                        "streams": detected_object_schema,
                        "waterfalls": detected_object_schema,
                        "coastal_lines": detected_object_schema,
                        "beaches": detected_object_schema,
                        # Vegetation
                        "trees": detected_object_schema,
                        "forests": detected_object_schema,
                        "grass_areas": detected_object_schema,
                        "shrubs": detected_object_schema,
                        "agriculture_fields": detected_object_schema,
                        "gardens": detected_object_schema,
                        "crops": detected_object_schema,
                        # Wildlife
                        "animals": detected_object_schema,
                        "birds": detected_object_schema,
                        "fish": detected_object_schema,
                        "marine_life": detected_object_schema,
                        # Buildings & Structures
                        "buildings": detected_object_schema,
                        "houses": detected_object_schema,
                        "skyscrapers": detected_object_schema,
                        "temples": detected_object_schema,
                        "churches": detected_object_schema,
                        "mosques": detected_object_schema,
                        "monuments": detected_object_schema,
                        "towers": detected_object_schema,
                        "bridges": detected_object_schema,
                        "dams": detected_object_schema,
                        "construction_sites": detected_object_schema,
                        # Infrastructure
                        "roads": detected_object_schema,
                        "highways": detected_object_schema,
                        "traffic_lights": detected_object_schema,
                        "street_lights": detected_object_schema,
                        "power_lines": detected_object_schema,
                        "railway_tracks": detected_object_schema,
                        "parking_lots": detected_object_schema,
                        "sidewalks": detected_object_schema,
                        "fences": detected_object_schema,
                        # Transportation
                        "cars": detected_object_schema,
                        "trucks": detected_object_schema,
                        "buses": detected_object_schema,
                        "motorcycles": detected_object_schema,
                        "bicycles": detected_object_schema,
                        "boats": detected_object_schema,
                        "ships": detected_object_schema,
                        "airplanes": detected_object_schema,
                        "trains": detected_object_schema,
                        "helicopters": detected_object_schema,
                        # Geographic Features
                        "islands": detected_object_schema,
                        "peninsulas": detected_object_schema,
                        "cliffs": detected_object_schema,
                        # People
                        "people": detected_object_schema,
                        "crowds": detected_object_schema
                    }
                },
                # Anomaly detection results
                "anomalies_detected": {
                    "type": "array",
                    "description": "List of detected anomalies",
                    "items": {
                        "type": "object",
                        "properties": {
                            "type": {
                                "type": "string",
                                "enum": ["obstruction", "damage", "intrusion", "hazard", 
                                         "unusual_activity", "unexpected_object", "environmental_change"],
                                "description": "Type of anomaly"
                            },
                            "location": {
                                "type": "string",
                                "description": "Location in the image"
                            },
                            "severity": {
                                "type": "string",
                                "enum": ["low", "medium", "high", "critical"],
                                "description": "Severity level"
                            },
                            "description": {
                                "type": "string",
                                "description": "Detailed description of the anomaly"
                            },
                            "confidence": {
                                "type": "number",
                                "description": "Confidence that this is an anomaly (0-1)"
                            }
                        }
                    }
                },
                # Legacy high confidence counts for backward compatibility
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
                        "planes": {"type": "integer"},
                        "traffic_lights": {"type": "integer"},
                        "temples": {"type": "integer"},
                        "agriculture_fields": {"type": "integer"},
                        "islands": {"type": "integer"},
                        "coastal_lines": {"type": "integer"},
                        "forests": {"type": "integer"},
                        "mountains": {"type": "integer"}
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
                        "infrastructure": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "condition": {"type": "string"},
                                    "details": {"type": "string"}
                                }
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
                        "time_of_day": {"type": "string", "enum": ["dawn", "morning", "midday", "afternoon", 
                                                                    "golden_hour", "evening", "dusk", "night", "unknown"]},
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
                    "description": "5-8 notable features or landmarks visible"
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
                    "description": "Bounding boxes for prominent objects (up to 30)",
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
            "required": ["scene_overview", "scene_brief", "scene_classification", "scene_summary",
                        "scene_explanation", "time_of_day", "lighting_conditions", "detected_objects",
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
