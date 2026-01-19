"""
Services Package - Business Logic Layer

Organized into sub-modules:
- ml/: Machine Learning services (YOLO detection, scene analysis)
- llm/: LLM services (Gemini Vision)
- batch/: Batch processing services
- assets/: Asset management
- storage/: Cloud storage providers
"""
# Legacy AI service (still used for GPS extraction and compatibility)
from app.services.ai_service import AIService

# New organized services - import from sub-modules
# from app.services.ml import ObjectDetector, SceneAnalyzer, ModelManager
# from app.services.llm import GeminiVisionService
# from app.services.batch import BatchProcessor, StoragePoller, BatchScheduler
# from app.services.assets import AssetManager

__all__ = [
    'AIService',
    # New services are accessed via sub-modules:
    # app.services.ml.ObjectDetector
    # app.services.llm.GeminiVisionService
    # app.services.batch.BatchProcessor
    # app.services.assets.AssetManager
]
