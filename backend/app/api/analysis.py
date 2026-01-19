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
from app.auth_utils import get_current_user, get_optional_user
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

router = APIRouter(prefix="/api/v1/analyze", tags=["analysis"])


def save_detection_result(
    db: Session,
    result: AnalysisResult,
    mission_id: str,
    filename: str,
    frame_number: Optional[int] = None
) -> Detection:
    """
    Save detection result to database.
    
    Args:
        db: Database session
        result: AnalysisResult from orchestrator
        mission_id: Mission ID
        filename: Source filename
        frame_number: Frame number for video
    
    Returns:
        Saved Detection object
    """
    # Create detection record with extended fields
    detection = Detection(
        id=str(uuid.uuid4()),
        mission_id=mission_id,
        species=result.species,
        count=result.count,
        confidence=result.confidence,
        behavior=result.behavior,
        description=result.description,
        scene_summary=result.scene_summary,
        ecological_assessment=result.ecological_assessment,
        primary_objects=result.primary_objects,
        environment=result.environment,
        notable_features=result.notable_features,
        analysis_mode=result.analysis_method.value,
        decision_method=result.analysis_method.value,
        image_complexity=result.image_info.complexity if result.image_info else None,
        source_file=filename,
        frame_number=frame_number,
        timestamp=datetime.utcnow()
    )
    
    db.add(detection)
    db.flush()  # Get detection ID
    
    # Create bounding boxes
    for box_data in result.bounding_boxes:
        bbox = BoundingBox(
            id=str(uuid.uuid4()),
            detection_id=detection.id,
            xmin=box_data.get('xmin', 0),
            ymin=box_data.get('ymin', 0),
            xmax=box_data.get('xmax', 0),
            ymax=box_data.get('ymax', 0),
            label=box_data.get('label', ''),
            confidence=box_data.get('confidence', 0),
            category=box_data.get('category', 'other')
        )
        db.add(bbox)
    
    return detection


def save_environment_analysis(
    db: Session,
    result: AnalysisResult,
    mission_id: str,
    detection_id: str,
    filename: str,
    sensitivity: str
) -> EnvironmentAnalysis:
    """
    Save environment analysis to database.
    """
    # Extract ecosystem health from environment
    environment = result.environment or {}
    ecosystem_health = environment.get('ecosystem_health', {})
    human_impact = environment.get('human_impact', {})
    
    env_analysis = EnvironmentAnalysis(
        id=str(uuid.uuid4()),
        mission_id=mission_id,
        detection_id=detection_id,
        scene_summary=result.scene_summary,
        ecological_assessment=result.ecological_assessment,
        confidence=result.confidence,
        primary_objects=result.primary_objects,
        environment=result.environment,
        notable_features=result.notable_features,
        ecosystem_health_score=ecosystem_health.get('overall_score'),
        ecosystem_threats=ecosystem_health.get('threats', []),
        ecosystem_positive_indicators=ecosystem_health.get('positive_indicators', []),
        human_impact_presence=human_impact.get('presence', False),
        human_impact_types=human_impact.get('types', []),
        human_impact_severity=human_impact.get('severity'),
        source_file=filename,
        analysis_mode=result.analysis_method.value,
        sensitivity=sensitivity,
        timestamp=datetime.utcnow()
    )
    
    db.add(env_analysis)
    return env_analysis


@router.post("/image")
async def analyze_image(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    sensitivity: str = Form('medium'),
    prefer_speed: bool = Form(False),
    prefer_detail: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze an image for universal object detection.
    
    The analysis method (ML, LLM, or Hybrid) is automatically selected
    by the Decision Engine based on image characteristics.
    
    Args:
        file: Image file (JPEG/PNG)
        mission_id: Mission ID to associate with
        sensitivity: Detection sensitivity (low, medium, high)
        prefer_speed: If True, prioritize faster ML analysis
        prefer_detail: If True, prioritize detailed LLM analysis
    
    Returns:
        Detection results with comprehensive object detection
    """
    try:
        # Get or create mission
        user_id = current_user.id if current_user else 'guest-user-uuid-0001'
        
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
        
        # Read image data
        image_data = await file.read()
        
        # Create analysis options
        options = AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=prefer_speed,
            prefer_detail=prefer_detail,
            extract_gps=True,
            detect_all_objects=True
        )
        
        # Use orchestrator - it will automatically decide the best method
        orchestrator = get_orchestrator()
        result = orchestrator.analyze(image_data, options)
        
        # Save detection to database
        detection = save_detection_result(
            db, result, mission_id, file.filename
        )
        
        # Save environment analysis
        env_analysis = save_environment_analysis(
            db, result, mission_id, detection.id, file.filename, sensitivity
        )
        
        # Extract GPS if available
        try:
            from app.services.ai_service import AIService
            ai_service = AIService()
            gps_data = ai_service.extract_gps_from_image(image_data)
            if gps_data:
                location = Location(
                    id=str(uuid.uuid4()),
                    detection_id=detection.id,
                    latitude=gps_data['latitude'],
                    longitude=gps_data['longitude'],
                    altitude=gps_data.get('altitude')
                )
                db.add(location)
        except Exception as e:
            print(f"GPS extraction failed: {e}")
        
        # Update mission status
        mission.status = 'completed'
        mission.processed_frames = (mission.processed_frames or 0) + 1
        mission.completed_at = datetime.utcnow()
        
        db.commit()
        db.refresh(detection)
        
        return {
            "success": True,
            "detection": detection.to_dict(include_boxes=True, include_location=True),
            "environment_analysis_id": env_analysis.id,
            "analysis_method": result.analysis_method.value,
            "decision_factors": result.analysis_metadata.get('decision_factors', {}),
            "message": f"Image analysis completed using {result.analysis_method.value.upper()} mode (auto-selected)"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/video")
async def analyze_video(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    frame_interval: float = Form(2.0),
    sensitivity: str = Form('medium'),
    prefer_speed: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze a video for object detection (extracts frames and analyzes each).
    
    The analysis method is automatically selected for each frame.
    
    Args:
        file: Video file
        mission_id: Mission ID
        frame_interval: Seconds between frame extractions
        sensitivity: Detection sensitivity
        prefer_speed: If True, prioritize faster analysis
    
    Returns:
        List of detections from analyzed frames
    """
    try:
        user_id = current_user.id if current_user else 'guest-user-uuid-0001'
        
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
        
        # Read video data
        video_data = await file.read()
        
        # Create options
        options = AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=prefer_speed,
            detect_all_objects=True
        )
        
        # Extract and analyze frames
        from app.services.processing import ProcessingService
        processing_service = ProcessingService()
        
        orchestrator = get_orchestrator()
        detections = []
        
        for frame_info in processing_service.extract_frames_from_video(video_data, frame_interval):
            frame_data = frame_info['frame_data']
            frame_number = frame_info['frame_number']
            
            try:
                # Analyze frame - method auto-selected
                result = orchestrator.analyze(frame_data, options)
                
                # Save if detection found
                if result.count > 0 or result.objects_count > 0:
                    detection = save_detection_result(
                        db, result, mission_id, file.filename, frame_number
                    )
                    detections.append(detection.to_dict(include_boxes=True))
                
            except Exception as e:
                print(f"Error analyzing frame {frame_number}: {e}")
                continue
        
        # Update mission
        mission.status = 'completed'
        mission.processed_frames = len(detections)
        mission.completed_at = datetime.utcnow()
        
        db.commit()
        
        return {
            "success": True,
            "detections": detections,
            "total_frames_analyzed": len(detections),
            "message": f"Analyzed {len(detections)} frames with detections (analysis method auto-selected per frame)"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch")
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
        user_id = current_user.id if current_user else 'guest-user-uuid-0001'
        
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
        
        for file in files:
            try:
                image_data = await file.read()
                result = orchestrator.analyze(image_data, options)
                
                if result.count > 0 or result.objects_count > 0:
                    detection = save_detection_result(
                        db, result, mission_id, file.filename
                    )
                    all_detections.append({
                        **detection.to_dict(include_boxes=True),
                        'analysis_method': result.analysis_method.value
                    })
                    
            except Exception as e:
                print(f"Error analyzing {file.filename}: {e}")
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
    Get information about available analysis methods.
    
    Returns:
        List of analysis methods and their characteristics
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
                "auto_selected_when": "Wildlife/nature scenes, images with text, or when detail is preferred"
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
        "auto_selection": "The Decision Engine automatically selects the best method based on image characteristics including size, complexity, color distribution, and scene type."
    }
