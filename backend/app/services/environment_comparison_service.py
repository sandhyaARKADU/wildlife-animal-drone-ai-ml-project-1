"""
Environment Comparison Service
Universal service for comparing two images to detect changes in environment
"""
import json
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum

from app.services.ai_service import AIService, DetectionResult, AnalysisOptions


class ChangeType(str, Enum):
    """Types of changes that can be detected"""
    ADDED = "added"
    REMOVED = "removed"
    MODIFIED = "modified"
    UNCHANGED = "unchanged"


class ChangeSeverity(str, Enum):
    """Severity of detected changes"""
    MINOR = "minor"
    MODERATE = "moderate"
    MAJOR = "major"
    CRITICAL = "critical"


@dataclass
class ChangeItem:
    """Represents a single change between two images"""
    type: ChangeType
    category: str  # e.g., "object", "environment", "vegetation"
    description: str
    before_value: Optional[any] = None
    after_value: Optional[any] = None
    severity: ChangeSeverity = ChangeSeverity.MODERATE
    confidence: float = 0.0
    location: Optional[Dict] = None  # Bounding box or area info


@dataclass
class ComparisonResult:
    """Result of comparing two environment analyses"""
    image1_analysis: DetectionResult
    image2_analysis: DetectionResult
    changes: List[ChangeItem] = field(default_factory=list)
    summary: str = ""
    overall_change_score: float = 0.0  # 0-1, where 1 is maximum change
    change_categories: Dict[str, int] = field(default_factory=dict)  # Count by category
    timestamp: datetime = field(default_factory=datetime.utcnow)
    
    def to_dict(self) -> dict:
        """Convert to dictionary for API response"""
        return {
            "image1": {
                "scene_summary": self.image1_analysis.scene_summary,
                "primary_objects": self.image1_analysis.primary_objects,
                "environment": self.image1_analysis.environment,
                "confidence": self.image1_analysis.confidence,
                "timestamp": self.image1_analysis.timestamp.isoformat() if self.image1_analysis.timestamp else None,
            },
            "image2": {
                "scene_summary": self.image2_analysis.scene_summary,
                "primary_objects": self.image2_analysis.primary_objects,
                "environment": self.image2_analysis.environment,
                "confidence": self.image2_analysis.confidence,
                "timestamp": self.image2_analysis.timestamp.isoformat() if self.image2_analysis.timestamp else None,
            },
            "changes": [
                {
                    "type": change.type.value,
                    "category": change.category,
                    "description": change.description,
                    "before_value": change.before_value,
                    "after_value": change.after_value,
                    "severity": change.severity.value,
                    "confidence": change.confidence,
                    "location": change.location,
                }
                for change in self.changes
            ],
            "summary": self.summary,
            "overall_change_score": self.overall_change_score,
            "change_categories": self.change_categories,
            "timestamp": self.timestamp.isoformat(),
        }


class EnvironmentComparisonService:
    """Service for comparing environment analyses between two images"""
    
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai_service = ai_service or AIService()
        self._init_gemini()
    
    def _init_gemini(self):
        """Initialize Gemini client for direct comparison"""
        import os
        from google import genai
        from google.genai import types
        
        self.api_key = os.getenv('GEMINI_API_KEY')
        self.model_name = os.getenv('GEMINI_MODEL', 'gemini-2.0-flash')
        self.client = genai.Client(api_key=self.api_key)
        self.types = types
    
    def compare_images(
        self,
        image1_data: bytes,
        image2_data: bytes,
        label1: str = "Before",
        label2: str = "After",
        options: Optional[AnalysisOptions] = None
    ) -> ComparisonResult:
        """
        Compare two images and detect changes using AI.
        
        Args:
            image1_data: First image bytes (baseline/reference)
            image2_data: Second image bytes (current/comparison)
            label1: Label for first image
            label2: Label for second image
            options: Analysis options
        
        Returns:
            ComparisonResult with detected changes
        """
        options = options or AnalysisOptions()
        
        # Use direct AI comparison for better results
        try:
            comparison_result = self._direct_ai_comparison(
                image1_data, image2_data, label1, label2
            )
            return comparison_result
        except Exception as e:
            print(f"Direct comparison failed: {e}, falling back to individual analysis")
            # Fallback to individual analysis
            analysis1 = self.ai_service.analyze_image(image1_data, options)
            analysis2 = self.ai_service.analyze_image(image2_data, options)
            return self._compare_analyses(analysis1, analysis2, label1, label2)
    
    def _detect_mime_type(self, image_data: bytes) -> str:
        """Detect image MIME type from magic bytes"""
        if image_data[:4] == b'\x89PNG':
            return "image/png"
        elif image_data[:2] == b'\xff\xd8':
            return "image/jpeg"
        elif image_data[:4] == b'RIFF' and image_data[8:12] == b'WEBP':
            return "image/webp"
        return "image/jpeg"
    
    def _direct_ai_comparison(
        self,
        image1_data: bytes,
        image2_data: bytes,
        label1: str,
        label2: str
    ) -> ComparisonResult:
        """Use AI to directly compare two images"""
        import json
        import re
        
        prompt = f"""You are an expert image analyst. Compare these two images and identify ALL differences.

IMAGE 1 ({label1}): The first image
IMAGE 2 ({label2}): The second image

Analyze BOTH images carefully and provide a detailed comparison. Look for:
1. Different animals/wildlife (species, counts)
2. Different vegetation (trees, plants, grass, color)
3. Different environment (terrain, weather, season, time of day)
4. Different objects or structures
5. Different colors, lighting, atmosphere

Return your analysis as JSON with this structure:
{{
    "image1_summary": "Description of what's in the first image",
    "image2_summary": "Description of what's in the second image",
    "are_images_different": true/false,
    "overall_change_score": 0.0 to 1.0 (1.0 means completely different),
    "changes": [
        {{
            "type": "added|removed|modified",
            "category": "wildlife|vegetation|environment|objects|lighting|other",
            "description": "Clear description of the change",
            "before_value": "What was in image 1",
            "after_value": "What is in image 2",
            "severity": "minor|moderate|major|critical",
            "confidence": 0.0 to 1.0
        }}
    ],
    "summary": "Overall summary of the differences"
}}

Be thorough - if the images show different animals, locations, or scenes, that's a MAJOR or CRITICAL change.
If the images appear to be completely different scenes, the change score should be close to 1.0."""

        mime1 = self._detect_mime_type(image1_data)
        mime2 = self._detect_mime_type(image2_data)
        
        response = self.client.models.generate_content(
            model=self.model_name,
            contents=[
                prompt,
                self.types.Part.from_bytes(data=image1_data, mime_type=mime1),
                self.types.Part.from_bytes(data=image2_data, mime_type=mime2)
            ],
            config=self.types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )
        
        # Parse response
        response_text = response.text.strip()
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        try:
            result = json.loads(response_text)
        except json.JSONDecodeError:
            json_match = re.search(r'\{[\s\S]*\}', response_text)
            if json_match:
                result = json.loads(json_match.group())
            else:
                raise Exception("Failed to parse comparison result")
        
        # Build changes list
        changes = []
        for change_data in result.get('changes', []):
            change_type = ChangeType.MODIFIED
            if change_data.get('type') == 'added':
                change_type = ChangeType.ADDED
            elif change_data.get('type') == 'removed':
                change_type = ChangeType.REMOVED
            
            severity = ChangeSeverity.MODERATE
            sev_str = change_data.get('severity', 'moderate').lower()
            if sev_str == 'minor':
                severity = ChangeSeverity.MINOR
            elif sev_str == 'major':
                severity = ChangeSeverity.MAJOR
            elif sev_str == 'critical':
                severity = ChangeSeverity.CRITICAL
            
            changes.append(ChangeItem(
                type=change_type,
                category=change_data.get('category', 'other'),
                description=change_data.get('description', ''),
                before_value=change_data.get('before_value'),
                after_value=change_data.get('after_value'),
                severity=severity,
                confidence=change_data.get('confidence', 0.8)
            ))
        
        # Build analysis results for both images
        analysis1 = DetectionResult(
            scene_summary=result.get('image1_summary', ''),
            primary_objects={},
            environment={},
            notable_features=[],
            ecological_assessment='',
            confidence=0.8,
            bounding_boxes=[],
            detected_categories=[],
            objects_count=0,
            analysis_metadata={'source': 'comparison'},
            timestamp=datetime.utcnow()
        )
        
        analysis2 = DetectionResult(
            scene_summary=result.get('image2_summary', ''),
            primary_objects={},
            environment={},
            notable_features=[],
            ecological_assessment='',
            confidence=0.8,
            bounding_boxes=[],
            detected_categories=[],
            objects_count=0,
            analysis_metadata={'source': 'comparison'},
            timestamp=datetime.utcnow()
        )
        
        # Count changes by category
        change_categories = {}
        for change in changes:
            change_categories[change.category] = change_categories.get(change.category, 0) + 1
        
        return ComparisonResult(
            image1_analysis=analysis1,
            image2_analysis=analysis2,
            changes=changes,
            summary=result.get('summary', ''),
            overall_change_score=result.get('overall_change_score', 0.0),
            change_categories=change_categories,
            timestamp=datetime.utcnow()
        )
    
    def compare_analyses(
        self,
        analysis1: DetectionResult,
        analysis2: DetectionResult,
        label1: str = "Before",
        label2: str = "After"
    ) -> ComparisonResult:
        """
        Compare two already-analyzed images.
        
        Args:
            analysis1: First analysis result
            analysis2: Second analysis result
            label1: Label for first analysis
            label2: Label for second analysis
        
        Returns:
            ComparisonResult with detected changes
        """
        return self._compare_analyses(analysis1, analysis2, label1, label2)
    
    def _compare_analyses(
        self,
        analysis1: DetectionResult,
        analysis2: DetectionResult,
        label1: str,
        label2: str
    ) -> ComparisonResult:
        """Internal method to compare two analyses"""
        changes: List[ChangeItem] = []
        
        # Compare primary objects
        changes.extend(self._compare_primary_objects(
            analysis1.primary_objects,
            analysis2.primary_objects
        ))
        
        # Compare environment
        changes.extend(self._compare_environment(
            analysis1.environment,
            analysis2.environment
        ))
        
        # Compare notable features
        changes.extend(self._compare_features(
            analysis1.notable_features,
            analysis2.notable_features
        ))
        
        # Calculate overall change score
        change_score = self._calculate_change_score(changes)
        
        # Generate summary
        summary = self._generate_summary(changes, change_score, label1, label2)
        
        # Count changes by category
        change_categories = {}
        for change in changes:
            change_categories[change.category] = change_categories.get(change.category, 0) + 1
        
        return ComparisonResult(
            image1_analysis=analysis1,
            image2_analysis=analysis2,
            changes=changes,
            summary=summary,
            overall_change_score=change_score,
            change_categories=change_categories,
            timestamp=datetime.utcnow()
        )
    
    def _compare_primary_objects(
        self,
        objects1: Dict,
        objects2: Dict
    ) -> List[ChangeItem]:
        """Compare primary objects between two analyses"""
        changes: List[ChangeItem] = []
        
        # Compare animals
        animals1 = objects1.get('animals', [])
        animals2 = objects2.get('animals', [])
        
        # Create species count maps
        species1 = {a.get('species', ''): a.get('count', 0) for a in animals1}
        species2 = {a.get('species', ''): a.get('count', 0) for a in animals2}
        
        all_species = set(species1.keys()) | set(species2.keys())
        
        for species in all_species:
            count1 = species1.get(species, 0)
            count2 = species2.get(species, 0)
            
            if count1 != count2:
                change_type = ChangeType.ADDED if count2 > count1 else ChangeType.REMOVED
                diff = abs(count2 - count1)
                
                severity = ChangeSeverity.MINOR
                if diff > 10:
                    severity = ChangeSeverity.CRITICAL
                elif diff > 5:
                    severity = ChangeSeverity.MAJOR
                elif diff > 2:
                    severity = ChangeSeverity.MODERATE
                
                changes.append(ChangeItem(
                    type=change_type,
                    category="wildlife",
                    description=f"{species} count changed from {count1} to {count2} ({'+' if count2 > count1 else '-'}{diff})",
                    before_value=count1,
                    after_value=count2,
                    severity=severity,
                    confidence=0.8
                ))
        
        # Compare trees
        trees1 = objects1.get('trees', {})
        trees2 = objects2.get('trees', {})
        
        count1 = trees1.get('total_count', 0)
        count2 = trees2.get('total_count', 0)
        
        if count1 != count2:
            diff = abs(count2 - count1)
            percent_change = (diff / count1 * 100) if count1 > 0 else 100
            
            severity = ChangeSeverity.MINOR
            if percent_change > 50:
                severity = ChangeSeverity.CRITICAL
            elif percent_change > 25:
                severity = ChangeSeverity.MAJOR
            elif percent_change > 10:
                severity = ChangeSeverity.MODERATE
            
            changes.append(ChangeItem(
                type=ChangeType.MODIFIED,
                category="vegetation",
                description=f"Tree count changed from {count1} to {count2} ({percent_change:.1f}% change)",
                before_value=count1,
                after_value=count2,
                severity=severity,
                confidence=0.85
            ))
        
        # Compare tree density
        density1 = trees1.get('density', '')
        density2 = trees2.get('density', '')
        
        if density1 != density2:
            changes.append(ChangeItem(
                type=ChangeType.MODIFIED,
                category="vegetation",
                description=f"Vegetation density changed from {density1} to {density2}",
                before_value=density1,
                after_value=density2,
                severity=ChangeSeverity.MODERATE,
                confidence=0.75
            ))
        
        return changes
    
    def _compare_environment(
        self,
        env1: Dict,
        env2: Dict
    ) -> List[ChangeItem]:
        """Compare environment features between two analyses"""
        changes: List[ChangeItem] = []
        
        # Compare water bodies
        water1 = env1.get('water_bodies', [])
        water2 = env2.get('water_bodies', [])
        
        if len(water1) != len(water2):
            changes.append(ChangeItem(
                type=ChangeType.MODIFIED,
                category="water",
                description=f"Number of water bodies changed from {len(water1)} to {len(water2)}",
                before_value=len(water1),
                after_value=len(water2),
                severity=ChangeSeverity.MODERATE,
                confidence=0.7
            ))
        
        # Compare terrain type
        terrain1 = env1.get('terrain_type', '')
        terrain2 = env2.get('terrain_type', '')
        
        if terrain1 != terrain2 and terrain1 and terrain2:
            changes.append(ChangeItem(
                type=ChangeType.MODIFIED,
                category="terrain",
                description=f"Terrain type changed from {terrain1} to {terrain2}",
                before_value=terrain1,
                after_value=terrain2,
                severity=ChangeSeverity.MAJOR,
                confidence=0.8
            ))
        
        # Compare vegetation coverage
        coverage1 = env1.get('vegetation_coverage', '')
        coverage2 = env2.get('vegetation_coverage', '')
        
        if coverage1 != coverage2 and coverage1 and coverage2:
            changes.append(ChangeItem(
                type=ChangeType.MODIFIED,
                category="vegetation",
                description=f"Vegetation coverage changed from {coverage1} to {coverage2}",
                before_value=coverage1,
                after_value=coverage2,
                severity=ChangeSeverity.MODERATE,
                confidence=0.75
            ))
        
        return changes
    
    def _compare_features(
        self,
        features1: List[str],
        features2: List[str]
    ) -> List[ChangeItem]:
        """Compare notable features between two analyses"""
        changes: List[ChangeItem] = []
        
        features1_set = set(features1 or [])
        features2_set = set(features2 or [])
        
        # Added features
        added = features2_set - features1_set
        for feature in added:
            changes.append(ChangeItem(
                type=ChangeType.ADDED,
                category="infrastructure",
                description=f"New feature detected: {feature}",
                after_value=feature,
                severity=ChangeSeverity.MODERATE,
                confidence=0.7
            ))
        
        # Removed features
        removed = features1_set - features2_set
        for feature in removed:
            changes.append(ChangeItem(
                type=ChangeType.REMOVED,
                category="infrastructure",
                description=f"Feature no longer visible: {feature}",
                before_value=feature,
                severity=ChangeSeverity.MODERATE,
                confidence=0.7
            ))
        
        return changes
    
    def _calculate_change_score(self, changes: List[ChangeItem]) -> float:
        """Calculate overall change score (0-1)"""
        if not changes:
            return 0.0
        
        # Weight changes by severity
        severity_weights = {
            ChangeSeverity.MINOR: 0.1,
            ChangeSeverity.MODERATE: 0.3,
            ChangeSeverity.MAJOR: 0.6,
            ChangeSeverity.CRITICAL: 1.0,
        }
        
        total_weight = sum(severity_weights.get(change.severity, 0.3) for change in changes)
        max_possible = len(changes) * 1.0
        
        # Normalize to 0-1
        score = min(total_weight / max_possible if max_possible > 0 else 0, 1.0)
        
        return score
    
    def _generate_summary(
        self,
        changes: List[ChangeItem],
        change_score: float,
        label1: str,
        label2: str
    ) -> str:
        """Generate human-readable summary of changes"""
        if not changes:
            return f"No significant changes detected between {label1} and {label2} images."
        
        total_changes = len(changes)
        critical = sum(1 for c in changes if c.severity == ChangeSeverity.CRITICAL)
        major = sum(1 for c in changes if c.severity == ChangeSeverity.MAJOR)
        
        summary_parts = [
            f"Comparison between {label1} and {label2} images detected {total_changes} change(s)."
        ]
        
        if critical > 0:
            summary_parts.append(f"{critical} critical change(s) detected.")
        if major > 0:
            summary_parts.append(f"{major} major change(s) detected.")
        
        # Add category breakdown
        categories = {}
        for change in changes:
            categories[change.category] = categories.get(change.category, 0) + 1
        
        if categories:
            category_list = ", ".join(f"{count} {cat}" for cat, count in categories.items())
            summary_parts.append(f"Changes by category: {category_list}.")
        
        # Add change score interpretation
        if change_score > 0.7:
            summary_parts.append("Significant environmental changes detected.")
        elif change_score > 0.4:
            summary_parts.append("Moderate environmental changes detected.")
        else:
            summary_parts.append("Minor environmental changes detected.")
        
        return " ".join(summary_parts)
