"""
ML Service - Orchestrator for ML model inference
Switches between object detection and mangrove health models
Compatible with DetectionResult format
"""
from typing import Dict, List, Optional
from datetime import datetime
import io
from PIL import Image

from app.services.models.model_manager import ModelManager
from app.services.models.object_detector import ObjectDetector
from app.services.models.mangrove_health_classifier import MangroveHealthClassifier
from app.services.ai_service import DetectionResult, AnalysisOptions


class MLService:
    """ML model service for object detection and mangrove health assessment"""
    
    def __init__(self):
        """Initialize ML service with model managers"""
        self.model_manager = ModelManager()
        self.object_detector = None
        self.mangrove_classifier = None
    
    def _ensure_object_detector(self):
        """Lazy load object detector"""
        if self.object_detector is None:
            self.object_detector = ObjectDetector(self.model_manager)
    
    def _ensure_mangrove_classifier(self):
        """Lazy load mangrove classifier"""
        if self.mangrove_classifier is None:
            self.mangrove_classifier = MangroveHealthClassifier(self.model_manager)
    
    def analyze_image(
        self,
        image_data: bytes,
        options: AnalysisOptions = None
    ) -> DetectionResult:
        """
        Analyze image using ML models (object detection).
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
        
        Returns:
            DetectionResult compatible with LLM service format
        """
        options = options or AnalysisOptions()
        
        self._ensure_object_detector()
        
        # Run object detection
        detection_data = self.object_detector.detect(
            image_data,
            min_confidence=options.min_confidence
        )
        
        # Convert to DetectionResult
        return DetectionResult(
            scene_summary=detection_data.get('scene_summary', ''),
            primary_objects=detection_data.get('primary_objects', {}),
            environment=detection_data.get('environment', {}),
            notable_features=detection_data.get('notable_features', []),
            ecological_assessment=detection_data.get('ecological_assessment', ''),
            confidence=detection_data.get('confidence', 0.0),
            bounding_boxes=detection_data.get('bounding_boxes', []),
            timestamp=datetime.utcnow()
        )
    
    def analyze_mangrove_image(
        self,
        image_data: bytes,
        options: AnalysisOptions = None
    ) -> Dict:
        """
        Analyze mangrove health using ML models.
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
        
        Returns:
            Dict with mangrove health assessment
        """
        options = options or AnalysisOptions()
        
        self._ensure_mangrove_classifier()
        self._ensure_object_detector()
        
        # Get health classification
        health_result = self.mangrove_classifier.classify(image_data)
        
        # Get object detection for tree count
        detection_data = self.object_detector.detect(
            image_data,
            min_confidence=options.min_confidence
        )
        
        # Combine results
        tree_count = detection_data.get('primary_objects', {}).get('trees', {}).get('total_count', 0)
        
        # Build mangrove detection result
        return {
            'tree_count': max(tree_count, 1),  # At least 1 if we're analyzing mangroves
            'canopy_density': health_result.get('canopy_density', 0.0),
            'confidence': health_result.get('confidence', 0.0),
            'health_status': health_result.get('health_status', 'unknown'),
            'health_score': health_result.get('health_score', 0.0),
            'diseases_detected': health_result.get('diseases_detected', []),
            'disease_severity': health_result.get('disease_severity', 'none'),
            'leaf_color_distribution': health_result.get('leaf_color_distribution', {}),
            'defoliation_percentage': health_result.get('defoliation_percentage', 0.0),
            'water_level': None,  # Would need specialized model
            'human_impact': [],  # Would need specialized model
            'storm_damage': {},  # Would need specialized model
            'bounding_boxes': detection_data.get('bounding_boxes', []),
            'description': health_result.get('description', ''),
            'timestamp': datetime.utcnow()
        }
    
    def get_model_info(self) -> Dict:
        """Get information about loaded models"""
        return self.model_manager.get_models_info()

