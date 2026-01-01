"""
Growth Analysis Service - Specialized service for plantation growth tracking
"""
import json
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime, date

from app.services.mangrove_ai_service import MangroveAIService


@dataclass
class GrowthAnalysisResult:
    """Result of growth analysis for plantation monitoring"""
    # Tree Counts
    surviving_trees: int
    survival_rate: float
    mortality_estimate: int
    
    # Growth Measurements
    average_height_cm: float
    min_height_cm: float
    max_height_cm: float
    average_canopy_diameter_cm: float
    average_stem_diameter_mm: float
    
    # Growth Rates
    height_growth_since_last_cm: Optional[float]
    growth_rate_cm_per_day: Optional[float]
    
    # Health Assessment
    health_score: float
    health_status: str  # excellent, good, fair, poor
    leaf_color_quality: str
    
    # Environmental
    weather_condition: str
    water_level: str
    soil_condition: str
    pest_presence: bool
    disease_presence: bool
    
    # Issues and Recommendations
    issues_detected: List[str]
    observations: str
    recommendations: List[str]
    
    # Quality
    measurement_confidence: float
    image_quality: str


class GrowthAnalysisService(MangroveAIService):
    """Specialized AI service for plantation growth analysis"""
    
    def __init__(self, api_key: str = None, model: str = None):
        super().__init__(api_key, model)
        
        # Growth analysis schema
        self.growth_schema = {
            "type": "object",
            "properties": {
                "tree_survival": {
                    "type": "object",
                    "properties": {
                        "surviving_trees": {
                            "type": "integer",
                            "description": "Number of surviving planted saplings visible"
                        },
                        "mortality_estimate": {
                            "type": "integer",
                            "description": "Estimated number of dead or missing saplings"
                        },
                        "survival_indicators": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Visual indicators of survival (green leaves, new growth, etc.)"
                        }
                    },
                    "required": ["surviving_trees", "mortality_estimate"]
                },
                "growth_measurements": {
                    "type": "object",
                    "properties": {
                        "average_height_cm": {
                            "type": "number",
                            "description": "Average height of saplings in centimeters"
                        },
                        "min_height_cm": {"type": "number"},
                        "max_height_cm": {"type": "number"},
                        "average_canopy_diameter_cm": {
                            "type": "number",
                            "description": "Average canopy/crown diameter in cm"
                        },
                        "average_stem_diameter_mm": {
                            "type": "number",
                            "description": "Average stem/trunk diameter at base in mm"
                        },
                        "growth_uniformity": {
                            "type": "string",
                            "enum": ["uniform", "moderate", "uneven"],
                            "description": "How uniform the growth is across saplings"
                        }
                    },
                    "required": ["average_height_cm"]
                },
                "health_assessment": {
                    "type": "object",
                    "properties": {
                        "health_score": {
                            "type": "number",
                            "description": "Overall health score 0-100"
                        },
                        "health_status": {
                            "type": "string",
                            "enum": ["excellent", "good", "fair", "poor"],
                            "description": "Overall health status"
                        },
                        "leaf_color_quality": {
                            "type": "string",
                            "enum": ["vibrant", "normal", "pale", "discolored", "mixed"],
                            "description": "Quality of leaf coloration"
                        },
                        "new_growth_present": {
                            "type": "boolean",
                            "description": "Are new leaves/shoots visible?"
                        },
                        "stress_indicators": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Visible signs of stress"
                        }
                    },
                    "required": ["health_score", "health_status", "leaf_color_quality"]
                },
                "environmental_conditions": {
                    "type": "object",
                    "properties": {
                        "weather_condition": {
                            "type": "string",
                            "description": "Weather during imaging (sunny, cloudy, rainy, etc.)"
                        },
                        "water_level": {
                            "type": "string",
                            "enum": ["flooded", "waterlogged", "moist", "normal", "dry"],
                            "description": "Water/moisture level in plantation area"
                        },
                        "soil_condition": {
                            "type": "string",
                            "description": "Visible soil condition"
                        },
                        "pest_presence": {
                            "type": "boolean",
                            "description": "Are pests visible?"
                        },
                        "disease_presence": {
                            "type": "boolean",
                            "description": "Are disease signs visible?"
                        }
                    }
                },
                "issues_detected": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of issues/problems observed"
                },
                "observations": {
                    "type": "string",
                    "description": "General observations about plantation progress"
                },
                "recommendations": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Recommended actions for next steps"
                },
                "measurement_confidence": {
                    "type": "number",
                    "description": "Confidence in measurements 0-1"
                },
                "image_quality": {
                    "type": "string",
                    "enum": ["excellent", "good", "fair", "poor"],
                    "description": "Quality of image for analysis"
                }
            },
            "required": ["tree_survival", "growth_measurements", "health_assessment", "observations", "recommendations"]
        }
    
    def analyze_plantation_growth(
        self,
        image_data: bytes,
        plantation_info: Dict,
        previous_record: Optional[Dict] = None
    ) -> GrowthAnalysisResult:
        """
        Analyze plantation growth from image.
        
        Args:
            image_data: Image bytes
            plantation_info: Dict with plantation details (date, species, initial count, etc.)
            previous_record: Previous growth record for comparison (optional)
        
        Returns:
            GrowthAnalysisResult with comprehensive analysis
        """
        prompt = self._build_growth_analysis_prompt(plantation_info, previous_record)
        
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
                    response_schema=self.growth_schema,
                    temperature=0.2  # Very low for consistent measurements
                )
            )
            
            result = json.loads(response.text)
            
            # Extract data
            survival = result.get('tree_survival', {})
            measurements = result.get('growth_measurements', {})
            health = result.get('health_assessment', {})
            environment = result.get('environmental_conditions', {})
            
            # Calculate survival rate
            total_planted = plantation_info.get('total_saplings_planted', 0)
            surviving = survival.get('surviving_trees', 0)
            survival_rate = (surviving / total_planted * 100) if total_planted > 0 else 0
            
            # Calculate growth since previous
            height_growth = None
            growth_rate_per_day = None
            
            if previous_record:
                prev_height = previous_record.get('average_height_cm', 0)
                curr_height = measurements.get('average_height_cm', 0)
                height_growth = curr_height - prev_height
                
                # Calculate days difference
                days_diff = plantation_info.get('days_since_last_monitoring', 0)
                if days_diff > 0:
                    growth_rate_per_day = height_growth / days_diff
            
            return GrowthAnalysisResult(
                surviving_trees=surviving,
                survival_rate=survival_rate,
                mortality_estimate=survival.get('mortality_estimate', 0),
                average_height_cm=measurements.get('average_height_cm', 0),
                min_height_cm=measurements.get('min_height_cm', 0),
                max_height_cm=measurements.get('max_height_cm', 0),
                average_canopy_diameter_cm=measurements.get('average_canopy_diameter_cm', 0),
                average_stem_diameter_mm=measurements.get('average_stem_diameter_mm', 0),
                height_growth_since_last_cm=height_growth,
                growth_rate_cm_per_day=growth_rate_per_day,
                health_score=health.get('health_score', 0),
                health_status=health.get('health_status', 'unknown'),
                leaf_color_quality=health.get('leaf_color_quality', 'unknown'),
                weather_condition=environment.get('weather_condition', ''),
                water_level=environment.get('water_level', 'unknown'),
                soil_condition=environment.get('soil_condition', ''),
                pest_presence=environment.get('pest_presence', False),
                disease_presence=environment.get('disease_presence', False),
                issues_detected=result.get('issues_detected', []),
                observations=result.get('observations', ''),
                recommendations=result.get('recommendations', []),
                measurement_confidence=result.get('measurement_confidence', 0),
                image_quality=result.get('image_quality', 'unknown')
            )
            
        except Exception as e:
            raise Exception(f"Growth analysis error: {e}")
    
    def _build_growth_analysis_prompt(
        self,
        plantation_info: Dict,
        previous_record: Optional[Dict]
    ) -> str:
        """Build growth analysis prompt"""
        
        plantation_date = plantation_info.get('plantation_date', 'Unknown')
        days_since = plantation_info.get('days_since_plantation', 0)
        species = ', '.join(plantation_info.get('species_planted', ['Mangrove']))
        total_planted = plantation_info.get('total_saplings_planted', 0)
        initial_height = plantation_info.get('initial_average_height_cm', 0)
        
        prompt = f"""Analyze this mangrove plantation growth monitoring image.

**PLANTATION INFORMATION:**
- Planted on: {plantation_date}
- Days since plantation: {days_since}
- Species: {species}
- Total saplings planted: {total_planted}
- Initial sapling height: {initial_height} cm

**YOUR TASK:**
Analyze the current state of the plantation and provide detailed measurements.

1. **SURVIVAL ANALYSIS:**
   - Count surviving saplings (trees that appear alive with green leaves)
   - Estimate mortality (dead, missing, or severely damaged saplings)
   - Note: Look for small saplings, not mature trees
   - Visual indicators: green foliage, upright posture, new growth

2. **GROWTH MEASUREMENTS:**
   - Estimate average height of surviving saplings in centimeters
   - Identify shortest and tallest saplings
   - Estimate average canopy/crown diameter
   - Estimate average stem diameter at base (in millimeters)
   - Assess growth uniformity (uniform, moderate, or uneven)

3. **HEALTH ASSESSMENT:**
   - Overall health score (0-100):
     * 90-100: Excellent (vibrant, rapid growth, no issues)
     * 70-89: Good (healthy, steady growth, minor issues)
     * 50-69: Fair (moderate stress, slow growth, some issues)
     * 0-49: Poor (severe stress, stunted, major issues)
   - Leaf color quality (vibrant, normal, pale, discolored, mixed)
   - Check for new growth (new leaves, shoots)
   - Identify stress indicators

4. **ENVIRONMENTAL CONDITIONS:**
   - Weather conditions visible in image
   - Water/moisture level (flooded, waterlogged, moist, normal, dry)
   - Soil condition (visible erosion, compaction, etc.)
   - Pest presence (insects, caterpillars, etc.)
   - Disease signs (spots, wilting, discoloration)

5. **ISSUES & OBSERVATIONS:**
   - List any problems: pest damage, disease, waterlogging, drought, competition from weeds, mechanical damage
   - General observations about plantation progress
   - Note anything unusual or concerning

6. **RECOMMENDATIONS:**
   - Suggested interventions (watering, pest control, fertilization, weeding, replanting)
   - Maintenance actions needed
   - Next monitoring recommendations
"""
        
        if previous_record:
            prev_date = previous_record.get('monitoring_date', 'Unknown')
            prev_height = previous_record.get('average_height_cm', 0)
            prev_survival = previous_record.get('survival_rate', 0)
            
            prompt += f"""
**PREVIOUS MONITORING (for comparison):**
- Date: {prev_date}
- Average height: {prev_height} cm
- Survival rate: {prev_survival}%

**Compare current measurements with previous to assess:**
- Height growth since last monitoring
- Changes in survival rate
- Improvements or declines in health
"""
        
        prompt += """
**IMPORTANT:**
- Be precise with measurements (estimate carefully from visible cues)
- Focus on YOUNG SAPLINGS, not mature trees
- Distinguish between planted saplings and pre-existing vegetation
- Consider scale and perspective in image
- Note measurement confidence based on image quality
"""
        
        return prompt
    
    def generate_growth_report(
        self,
        project_info: Dict,
        all_growth_records: List[Dict]
    ) -> Dict:
        """
        Generate comprehensive growth report.
        
        Args:
            project_info: Project details
            all_growth_records: All growth records for the project
        
        Returns:
            Comprehensive growth report
        """
        if not all_growth_records:
            return {
                'status': 'no_data',
                'message': 'No growth records available'
            }
        
        # Sort by date
        records = sorted(all_growth_records, key=lambda x: x.get('monitoring_date', ''))
        
        first_record = records[0]
        latest_record = records[-1]
        
        # Calculate overall statistics
        total_growth = float(latest_record.get('average_height_cm', 0)) - float(project_info.get('initial_average_height_cm', 0))
        
        months_elapsed = project_info.get('months_since_plantation', 0)
        avg_growth_rate = (total_growth / months_elapsed) if months_elapsed > 0 else 0
        
        # Survival trend
        survival_trend = self._calculate_survival_trend(records)
        
        # Health trend
        health_trend = self._calculate_health_trend(records)
        
        # Growth consistency
        growth_consistency = self._assess_growth_consistency(records)
        
        return {
            'project_name': project_info.get('name'),
            'plantation_date': project_info.get('plantation_date'),
            'days_elapsed': project_info.get('days_since_plantation'),
            'months_elapsed': months_elapsed,
            'total_monitoring_rounds': len(records),
            'initial_status': {
                'saplings_planted': project_info.get('total_saplings_planted'),
                'initial_height_cm': project_info.get('initial_average_height_cm'),
                'initial_survival_rate': 100
            },
            'current_status': {
                'surviving_trees': latest_record.get('surviving_trees'),
                'current_survival_rate': float(latest_record.get('survival_rate', 0)),
                'current_height_cm': float(latest_record.get('average_height_cm', 0)),
                'current_health_score': float(latest_record.get('health_score', 0)),
                'current_health_status': latest_record.get('health_status')
            },
            'growth_metrics': {
                'total_height_growth_cm': round(total_growth, 2),
                'average_monthly_growth_cm': round(avg_growth_rate, 2),
                'latest_growth_rate_cm_per_day': float(latest_record.get('growth_rate_cm_per_day', 0)),
                'growth_consistency': growth_consistency
            },
            'survival_analysis': {
                'survival_trend': survival_trend,
                'mortality_count': project_info.get('total_saplings_planted', 0) - latest_record.get('surviving_trees', 0),
                'meets_target': float(latest_record.get('survival_rate', 0)) >= float(project_info.get('target_survival_rate', 75))
            },
            'health_analysis': {
                'health_trend': health_trend,
                'current_health_score': float(latest_record.get('health_score', 0)),
                'leaf_color_quality': latest_record.get('leaf_color_quality')
            },
            'project_progress': {
                'completion_percentage': float(project_info.get('completion_percentage', 0)),
                'on_track': project_info.get('status') == 'active' and float(latest_record.get('survival_rate', 0)) >= 50,
                'expected_completion_months': project_info.get('target_completion_months'),
                'months_remaining': max(0, project_info.get('target_completion_months', 24) - months_elapsed)
            },
            'monitoring_schedule': {
                'frequency': project_info.get('monitoring_frequency'),
                'next_monitoring_date': project_info.get('next_monitoring_date'),
                'last_monitoring_date': latest_record.get('monitoring_date')
            }
        }
    
    def _calculate_survival_trend(self, records: List[Dict]) -> str:
        """Calculate survival trend"""
        if len(records) < 2:
            return 'stable'
        
        rates = [float(r.get('survival_rate', 0)) for r in records]
        
        # Check trend
        if rates[-1] > rates[0] + 5:
            return 'improving'
        elif rates[-1] < rates[0] - 5:
            return 'declining'
        else:
            return 'stable'
    
    def _calculate_health_trend(self, records: List[Dict]) -> str:
        """Calculate health trend"""
        if len(records) < 2:
            return 'stable'
        
        scores = [float(r.get('health_score', 0)) for r in records]
        
        if scores[-1] > scores[0] + 10:
            return 'improving'
        elif scores[-1] < scores[0] - 10:
            return 'declining'
        else:
            return 'stable'
    
    def _assess_growth_consistency(self, records: List[Dict]) -> str:
        """Assess growth consistency"""
        if len(records) < 3:
            return 'insufficient_data'
        
        # Calculate growth rates between consecutive records
        growth_rates = []
        for i in range(1, len(records)):
            prev_height = float(records[i-1].get('average_height_cm', 0))
            curr_height = float(records[i].get('average_height_cm', 0))
            growth = curr_height - prev_height
            
            if growth > 0:
                growth_rates.append(growth)
        
        if not growth_rates:
            return 'no_growth'
        
        # Calculate coefficient of variation
        import statistics
        if len(growth_rates) >= 2:
            mean_growth = statistics.mean(growth_rates)
            std_dev = statistics.stdev(growth_rates)
            cv = (std_dev / mean_growth) * 100 if mean_growth > 0 else 0
            
            if cv < 20:
                return 'very_consistent'
            elif cv < 40:
                return 'consistent'
            elif cv < 60:
                return 'moderate'
            else:
                return 'inconsistent'
        
        return 'consistent'

