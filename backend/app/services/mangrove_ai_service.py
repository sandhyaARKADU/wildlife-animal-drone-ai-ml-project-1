"""
Mangrove AI Service - Specialized AI service for mangrove tree health and disease detection
"""
import base64
import io
import json
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime

from PIL import Image
from flask import current_app

from app.services.ai_service import AIService, AnalysisOptions


@dataclass
class MangroveDetectionResult:
    """Mangrove detection result from AI analysis"""
    tree_count: int
    canopy_density: float
    confidence: float
    
    # Health Assessment
    health_status: str  # healthy, stressed, declining, dead
    health_score: float  # 0-100
    
    # Disease Detection
    diseases_detected: List[Dict]
    disease_severity: str  # none, mild, moderate, severe
    
    # Environmental Assessment
    leaf_color_distribution: Dict[str, float]  # {green: %, yellow: %, brown: %}
    defoliation_percentage: float
    water_level: Optional[str]  # flooded, normal, dry
    human_impact: List[str]
    storm_damage: Dict
    
    # Detection boxes
    bounding_boxes: List[Dict]
    description: str
    timestamp: datetime


@dataclass
class HistoricalComparisonResult:
    """Result of historical comparison between two detections"""
    tree_count_change: int
    tree_count_change_percent: float
    health_score_change: float
    health_trend: str  # improving, stable, declining
    canopy_density_change: float
    defoliation_change: float
    new_diseases: List[str]
    resolved_diseases: List[str]
    persistent_diseases: List[str]
    change_summary: str
    alert_level: str  # none, info, warning, critical
    recommendations: List[str]


class MangroveAIService(AIService):
    """Specialized AI service for mangrove forest analysis"""
    
    def __init__(self, api_key: str = None, model: str = None):
        super().__init__(api_key, model)
        
        # Mangrove-specific detection schema
        self.mangrove_schema = {
            "type": "object",
            "properties": {
                "tree_count": {
                    "type": "integer",
                    "description": "Total number of visible mangrove trees in the image"
                },
                "canopy_density": {
                    "type": "number",
                    "description": "Percentage of area covered by mangrove canopy (0-100)"
                },
                "confidence": {
                    "type": "number",
                    "description": "Overall confidence score for the analysis (0-1)"
                },
                "health_assessment": {
                    "type": "object",
                    "properties": {
                        "status": {
                            "type": "string",
                            "enum": ["healthy", "stressed", "declining", "dead"],
                            "description": "Overall health status of the mangrove forest"
                        },
                        "health_score": {
                            "type": "number",
                            "description": "Health score from 0-100 (100 = perfect health)"
                        },
                        "leaf_color_green_percent": {"type": "number"},
                        "leaf_color_yellow_percent": {"type": "number"},
                        "leaf_color_brown_percent": {"type": "number"},
                        "defoliation_percentage": {"type": "number"}
                    },
                    "required": ["status", "health_score"]
                },
                "diseases": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "type": {
                                "type": "string",
                                "enum": ["fungal", "bacterial", "pest", "environmental", "unknown"]
                            },
                            "severity": {
                                "type": "string",
                                "enum": ["mild", "moderate", "severe"]
                            },
                            "confidence": {"type": "number"},
                            "symptoms": {"type": "array", "items": {"type": "string"}},
                            "affected_area_percent": {"type": "number"}
                        },
                        "required": ["name", "type", "severity", "confidence"]
                    }
                },
                "environmental_observations": {
                    "type": "object",
                    "properties": {
                        "water_level": {
                            "type": "string",
                            "enum": ["flooded", "normal", "dry", "unknown"]
                        },
                        "human_impact": {
                            "type": "array",
                            "items": {"type": "string"}
                        },
                        "storm_damage": {
                            "type": "object",
                            "properties": {
                                "present": {"type": "boolean"},
                                "severity": {"type": "string"},
                                "description": {"type": "string"}
                            }
                        }
                    }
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
                            "box_type": {
                                "type": "string",
                                "enum": ["tree", "disease_area", "dead_zone", "healthy_patch"]
                            }
                        },
                        "required": ["ymin", "xmin", "ymax", "xmax", "label", "confidence"]
                    }
                },
                "description": {
                    "type": "string",
                    "description": "Overall description of the mangrove forest condition"
                }
            },
            "required": ["tree_count", "canopy_density", "confidence", "health_assessment", "diseases", "bounding_boxes", "description"]
        }
    
    def analyze_mangrove_image(
        self,
        image_data: bytes,
        options: AnalysisOptions = None
    ) -> MangroveDetectionResult:
        """
        Analyze mangrove forest health and detect diseases in an image.
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
        
        Returns:
            MangroveDetectionResult with comprehensive analysis
        """
        options = options or AnalysisOptions()
        
        # Build mangrove-specific prompt
        prompt = self._build_mangrove_prompt(options.sensitivity)
        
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
                    response_schema=self.mangrove_schema,
                    temperature=0.3  # Lower for more consistent results
                )
            )
            
            # Parse response
            result_json = json.loads(response.text)
            
            # Extract and structure results
            health = result_json.get('health_assessment', {})
            diseases = result_json.get('diseases', [])
            env_obs = result_json.get('environmental_observations', {})
            
            # Calculate disease severity
            disease_severity = self._calculate_disease_severity(diseases)
            
            # Build leaf color distribution
            leaf_colors = {
                'green': health.get('leaf_color_green_percent', 0),
                'yellow': health.get('leaf_color_yellow_percent', 0),
                'brown': health.get('leaf_color_brown_percent', 0)
            }
            
            return MangroveDetectionResult(
                tree_count=result_json.get('tree_count', 0),
                canopy_density=result_json.get('canopy_density', 0),
                confidence=result_json.get('confidence', 0),
                health_status=health.get('status', 'unknown'),
                health_score=health.get('health_score', 0),
                diseases_detected=diseases,
                disease_severity=disease_severity,
                leaf_color_distribution=leaf_colors,
                defoliation_percentage=health.get('defoliation_percentage', 0),
                water_level=env_obs.get('water_level'),
                human_impact=env_obs.get('human_impact', []),
                storm_damage=env_obs.get('storm_damage', {}),
                bounding_boxes=result_json.get('bounding_boxes', []),
                description=result_json.get('description', ''),
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            raise Exception(f"Mangrove AI analysis error: {e}")
    
    def compare_with_historical(
        self,
        current_image: bytes,
        historical_image: bytes,
        area_name: str = None
    ) -> HistoricalComparisonResult:
        """
        Compare current state with historical data.
        
        Args:
            current_image: Current image bytes
            historical_image: Historical/baseline image bytes
            area_name: Optional area name for context
        
        Returns:
            HistoricalComparisonResult with detailed comparison
        """
        prompt = self._build_comparison_prompt(area_name)
        
        try:
            # Call Gemini API with both images
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=[
                    self.types.Content(
                        role="user",
                        parts=[
                            self.types.Part.from_text(prompt),
                            self.types.Part.from_text("Historical/Baseline Image:"),
                            self.types.Part.from_bytes(
                                data=historical_image,
                                mime_type="image/jpeg"
                            ),
                            self.types.Part.from_text("Current Image:"),
                            self.types.Part.from_bytes(
                                data=current_image,
                                mime_type="image/jpeg"
                            )
                        ]
                    )
                ],
                config=self.types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=self._get_comparison_schema(),
                    temperature=0.3
                )
            )
            
            result = json.loads(response.text)
            
            return HistoricalComparisonResult(
                tree_count_change=result.get('tree_count_change', 0),
                tree_count_change_percent=result.get('tree_count_change_percent', 0),
                health_score_change=result.get('health_score_change', 0),
                health_trend=result.get('health_trend', 'stable'),
                canopy_density_change=result.get('canopy_density_change', 0),
                defoliation_change=result.get('defoliation_change', 0),
                new_diseases=result.get('new_diseases', []),
                resolved_diseases=result.get('resolved_diseases', []),
                persistent_diseases=result.get('persistent_diseases', []),
                change_summary=result.get('change_summary', ''),
                alert_level=result.get('alert_level', 'none'),
                recommendations=result.get('recommendations', [])
            )
            
        except Exception as e:
            raise Exception(f"Historical comparison error: {e}")
    
    def _build_mangrove_prompt(self, sensitivity: str) -> str:
        """Build mangrove analysis prompt"""
        prompt = """Analyze this aerial/drone image of a mangrove forest and provide detailed assessment:

1. **Tree Count & Canopy**: 
   - Count visible mangrove trees
   - Estimate canopy density percentage (0-100%)

2. **Health Assessment**:
   - Overall health status: healthy, stressed, declining, or dead
   - Health score: 0-100 (100 = perfect health)
   - Leaf color distribution: % green, % yellow, % brown leaves
   - Defoliation: % of trees showing significant leaf loss

3. **Disease Detection**:
   - Identify any visible diseases or stress indicators
   - Common mangrove diseases to look for:
     * Leaf spot disease (dark spots on leaves)
     * Root rot (discolored, damaged roots if visible)
     * Insect damage (holes, defoliation patterns)
     * Nutrient deficiency (yellowing, stunted growth)
     * Salt stress (brown tips, leaf burn)
   - For each disease:
     * Name and type (fungal, bacterial, pest, environmental)
     * Severity (mild, moderate, severe)
     * Visible symptoms
     * Estimated affected area percentage

4. **Environmental Observations**:
   - Water levels: flooded, normal, or dry
   - Human impact: logging, development, pollution, trash
   - Storm damage: broken branches, uprooted trees, debris
   - Other stress factors

5. **Bounding Boxes**:
   - Healthy tree locations (label: "healthy_tree")
   - Diseased areas (label: disease name, type: "disease_area")
   - Dead tree zones (label: "dead_tree", type: "dead_zone")
   - Provide normalized coordinates (0-1)

6. **Overall Description**:
   - Comprehensive assessment of forest condition
   - Key concerns or positive observations

Be specific and detailed. Look carefully for signs of disease and environmental stress."""
        
        sensitivity_modifiers = {
            'low': "\n\n**Analysis Mode**: Conservative - Only report high-confidence findings (>70%).",
            'medium': "\n\n**Analysis Mode**: Balanced - Report medium to high confidence findings.",
            'high': "\n\n**Analysis Mode**: Comprehensive - Report all potential issues, even with lower confidence."
        }
        
        return prompt + sensitivity_modifiers.get(sensitivity, '')
    
    def _build_comparison_prompt(self, area_name: str = None) -> str:
        """Build historical comparison prompt"""
        area_context = f" for monitoring area '{area_name}'" if area_name else ""
        
        return f"""Compare these two mangrove forest images{area_context} taken at different times.

Analyze the CHANGES between the historical (first) and current (second) images:

1. **Tree Count Changes**:
   - Net change in visible trees (positive = growth, negative = loss)
   - Percentage change

2. **Health Changes**:
   - Change in health score (+/- points)
   - Overall trend: improving, stable, or declining
   - Specific improvements or declines observed

3. **Canopy & Defoliation**:
   - Change in canopy density
   - Change in defoliation levels

4. **Disease Progression**:
   - New diseases detected (not present in historical image)
   - Resolved diseases (present before, not now)
   - Persistent diseases (still present)
   - Overall disease severity change

5. **Change Summary**:
   - Comprehensive summary of all changes
   - Key positive developments
   - Key concerns

6. **Alert Assessment**:
   - Alert level: none, info, warning, critical
   - Criteria:
     * Critical: >30% tree loss or >20 point health decline
     * Warning: 15-30% tree loss or 10-20 point health decline or new severe diseases
     * Info: Improvements or minor changes
     * None: No significant changes

7. **Recommendations**:
   - Suggested actions based on observed changes
   - Priority interventions if needed

Focus on CHANGES, not static descriptions. Be specific about what has improved or worsened."""
    
    def _get_comparison_schema(self) -> dict:
        """Get schema for historical comparison"""
        return {
            "type": "object",
            "properties": {
                "tree_count_change": {"type": "integer"},
                "tree_count_change_percent": {"type": "number"},
                "health_score_change": {"type": "number"},
                "health_trend": {
                    "type": "string",
                    "enum": ["improving", "stable", "declining"]
                },
                "canopy_density_change": {"type": "number"},
                "defoliation_change": {"type": "number"},
                "new_diseases": {"type": "array", "items": {"type": "string"}},
                "resolved_diseases": {"type": "array", "items": {"type": "string"}},
                "persistent_diseases": {"type": "array", "items": {"type": "string"}},
                "change_summary": {"type": "string"},
                "alert_level": {
                    "type": "string",
                    "enum": ["none", "info", "warning", "critical"]
                },
                "recommendations": {"type": "array", "items": {"type": "string"}}
            },
            "required": ["tree_count_change", "health_trend", "change_summary", "alert_level", "recommendations"]
        }
    
    def _calculate_disease_severity(self, diseases: List[Dict]) -> str:
        """Calculate overall disease severity"""
        if not diseases:
            return 'none'
        
        severity_scores = {
            'mild': 1,
            'moderate': 2,
            'severe': 3
        }
        
        max_severity = 0
        for disease in diseases:
            score = severity_scores.get(disease.get('severity', 'mild'), 1)
            max_severity = max(max_severity, score)
        
        if max_severity == 0:
            return 'none'
        elif max_severity == 1:
            return 'mild'
        elif max_severity == 2:
            return 'moderate'
        else:
            return 'severe'
    
    def calculate_health_score_from_metrics(
        self,
        leaf_color_distribution: Dict[str, float],
        defoliation_percentage: float,
        disease_count: int,
        canopy_density: float
    ) -> Tuple[float, str]:
        """
        Calculate health score based on various metrics.
        
        Returns:
            Tuple of (health_score, health_status)
        """
        score = 100.0
        
        # Leaf color (40% weight)
        green_percent = leaf_color_distribution.get('green', 0)
        yellow_percent = leaf_color_distribution.get('yellow', 0)
        brown_percent = leaf_color_distribution.get('brown', 0)
        
        color_score = (green_percent * 1.0) + (yellow_percent * 0.5) + (brown_percent * 0.0)
        score -= (100 - color_score) * 0.4
        
        # Defoliation (30% weight)
        score -= defoliation_percentage * 0.3
        
        # Disease presence (20% weight)
        disease_impact = min(disease_count * 5, 20)  # Each disease -5 points, max -20
        score -= disease_impact
        
        # Canopy density (10% weight)
        if canopy_density < 50:
            score -= (50 - canopy_density) * 0.2
        
        # Ensure score is within bounds
        score = max(0, min(100, score))
        
        # Categorize health status
        if score >= 80:
            status = 'healthy'
        elif score >= 60:
            status = 'stressed'
        elif score >= 30:
            status = 'declining'
        else:
            status = 'dead'
        
        return score, status

