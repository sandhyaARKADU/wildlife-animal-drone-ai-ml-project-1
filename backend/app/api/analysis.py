"""
AI Analysis API Routes - FastAPI
Unified analysis endpoint with automatic method selection via Decision Engine
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime
import uuid

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user, get_guest_user_id
from app.models.user import User
from app.models.detection import Detection, BoundingBox
from app.models.mission import Mission
from app.models.location import Location
from app.models.environment_analysis import EnvironmentAnalysis
from app.core.analysis_orchestrator import (
    AnalysisOrchestrator, 
    AnalysisOptions, 
    AnalysisResult,
    get_orchestrator
)
from app.core.decision_engine import AnalysisMethod
from app.utils.security import InputValidator, FileValidationError
from app.services.analysis_service import AnalysisService, save_detection_result
from app.observability.logging import get_logger
from app.middleware.rate_limiter import limit_analysis

logger = get_logger(__name__)
router = APIRouter(prefix="/api/v1/analyze", tags=["analysis"])


@router.post("/image")
@limit_analysis("10/minute")
async def analyze_image(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    sensitivity: str = Form('medium'),
    prefer_speed: bool = Form(False),
    prefer_detail: bool = Form(False),
    analysis_mode: str = Form('general'),
    enable_anomaly_detection: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze an image for comprehensive object detection.
    
    The analysis method (ML, LLM, or Hybrid) is automatically selected
    by the Decision Engine based on image characteristics and analysis mode.
    
    Args:
        file: Image file (JPEG/PNG)
        mission_id: Mission ID to associate with
        sensitivity: Detection sensitivity (low, medium, high)
        prefer_speed: If True, prioritize faster ML analysis
        prefer_detail: If True, prioritize detailed LLM analysis
        analysis_mode: Analysis mode - 'general', 'survey', 'cctv', 'environmental'
        enable_anomaly_detection: If True, enable anomaly detection
    
    Returns:
        Detection results with comprehensive object detection including:
        - Scene overview and explanation
        - Time of day and lighting analysis
        - Detected objects with counts and confidence
        - Anomalies (if detection enabled)
    """
    try:
        # Validate and read the uploaded file
        try:
            image_data, safe_filename = await InputValidator.validate_upload_file(
                file, file_type='image'
            )
        except FileValidationError as e:
            raise HTTPException(status_code=400, detail=f"File validation failed: {e.message}")
        
        # Validate image resolution (prevents OOM from extremely large images)
        try:
            InputValidator.validate_image_resolution(image_data)
        except FileValidationError as e:
            raise HTTPException(status_code=413, detail=f"Image validation failed: {e.message}")
        
        # Get or create mission
        user_id = current_user.id if current_user else get_guest_user_id()
        
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            # Auto-create mission
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        payload = AnalysisService().analyze_image(
            image_data=image_data,
            mission_id=mission_id,
            user_id=user_id,
            db=db,
            safe_filename=safe_filename,
            sensitivity=sensitivity,
            prefer_speed=prefer_speed,
            prefer_detail=prefer_detail,
            analysis_mode=analysis_mode,
            enable_anomaly_detection=enable_anomaly_detection,
        )
        return payload
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/video")
@limit_analysis("10/minute")
async def analyze_video(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    frame_interval: float = Form(0.5),
    max_frames: int = Form(30),
    sensitivity: str = Form('medium'),
    analysis_quality: str = Form('balanced'),
    analysis_mode: str = Form('general'),
    enable_anomaly_detection: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze a video for comprehensive object detection (extracts frames and analyzes each).
    
    The analysis method is automatically selected for each frame, with key frames
    receiving more detailed LLM analysis.
    
    Args:
        file: Video file
        mission_id: Mission ID
        frame_interval: Seconds between frame extractions (default 0.5 = 2 frames/sec)
        max_frames: Maximum frames to analyze (default 30)
        sensitivity: Detection sensitivity
        analysis_quality: Quality mode - 'fast' (ML only), 'balanced' (smart hybrid), 'detailed' (LLM on key frames)
        analysis_mode: Analysis mode - 'general', 'survey', 'cctv', 'environmental'
        enable_anomaly_detection: If True, enable anomaly detection for each frame
    
    Returns:
        Video analysis with detections, summary, anomalies, and metadata
    """
    try:
        # Validate and read the uploaded video file
        try:
            video_data, safe_filename = await InputValidator.validate_upload_file(
                file, file_type='video'
            )
        except FileValidationError as e:
            raise HTTPException(status_code=400, detail=f"File validation failed: {e.message}")
        
        user_id = current_user.id if current_user else get_guest_user_id()
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Video Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.flush()

        payload = AnalysisService().analyze_video(
            video_data=video_data,
            mission_id=mission_id,
            user_id=user_id,
            db=db,
            safe_filename=safe_filename,
            frame_interval=frame_interval,
            max_frames=max_frames,
            sensitivity=sensitivity,
            analysis_quality=analysis_quality,
            analysis_mode=analysis_mode,
            enable_anomaly_detection=enable_anomaly_detection,
        )
        return payload
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch")
@limit_analysis("5/minute")
async def batch_analyze(
    files: list[UploadFile] = File(...),
    mission_id: str = Form(...),
    sensitivity: str = Form('medium'),
    prefer_speed: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Batch analyze multiple images.
    
    The analysis method is automatically selected for each image.
    
    Args:
        files: List of image files
        mission_id: Mission ID
        sensitivity: Detection sensitivity
        prefer_speed: If True, prioritize faster analysis
    
    Returns:
        List of all detections
    """
    try:
        user_id = current_user.id if current_user else get_guest_user_id()
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Batch Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        # Create options
        options = AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=prefer_speed,
            detect_all_objects=True
        )
        
        orchestrator = get_orchestrator()
        all_detections = []
        validation_errors = []
        
        for file in files:
            try:
                # Validate each file
                try:
                    image_data, safe_filename = await InputValidator.validate_upload_file(
                        file, file_type='image'
                    )
                except FileValidationError as e:
                    validation_errors.append({"filename": file.filename, "error": e.message})
                    continue
                
                result = orchestrator.analyze(image_data, options, user_id=user_id)

                if result.count > 0 or result.objects_count > 0:
                    detection = save_detection_result(
                        db, result, mission_id, safe_filename
                    )
                    all_detections.append({
                        **detection.to_dict(include_boxes=True),
                        'analysis_method': result.analysis_method.value
                    })
                    
            except Exception as e:
                logger.warning("error_analyzing_file", filename=file.filename, error=str(e))
                validation_errors.append({"filename": file.filename, "error": str(e)})
                continue
        
        # Update mission
        mission.status = 'completed'
        mission.processed_frames = len(all_detections)
        mission.completed_at = datetime.utcnow()
        
        db.commit()
        
        return {
            "success": True,
            "detections": all_detections,
            "total_processed": len(files),
            "total_with_detections": len(all_detections),
            "validation_errors": validation_errors if validation_errors else None,
            "message": f"Batch analysis complete: {len(all_detections)} detections from {len(files)} images (analysis method auto-selected)"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_analysis_history(
    limit: int = 50,
    offset: int = 0,
    mission_id: Optional[str] = None,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get analysis history.
    
    Args:
        limit: Maximum number of results
        offset: Offset for pagination
        mission_id: Optional mission ID filter
    
    Returns:
        List of past analyses
    """
    try:
        query = db.query(Detection)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        detections = query.order_by(
            Detection.timestamp.desc()
        ).limit(limit).offset(offset).all()
        
        return {
            "success": True,
            "detections": [d.to_dict(include_boxes=True) for d in detections],
            "total": len(detections),
            "limit": limit,
            "offset": offset
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/methods")
async def get_analysis_methods():
    """
    Get information about available analysis methods and modes.
    
    Returns:
        List of analysis methods, modes, and their characteristics
    """
    return {
        "methods": [
            {
                "id": "ml",
                "name": "Machine Learning",
                "description": "Fast object detection using YOLO11 model. Best for simple scenes with known object types.",
                "speed": "fast",
                "detail_level": "basic",
                "auto_selected_when": "Simple images, urban scenes, or when speed is preferred"
            },
            {
                "id": "llm",
                "name": "Vision AI (LLM)",
                "description": "Detailed analysis using Google Gemini Vision. Best for complex scenes requiring rich descriptions.",
                "speed": "slower",
                "detail_level": "comprehensive",
                "auto_selected_when": "Complex scenes, images with text, or when detail is preferred"
            },
            {
                "id": "hybrid",
                "name": "Hybrid (ML + LLM)",
                "description": "Combines ML bounding boxes with LLM descriptions. Best balance of accuracy and detail.",
                "speed": "medium",
                "detail_level": "high",
                "auto_selected_when": "Complex scenes with many objects, or unknown scene types"
            }
        ],
        "analysis_modes": [
            {
                "id": "general",
                "name": "General Analysis",
                "description": "Comprehensive image analysis detecting all object types including buildings, vehicles, nature, people, infrastructure, and more.",
                "categories_detected": ["buildings", "vehicles", "people", "trees", "water_bodies", "roads", "traffic_lights", "animals", "birds", "agriculture", "religious_structures", "coastal_features"]
            },
            {
                "id": "survey",
                "name": "Survey Analysis",
                "description": "Specialized for infrastructure surveys - power lines, roads, bridges. Includes anomaly detection for damage, obstructions, and maintenance issues.",
                "categories_detected": ["power_lines", "roads", "bridges", "towers", "vegetation_encroachment", "structural_damage", "obstructions"],
                "anomaly_detection": True
            },
            {
                "id": "cctv",
                "name": "CCTV/Security Analysis",
                "description": "Optimized for security footage - people detection, activity analysis, crowd monitoring, and anomaly detection.",
                "categories_detected": ["people", "vehicles", "crowd_density", "activities", "access_points", "unusual_objects"],
                "anomaly_detection": True
            },
            {
                "id": "environmental",
                "name": "Environmental Analysis",
                "description": "Focus on ecological and environmental assessment - wildlife, vegetation health, water quality, and ecosystem indicators.",
                "categories_detected": ["wildlife", "vegetation", "water_bodies", "ecosystem_health", "human_impact", "conservation_concerns"]
            }
        ],
        "auto_selection": "The Decision Engine automatically selects the best method based on image characteristics and analysis mode. Analysis mode affects the depth and focus of detection."
    }
