"""
ML Service - Legacy orchestrator for ML model inference
Note: New code should use app.services.ml.detector.ObjectDetector directly
or the app.core.analysis_orchestrator.AnalysisOrchestrator for unified analysis.
"""
from typing import Dict, Optional
from datetime import datetime

from app.services.ai_service import DetectionResult, AnalysisOptions


class MLService:
    """
    ML model service for object detection.
    
    Note: This is a legacy wrapper. New code should use:
    - app.services.ml.detector.ObjectDetector for direct ML detection
    - app.core.analysis_orchestrator.AnalysisOrchestrator for unified analysis
    """
    
    def __init__(self, model_name: str = None):
        """
        Initialize ML service.
        
        Args:
            model_name: Specific YOLO model to use (e.g., 'yolo11n', 'yolo11m')
        """
        self.model_name = model_name or 'yolo11m'
        self._object_detector = None
    
    @property
    def object_detector(self):
        """Lazy load object detector from new ml module"""
        if self._object_detector is None:
            from app.services.ml.detector import ObjectDetector
            self._object_detector = ObjectDetector(model_name=self.model_name)
        return self._object_detector
    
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
        
        # Run object detection using new ml module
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
            analysis_metadata={'model': self.model_name, 'mode': 'ml'},
            timestamp=datetime.utcnow()
        )
    
    def analyze_hybrid(
        self,
        image_data: bytes,
        options: AnalysisOptions = None
    ) -> DetectionResult:
        """
        Hybrid analysis: Use ML for fast detection + LLM for detailed analysis.
        
        Note: Consider using AnalysisOrchestrator for automatic method selection.
        """
        options = options or AnalysisOptions()
        
        # Run ML detection
        ml_result = self.object_detector.detect(
            image_data,
            min_confidence=options.min_confidence
        )
        
        # Try LLM for detailed descriptions
        try:
            from app.services.llm.gemini_service import GeminiVisionService
            llm_service = GeminiVisionService()
            llm_result = llm_service.analyze(
                image_data,
                min_confidence=options.min_confidence,
                sensitivity=options.sensitivity
            )
            
            # Combine results
            return DetectionResult(
                scene_summary=llm_result.get('scene_summary', ml_result.get('scene_summary', '')),
                primary_objects=self._merge_objects(
                    ml_result.get('primary_objects', {}),
                    llm_result.get('primary_objects', {})
                ),
                environment=llm_result.get('environment', ml_result.get('environment', {})),
                notable_features=llm_result.get('notable_features', []),
                ecological_assessment=llm_result.get('ecological_assessment', ''),
                confidence=max(
                    ml_result.get('confidence', 0),
                    llm_result.get('confidence', 0)
                ),
                bounding_boxes=ml_result.get('bounding_boxes', []),
                detected_categories=ml_result.get('detected_categories', []),
                objects_count=ml_result.get('objects_count', 0),
                analysis_metadata={
                    'model': self.model_name,
                    'mode': 'hybrid',
                    'ml_confidence': ml_result.get('confidence', 0),
                    'llm_confidence': llm_result.get('confidence', 0)
                },
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            # Fallback to ML-only
            print(f"LLM analysis failed, using ML-only: {e}")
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
                analysis_metadata={'model': self.model_name, 'mode': 'ml_fallback'},
                timestamp=datetime.utcnow()
            )
    
    def _merge_objects(self, ml_objects: Dict, llm_objects: Dict) -> Dict:
        """Merge ML and LLM detected objects"""
        merged = {}
        
        # Animals: prefer LLM descriptions
        merged['animals'] = llm_objects.get('animals') or ml_objects.get('animals', [])
        
        # Trees: combine data
        ml_trees = ml_objects.get('trees', {})
        llm_trees = llm_objects.get('trees', {})
        merged['trees'] = {
            'total_count': max(
                ml_trees.get('total_count', 0),
                llm_trees.get('total_count', 0)
            ),
            'types': llm_trees.get('types') or ml_trees.get('types', []),
            'density': llm_trees.get('density') or ml_trees.get('density', 'unknown')
        }
        
        # Other objects
        merged['objects'] = llm_objects.get('objects') or ml_objects.get('objects', [])
        merged['people'] = llm_objects.get('people') or ml_objects.get('people', [])
        merged['plants'] = llm_objects.get('plants') or ml_objects.get('plants', [])
        merged['text_detected'] = llm_objects.get('text_detected', [])
        
        return merged
    
    def get_model_info(self) -> Dict:
        """Get information about loaded models"""
        from app.services.ml.model_manager import ModelManager
        return ModelManager().get_models_info()
    
    def set_model(self, model_name: str):
        """Change the detection model"""
        self.model_name = model_name
        self._object_detector = None
