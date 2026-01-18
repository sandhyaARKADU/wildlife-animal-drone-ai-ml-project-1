"""
ML Service - Enhanced Orchestrator for ML model inference
Supports object detection, mangrove health, and hybrid LLM+ML analysis
"""
from typing import Dict, List, Optional
from datetime import datetime
import io

from app.services.ai_service import DetectionResult, AnalysisOptions


class MLService:
    """ML model service for object detection and health assessment"""
    
    def __init__(self, model_name: str = None):
        """
        Initialize ML service with model managers.
        
        Args:
            model_name: Specific YOLO model to use (e.g., 'yolo11n', 'yolo11m')
        """
        self._model_manager = None
        self.model_name = model_name
        self.object_detector = None
        self.mangrove_classifier = None
    
    @property
    def model_manager(self):
        """Lazy load model manager"""
        if self._model_manager is None:
            from app.services.models.model_manager import ModelManager
            self._model_manager = ModelManager()
        return self._model_manager
    
    def _ensure_object_detector(self):
        """Lazy load object detector"""
        if self.object_detector is None:
            from app.services.models.object_detector import ObjectDetector
            self.object_detector = ObjectDetector(
                self.model_manager, 
                model_name=self.model_name
            )
    
    def _ensure_mangrove_classifier(self):
        """Lazy load mangrove classifier"""
        if self.mangrove_classifier is None:
            from app.services.models.mangrove_health_classifier import MangroveHealthClassifier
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
            detected_categories=detection_data.get('detected_categories', []),
            objects_count=detection_data.get('objects_count', 0),
            analysis_metadata={'model': self.model_name or 'yolo11n', 'mode': 'ml'},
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
    
    def analyze_hybrid(
        self,
        image_data: bytes,
        options: AnalysisOptions = None
    ) -> DetectionResult:
        """
        Hybrid analysis: Use ML for fast detection + LLM for detailed analysis.
        Combines speed of ML with richness of LLM descriptions.
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
        
        Returns:
            DetectionResult with combined ML+LLM results
        """
        options = options or AnalysisOptions()
        
        # First, run ML detection for bounding boxes and object counts
        self._ensure_object_detector()
        ml_result = self.object_detector.detect(
            image_data,
            min_confidence=options.min_confidence
        )
        
        # Then, run LLM for detailed descriptions
        try:
            from app.services.ai_service import AIService
            ai_service = AIService()
            llm_result = ai_service.analyze_image(image_data, options)
            
            # Combine: Use ML bounding boxes with LLM descriptions
            combined_result = DetectionResult(
                scene_summary=llm_result.scene_summary,
                primary_objects=self._merge_objects(
                    ml_result.get('primary_objects', {}),
                    llm_result.primary_objects
                ),
                environment=llm_result.environment,
                notable_features=llm_result.notable_features,
                ecological_assessment=llm_result.ecological_assessment,
                confidence=max(
                    ml_result.get('confidence', 0),
                    llm_result.confidence
                ),
                bounding_boxes=ml_result.get('bounding_boxes', []),  # ML boxes are more accurate
                detected_categories=ml_result.get('detected_categories', []),
                objects_count=ml_result.get('objects_count', 0),
                analysis_metadata={
                    'model': self.model_name or 'yolo11n',
                    'mode': 'hybrid',
                    'ml_confidence': ml_result.get('confidence', 0),
                    'llm_confidence': llm_result.confidence
                },
                timestamp=datetime.utcnow()
            )
            
            return combined_result
            
        except Exception as e:
            # If LLM fails, return ML result only
            print(f"LLM analysis failed, returning ML-only result: {e}")
            return DetectionResult(
                scene_summary=ml_result.get('scene_summary', ''),
                primary_objects=ml_result.get('primary_objects', {}),
                environment=ml_result.get('environment', {}),
                notable_features=ml_result.get('notable_features', []),
                ecological_assessment=ml_result.get('ecological_assessment', ''),
                confidence=ml_result.get('confidence', 0.0),
                bounding_boxes=ml_result.get('bounding_boxes', []),
                detected_categories=ml_result.get('detected_categories', []),
                objects_count=ml_result.get('objects_count', 0),
                analysis_metadata={'model': self.model_name or 'yolo11n', 'mode': 'ml_fallback'},
                timestamp=datetime.utcnow()
            )
    
    def _merge_objects(self, ml_objects: Dict, llm_objects: Dict) -> Dict:
        """Merge ML and LLM detected objects, preferring LLM descriptions"""
        merged = {}
        
        # Animals: prefer LLM descriptions with ML counts
        ml_animals = ml_objects.get('animals', [])
        llm_animals = llm_objects.get('animals', [])
        merged['animals'] = llm_animals if llm_animals else ml_animals
        
        # Trees: combine data
        ml_trees = ml_objects.get('trees', {})
        llm_trees = llm_objects.get('trees', {})
        merged['trees'] = {
            'total_count': max(
                ml_trees.get('total_count', 0),
                llm_trees.get('total_count', 0)
            ),
            'types': llm_trees.get('types', ml_trees.get('types', [])),
            'density': llm_trees.get('density', ml_trees.get('density', 'unknown'))
        }
        
        # Objects: prefer LLM for richness
        merged['objects'] = llm_objects.get('objects', ml_objects.get('objects', []))
        merged['people'] = llm_objects.get('people', ml_objects.get('people', []))
        merged['plants'] = llm_objects.get('plants', ml_objects.get('plants', []))
        merged['text_detected'] = llm_objects.get('text_detected', [])
        
        return merged
    
    def get_model_info(self) -> Dict:
        """Get information about loaded models"""
        return self.model_manager.get_models_info()
    
    def set_model(self, model_name: str):
        """
        Change the detection model.
        
        Args:
            model_name: Name of model (yolo11n, yolo11s, yolo11m, yolo11l, yolo11x)
        """
        self.model_name = model_name
        self.object_detector = None  # Reset to reload with new model
