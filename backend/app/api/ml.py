"""
ML API Routes - Unified API layer for ML model operations
Provides endpoints for model management, training, and inference
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form, BackgroundTasks, Body
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
import json

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User
from app.services.ml_service import MLService
from app.services.ai_service import AIService, AnalysisOptions
from app.services.training_service import TrainingService
from app.services.models.model_manager import ModelManager

router = APIRouter(prefix="/api/v1/ml", tags=["ML Models"])


# =============================================================================
# REQUEST MODELS
# =============================================================================

class ModelLoadRequest(BaseModel):
    model_id: str

class ModelUnloadRequest(BaseModel):
    model_id: str

class ModelExportRequest(BaseModel):
    export_format: str = "pt"

# Initialize services
model_manager = ModelManager()
ml_service = MLService()
training_service = TrainingService()


# =============================================================================
# MODEL MANAGEMENT ENDPOINTS
# =============================================================================

@router.get("/models")
async def list_models(
    current_user: User = Depends(get_optional_user)
):
    """
    List all available ML models with their status.
    
    Returns:
        List of models with metadata, status, and accuracy info
    """
    try:
        models_info = model_manager.get_models_info()
        
        # Build detailed model list
        models = [
            {
                "id": "yolo11n",
                "name": "YOLO11 Object Detector",
                "type": "object_detector",
                "version": "v1.0",
                "status": "loaded" if ml_service.object_detector else "unloaded",
                "accuracy": 0.85,
                "description": "Real-time object detection for wildlife and environmental features",
                "size": "6.2 MB",
                "lastTrained": "2024-12-15",
                "framework": "Ultralytics YOLO11"
            },
            {
                "id": "mangrove_health",
                "name": "Mangrove Health Classifier",
                "type": "mangrove_health",
                "version": "v1.0",
                "status": "loaded" if ml_service.mangrove_classifier else "unloaded",
                "accuracy": 0.78,
                "description": "ResNet50-based classifier for mangrove health assessment",
                "size": "94 MB",
                "lastTrained": "2024-12-10",
                "framework": "PyTorch + ResNet50"
            }
        ]
        
        return {
            "success": True,
            "models": models,
            "device": models_info.get("device", "cpu"),
            "models_dir": models_info.get("models_dir", "")
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/models/load")
async def load_model(
    request: ModelLoadRequest,
    current_user: User = Depends(get_optional_user)
):
    """
    Load a specific model into memory.
    
    Args:
        request: ModelLoadRequest with model_id (yolo11n, mangrove_health, etc.)
    
    Returns:
        Status of the model loading operation
    """
    try:
        model_id = request.model_id
        if model_id == "yolo11n":
            ml_service._ensure_object_detector()
            return {
                "success": True,
                "message": f"Model {model_id} loaded successfully",
                "model_id": model_id,
                "status": "loaded"
            }
        elif model_id == "mangrove_health":
            ml_service._ensure_mangrove_classifier()
            return {
                "success": True,
                "message": f"Model {model_id} loaded successfully",
                "model_id": model_id,
                "status": "loaded"
            }
        else:
            raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/models/unload")
async def unload_model(
    request: ModelUnloadRequest,
    current_user: User = Depends(get_optional_user)
):
    """
    Unload a model from memory to free resources.
    
    Args:
        request: ModelUnloadRequest with model_id to unload
    
    Returns:
        Status of the unload operation
    """
    try:
        model_id = request.model_id
        if model_id == "yolo11n":
            ml_service.object_detector = None
        elif model_id == "mangrove_health":
            ml_service.mangrove_classifier = None
        else:
            raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
        
        return {
            "success": True,
            "message": f"Model {model_id} unloaded successfully",
            "model_id": model_id,
            "status": "unloaded"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/models/{model_id}")
async def get_model_info(
    model_id: str,
    current_user: User = Depends(get_optional_user)
):
    """
    Get detailed information about a specific model.
    
    Args:
        model_id: ID of the model
    
    Returns:
        Detailed model information including architecture, classes, etc.
    """
    models = {
        "yolo11n": {
            "id": "yolo11n",
            "name": "YOLO11 Object Detector",
            "type": "object_detector",
            "version": "v1.0",
            "framework": "Ultralytics YOLO11",
            "architecture": "YOLO11 Nano",
            "classes": 80,
            "input_size": "640x640",
            "inference_time": "~15ms on MPS",
            "trained_on": "COCO Dataset",
            "supported_classes": [
                "bird", "cat", "dog", "horse", "sheep", "cow",
                "elephant", "bear", "zebra", "giraffe"
            ]
        },
        "mangrove_health": {
            "id": "mangrove_health",
            "name": "Mangrove Health Classifier",
            "type": "mangrove_health",
            "version": "v1.0",
            "framework": "PyTorch + ResNet50",
            "architecture": "ResNet50 with custom head",
            "classes": 4,
            "input_size": "224x224",
            "inference_time": "~25ms on MPS",
            "health_classes": ["healthy", "stressed", "declining", "dead"]
        }
    }
    
    if model_id not in models:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    
    return {
        "success": True,
        "model": models[model_id]
    }


# =============================================================================
# INFERENCE ENDPOINTS
# =============================================================================

@router.post("/detect")
async def detect_objects(
    file: UploadFile = File(...),
    model_id: str = Form("yolo11m"),  # Use medium model for better accuracy
    min_confidence: float = Form(0.15),  # Lower default for better detection
    current_user: User = Depends(get_optional_user)
):
    """
    Run object detection on an image using specified model.
    
    Args:
        file: Image file to analyze
        model_id: Model to use for detection
        min_confidence: Minimum confidence threshold
    
    Returns:
        Detection results with bounding boxes and classifications
    """
    try:
        image_data = await file.read()
        
        if model_id == "yolo11n":
            ml_service._ensure_object_detector()
            result = ml_service.object_detector.detect(image_data, min_confidence)
        else:
            raise HTTPException(status_code=400, detail=f"Model {model_id} does not support object detection")
        
        return {
            "success": True,
            "model_used": model_id,
            "detection": result,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/classify/health")
async def classify_health(
    file: UploadFile = File(...),
    model_id: str = Form("mangrove_health"),
    current_user: User = Depends(get_optional_user)
):
    """
    Classify mangrove health from an image.
    
    Args:
        file: Image file to analyze
        model_id: Model to use for classification
    
    Returns:
        Health classification with score and metrics
    """
    try:
        image_data = await file.read()
        
        if model_id == "mangrove_health":
            ml_service._ensure_mangrove_classifier()
            result = ml_service.mangrove_classifier.classify(image_data)
        else:
            raise HTTPException(status_code=400, detail=f"Model {model_id} does not support health classification")
        
        return {
            "success": True,
            "model_used": model_id,
            "classification": result,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# TRAINING ENDPOINTS
# =============================================================================

@router.post("/models/train")
async def start_training(
    background_tasks: BackgroundTasks,
    model_id: str = Form(...),
    epochs: int = Form(10),
    batch_size: int = Form(32),
    learning_rate: float = Form(0.001),
    validation_split: float = Form(0.2),
    files: List[UploadFile] = File(None),
    current_user: User = Depends(get_optional_user)
):
    """
    Start model training job (runs in background).
    
    Args:
        model_id: Model to train
        epochs: Number of training epochs
        batch_size: Training batch size
        learning_rate: Learning rate
        validation_split: Fraction of data for validation
        files: Training dataset files (images or ZIP)
    
    Returns:
        Training job ID and initial status
    """
    try:
        # Create training config
        config = {
            "model_id": model_id,
            "epochs": epochs,
            "batch_size": batch_size,
            "learning_rate": learning_rate,
            "validation_split": validation_split
        }
        
        # Save uploaded files if any
        training_data = []
        if files:
            for file in files:
                data = await file.read()
                training_data.append({
                    "filename": file.filename,
                    "data": data,
                    "content_type": file.content_type
                })
        
        # Start training job
        job_id = training_service.create_training_job(config, training_data)
        
        # Run training in background
        background_tasks.add_task(training_service.run_training, job_id)
        
        return {
            "success": True,
            "job_id": job_id,
            "message": "Training job started",
            "config": config
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/models/train/{job_id}/status")
async def get_training_status(
    job_id: str,
    current_user: User = Depends(get_optional_user)
):
    """
    Get status of a training job.
    
    Args:
        job_id: Training job ID
    
    Returns:
        Training progress including epoch, loss, accuracy, etc.
    """
    try:
        status = training_service.get_job_status(job_id)
        if not status:
            raise HTTPException(status_code=404, detail=f"Training job {job_id} not found")
        
        return {
            "success": True,
            "job_id": job_id,
            "status": status
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/models/train/{job_id}/stop")
async def stop_training(
    job_id: str,
    current_user: User = Depends(get_optional_user)
):
    """
    Stop a running training job.
    
    Args:
        job_id: Training job ID to stop
    
    Returns:
        Status of the stop operation
    """
    try:
        success = training_service.stop_training(job_id)
        if not success:
            raise HTTPException(status_code=404, detail=f"Training job {job_id} not found or already stopped")
        
        return {
            "success": True,
            "job_id": job_id,
            "message": "Training job stopped"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# EVALUATION ENDPOINTS
# =============================================================================

@router.post("/models/{model_id}/evaluate")
async def evaluate_model(
    model_id: str,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_optional_user)
):
    """
    Evaluate a model on test data.
    
    Args:
        model_id: Model to evaluate
        files: Test dataset files
    
    Returns:
        Evaluation metrics (accuracy, precision, recall, F1)
    """
    try:
        # Load test data
        test_data = []
        for file in files:
            data = await file.read()
            test_data.append({
                "filename": file.filename,
                "data": data
            })
        
        # Run evaluation
        metrics = training_service.evaluate_model(model_id, test_data)
        
        return {
            "success": True,
            "model_id": model_id,
            "metrics": metrics,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/models/{model_id}/metrics")
async def get_model_metrics(
    model_id: str,
    current_user: User = Depends(get_optional_user)
):
    """
    Get stored metrics for a model.
    
    Args:
        model_id: Model ID
    
    Returns:
        Historical metrics and performance data
    """
    # Return mock metrics for now
    metrics = {
        "yolo11n": {
            "accuracy": 0.85,
            "precision": 0.87,
            "recall": 0.82,
            "f1_score": 0.84,
            "inference_time_ms": 15,
            "total_predictions": 1250
        },
        "mangrove_health": {
            "accuracy": 0.78,
            "precision": 0.80,
            "recall": 0.76,
            "f1_score": 0.78,
            "inference_time_ms": 25,
            "total_predictions": 450
        }
    }
    
    if model_id not in metrics:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    
    return {
        "success": True,
        "model_id": model_id,
        "metrics": metrics[model_id]
    }


# =============================================================================
# EXPORT ENDPOINTS
# =============================================================================

@router.post("/models/{model_id}/export")
async def export_model(
    model_id: str,
    request: ModelExportRequest = Body(default=ModelExportRequest()),
    current_user: User = Depends(get_optional_user)
):
    """
    Export a model to specified format.
    
    Args:
        model_id: Model to export
        request: ModelExportRequest with export_format (pt, onnx, torchscript)
    
    Returns:
        Export status and download URL
    """
    try:
        export_path = training_service.export_model(model_id, request.export_format)
        
        return {
            "success": True,
            "model_id": model_id,
            "format": request.export_format,
            "path": export_path,
            "message": f"Model exported to {request.export_format} format"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

