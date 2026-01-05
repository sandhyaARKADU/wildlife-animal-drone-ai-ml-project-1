"""
AI Analysis API Routes - FastAPI
General object detection (animals, trees, etc.)
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User
from app.models.detection import Detection, BoundingBox
from app.models.mission import Mission
from app.models.location import Location
from app.services.ai_service import AIService, AnalysisOptions
from app.services.ml_service import MLService

router = APIRouter(prefix="/api/v1/analyze", tags=["analysis"])


@router.post("/image")
async def analyze_image(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    min_confidence: float = Form(0.3),
    sensitivity: str = Form('medium'),
    analysis_mode: str = Form('llm'),  # 'llm' or 'ml'
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze an image for general wildlife/object detection.
    
    Args:
        file: Image file (JPEG/PNG)
        mission_id: Mission ID to associate with
        min_confidence: Minimum confidence threshold (0-1)
        sensitivity: Detection sensitivity (low, medium, high)
    
    Returns:
        Detection results with species, count, confidence, and bounding boxes
    """
    try:
        # Get or create mission
        mission = db.query(Mission).filter(
            Mission.id == mission_id,
            Mission.user_id == current_user.id
        ).first()
        
        if not mission:
            # Auto-create mission if it doesn't exist
            mission = Mission(
                id=mission_id,
                user_id=current_user.id,
                name=f"Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        # Read image data
        image_data = await file.read()
        
        # Choose service based on analysis_mode
        if analysis_mode.lower() == 'ml':
            # Use ML models
            ml_service = MLService()
            options = AnalysisOptions(
                min_confidence=min_confidence,
                sensitivity=sensitivity,
                extract_gps=True
            )
            result = ml_service.analyze_image(image_data, options)
        else:
            # Use LLM (default)
            ai_service = AIService()
            options = AnalysisOptions(
                min_confidence=min_confidence,
                sensitivity=sensitivity,
                extract_gps=True
            )
            result = ai_service.analyze_image(image_data, options)
        
        # Create detection record
        detection = Detection(
            mission_id=mission_id,
            species=result.species,
            count=result.count,
            confidence=result.confidence,
            behavior=result.behavior,
            description=result.description,
            source_file=file.filename,
            timestamp=datetime.utcnow()
        )
        
        db.add(detection)
        db.flush()  # Get detection ID
        
        # Create bounding boxes
        for box_data in result.bounding_boxes:
            bbox = BoundingBox(
                detection_id=detection.id,
                xmin=box_data['xmin'],
                ymin=box_data['ymin'],
                xmax=box_data['xmax'],
                ymax=box_data['ymax'],
                label=box_data['label'],
                confidence=box_data['confidence']
            )
            db.add(bbox)
        
        # Extract GPS if available (works for both ML and LLM modes)
        gps_extractor = AIService()
        gps_data = gps_extractor.extract_gps_from_image(image_data)
        if gps_data:
            location = Location(
                detection_id=detection.id,
                latitude=gps_data['latitude'],
                longitude=gps_data['longitude'],
                altitude=gps_data.get('altitude')
            )
            db.add(location)
        
        # Create thumbnail (works for both ML and LLM modes)
        thumbnail_service = AIService()
        thumbnail_data = thumbnail_service.create_thumbnail(image_data)
        # TODO: Save thumbnail to storage
        
        db.commit()
        db.refresh(detection)
        
        return {
            "success": True,
            "detection": detection.to_dict(include_boxes=True, include_location=True),
            "message": "Image analysis completed successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/video")
async def analyze_video(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    frame_interval: float = Form(2.0),
    min_confidence: float = Form(0.3),
    analysis_mode: str = Form('llm'),  # 'llm' or 'ml'
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Analyze a video for wildlife detection (extracts frames and analyzes each).
    
    Args:
        file: Video file
        mission_id: Mission ID
        frame_interval: Seconds between frame extractions
        min_confidence: Minimum confidence threshold
    
    Returns:
        List of detections from analyzed frames
    """
    try:
        # Verify mission
        mission = db.query(Mission).filter(
            Mission.id == mission_id,
            Mission.user_id == current_user.id
        ).first()
        
        if not mission:
            raise HTTPException(status_code=404, detail="Mission not found")
        
        # Read video data
        video_data = await file.read()
        
        # Choose service based on analysis_mode
        if analysis_mode.lower() == 'ml':
            ml_service = MLService()
            options = AnalysisOptions(
                min_confidence=min_confidence,
                frame_interval=frame_interval
            )
        else:
            ai_service = AIService()
            options = AnalysisOptions(
                min_confidence=min_confidence,
                frame_interval=frame_interval
            )
        
        # Extract and analyze frames
        from app.services.processing import ProcessingService
        processing_service = ProcessingService()
        
        detections = []
        for frame_info in processing_service.extract_frames_from_video(video_data, frame_interval):
            frame_data = frame_info['frame_data']
            frame_number = frame_info['frame_number']
            
            try:
                # Analyze frame
                if analysis_mode.lower() == 'ml':
                    result = ml_service.analyze_image(frame_data, options)
                else:
                    result = ai_service.analyze_image(frame_data, options)
                
                # Only save if detection found
                if result.species != 'None' and result.count > 0:
                    # Create detection
                    detection = Detection(
                        mission_id=mission_id,
                        species=result.species,
                        count=result.count,
                        confidence=result.confidence,
                        behavior=result.behavior,
                        description=result.description,
                        frame_number=frame_number,
                        source_file=file.filename,
                        timestamp=datetime.utcnow()
                    )
                    
                    db.add(detection)
                    db.flush()
                    
                    # Add bounding boxes
                    for box_data in result.bounding_boxes:
                        bbox = BoundingBox(
                            detection_id=detection.id,
                            xmin=box_data['xmin'],
                            ymin=box_data['ymin'],
                            xmax=box_data['xmax'],
                            ymax=box_data['ymax'],
                            label=box_data['label'],
                            confidence=box_data['confidence']
                        )
                        db.add(bbox)
                    
                    detections.append(detection.to_dict(include_boxes=True))
                
            except Exception as e:
                print(f"Error analyzing frame {frame_number}: {e}")
                continue
        
        db.commit()
        
        return {
            "success": True,
            "detections": detections,
            "total_frames_analyzed": len(detections),
            "message": f"Analyzed {len(detections)} frames with detections"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch")
async def batch_analyze(
    files: list[UploadFile] = File(...),
    mission_id: str = Form(...),
    min_confidence: float = Form(0.3),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Batch analyze multiple images.
    
    Args:
        files: List of image files
        mission_id: Mission ID
        min_confidence: Minimum confidence threshold
    
    Returns:
        List of all detections
    """
    try:
        # Verify mission
        mission = db.query(Mission).filter(
            Mission.id == mission_id,
            Mission.user_id == current_user.id
        ).first()
        
        if not mission:
            raise HTTPException(status_code=404, detail="Mission not found")
        
        # Process each image
        ai_service = AIService()
        options = AnalysisOptions(min_confidence=min_confidence)
        
        all_detections = []
        for file in files:
            try:
                image_data = await file.read()
                result = ai_service.analyze_image(image_data, options)
                
                if result.species != 'None' and result.count > 0:
                    detection = Detection(
                        mission_id=mission_id,
                        species=result.species,
                        count=result.count,
                        confidence=result.confidence,
                        behavior=result.behavior,
                        description=result.description,
                        source_file=file.filename,
                        timestamp=datetime.utcnow()
                    )
                    
                    db.add(detection)
                    db.flush()
                    
                    for box_data in result.bounding_boxes:
                        bbox = BoundingBox(
                            detection_id=detection.id,
                            xmin=box_data['xmin'],
                            ymin=box_data['ymin'],
                            xmax=box_data['xmax'],
                            ymax=box_data['ymax'],
                            label=box_data['label'],
                            confidence=box_data['confidence']
                        )
                        db.add(bbox)
                    
                    all_detections.append(detection.to_dict())
                    
            except Exception as e:
                print(f"Error analyzing {file.filename}: {e}")
                continue
        
        db.commit()
        
        return {
            "success": True,
            "detections": all_detections,
            "total_processed": len(files),
            "total_with_detections": len(all_detections),
            "message": f"Batch analysis complete: {len(all_detections)} detections from {len(files)} images"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
