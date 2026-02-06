"""
ML Services Module
Contains object detection, scene analysis, model management, and training.

v4.1 Updates:
- Added YOLOTrainer for real model training
- Added configurable confidence thresholds
- Added sensitivity modes (low, medium, high)
- Support for custom trained models
"""
from app.services.ml.detector import (
    ObjectDetector, 
    DetectionSensitivity,
    get_confidence_threshold,
    CONFIDENCE_THRESHOLDS,
)
from app.services.ml.scene_analyzer import SceneAnalyzer
from app.services.ml.model_manager import ModelManager, get_model_manager

# Lazy import for training to avoid startup overhead
def get_yolo_trainer():
    """Get YOLO trainer instance (lazy import)"""
    from app.services.ml.training import get_yolo_trainer as _get_trainer
    return _get_trainer()

__all__ = [
    # Detection
    'ObjectDetector',
    'DetectionSensitivity',
    'get_confidence_threshold',
    'CONFIDENCE_THRESHOLDS',
    # Scene Analysis
    'SceneAnalyzer',
    # Model Management
    'ModelManager',
    'get_model_manager',
    # Training
    'get_yolo_trainer',
]
