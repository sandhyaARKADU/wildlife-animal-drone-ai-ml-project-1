"""
Mangrove Analysis API Routes - FastAPI
Provides endpoints for mangrove tree health analysis, disease detection, and historical comparison
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import io
from datetime import datetime

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User
from app.models.mangrove_detection import MangroveDetection, DiseaseRecord, MangrooveBoundingBox
from app.models.area import Area
from app.models.historical_comparison import HistoricalComparison
from app.models.mission import Mission
from app.models.location import Location
from app.services.mangrove_ai_service import MangroveAIService, AnalysisOptions
from app.services.ml_service import MLService

router = APIRouter(prefix="/api/v1/mangrove", tags=["mangrove"])


@router.post("/analyze/image")
async def analyze_mangrove_image(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    area_id: Optional[str] = Form(None),
    min_confidence: float = Form(0.4),
    sensitivity: str = Form('medium'),
    analysis_mode: str = Form('llm'),  # 'llm' or 'ml'
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    Analyze a mangrove image for health assessment and disease detection.
    
    Args:
        file: Image file (JPEG/PNG)
        mission_id: Mission ID to associate with
        area_id: Optional area ID for automatic comparison
        min_confidence: Minimum confidence threshold (0-1)
        sensitivity: Analysis sensitivity (low, medium, high)
    
    Returns:
        Mangrove detection with health metrics, diseases, and bounding boxes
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
                name=f"Mangrove Analysis {datetime.utcnow().strftime('%Y-%m-%d')}",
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
            try:
                result_dict = ml_service.analyze_mangrove_image(image_data, options)
                # Convert ML result to MangroveDetectionResult format
                from app.services.mangrove_ai_service import MangroveDetectionResult
                result = MangroveDetectionResult(
                    tree_count=result_dict.get('tree_count', 0),
                    canopy_density=result_dict.get('canopy_density', 0.0),
                    confidence=result_dict.get('confidence', 0.0),
                    health_status=result_dict.get('health_status', 'unknown'),
                    health_score=result_dict.get('health_score', 0.0),
                    diseases_detected=result_dict.get('diseases_detected', []),
                    disease_severity=result_dict.get('disease_severity', 'none'),
                    leaf_color_distribution=result_dict.get('leaf_color_distribution', {}),
                    defoliation_percentage=result_dict.get('defoliation_percentage', 0.0),
                    water_level=result_dict.get('water_level'),
                    human_impact=result_dict.get('human_impact', []),
                    storm_damage=result_dict.get('storm_damage', {}),
                    bounding_boxes=result_dict.get('bounding_boxes', []),
                    description=result_dict.get('description', ''),
                    timestamp=result_dict.get('timestamp')
                )
            except Exception as ml_error:
                raise HTTPException(status_code=500, detail=f"ML analysis failed: {str(ml_error)}")
        else:
            # Use LLM (default)
            ai_service = MangroveAIService()
            options = AnalysisOptions(
                min_confidence=min_confidence,
                sensitivity=sensitivity,
                extract_gps=True
            )
            try:
                result = ai_service.analyze_mangrove_image(image_data, options)
            except Exception as ai_error:
                # Better error message for AI failures
                error_msg = str(ai_error)
                if "API_KEY" in error_msg.upper() or "GEMINI" in error_msg.upper():
                    raise HTTPException(
                        status_code=500,
                        detail=f"Gemini API error: {error_msg}. Please check GEMINI_API_KEY in .env file"
                    )
                else:
                    raise HTTPException(status_code=500, detail=f"AI analysis failed: {error_msg}")
        
        # Create detection record
        detection = MangroveDetection(
            mission_id=mission_id,
            area_id=area_id,
            tree_count=result.tree_count,
            canopy_density=result.canopy_density,
            confidence=result.confidence,
            health_status=result.health_status.lower() if result.health_status else 'healthy',
            health_score=result.health_score,
            diseases_detected=[d['name'] for d in result.diseases_detected],
            disease_severity=result.disease_severity.lower() if result.disease_severity else 'none',
            leaf_color_distribution=result.leaf_color_distribution,
            defoliation_percentage=result.defoliation_percentage,
            water_level=result.water_level,
            human_impact_detected=result.human_impact,
            storm_damage=result.storm_damage,
            description=result.description,
            source_file=file.filename,
            timestamp=datetime.utcnow()
        )
        
        db.add(detection)
        db.flush()  # Get detection ID
        
        # Create bounding boxes
        for box_data in result.bounding_boxes:
            bbox = MangrooveBoundingBox(
                detection_id=detection.id,
                xmin=box_data['xmin'],
                ymin=box_data['ymin'],
                xmax=box_data['xmax'],
                ymax=box_data['ymax'],
                label=box_data['label'],
                confidence=box_data['confidence'],
                box_type=box_data.get('box_type', 'tree')
            )
            db.add(bbox)
        
        # Create disease records
        for disease_data in result.diseases_detected:
            disease_record = DiseaseRecord(
                detection_id=detection.id,
                disease_name=disease_data['name'],
                disease_type=disease_data['type'],
                severity=disease_data['severity'],
                confidence=disease_data['confidence'],
                affected_area_percentage=disease_data.get('affected_area_percent', 0),
                symptoms_detected=disease_data.get('symptoms', [])
            )
            db.add(disease_record)
        
        # Extract GPS if available (works for both ML and LLM modes)
        from app.services.ai_service import AIService
        gps_extractor = AIService()
        gps_data = gps_extractor.extract_gps_from_image(image_data)
        if gps_data:
            location = Location(
                mangrove_detection_id=detection.id,
                latitude=gps_data['latitude'],
                longitude=gps_data['longitude'],
                altitude=gps_data.get('altitude')
            )
            db.add(location)
        
        db.commit()
        db.refresh(detection)
        
        # Check for historical comparison if area specified
        comparison = None
        if area_id:
            area = db.query(Area).filter(Area.id == area_id).first()
            if area and area.baseline_detection_id:
                # Get baseline detection
                baseline = db.query(MangroveDetection).filter(
                    MangroveDetection.id == area.baseline_detection_id
                ).first()
                
                if baseline:
                    # Create comparison
                    comparison_record = HistoricalComparison(
                        current_detection_id=detection.id,
                        previous_detection_id=baseline.id,
                        area_id=area_id
                    )
                    comparison_record.calculate_changes(detection, baseline)
                    comparison_record.generate_alert()
                    
                    db.add(comparison_record)
                    db.commit()
                    db.refresh(comparison_record)
                    
                    comparison = comparison_record.to_dict()
        
        return {
            "success": True,
            "detection": detection.to_dict(),
            "comparison": comparison,
            "message": "Mangrove analysis completed successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze/video")
async def analyze_mangrove_video(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    area_id: Optional[str] = Form(None),
    frame_interval: float = Form(2.0),
    min_confidence: float = Form(0.4),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    Analyze a video for mangrove health (extracts frames and analyzes each).
    
    Args:
        file: Video file
        mission_id: Mission ID
        area_id: Optional area ID
        frame_interval: Seconds between frame extractions
        min_confidence: Minimum confidence threshold
    
    Returns:
        List of detections from analyzed frames
    """
    try:
        # Get or create mission
        mission = db.query(Mission).filter(
            Mission.id == mission_id,
            Mission.user_id == current_user.id
        ).first()
        
        if not mission:
            # Auto-create mission for video analysis
            mission = Mission(
                id=mission_id,
                user_id=current_user.id,
                name=f"Mangrove Video Analysis {datetime.utcnow().strftime('%Y-%m-%d')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        # Read video data
        video_data = await file.read()
        
        # Initialize services
        ai_service = MangroveAIService()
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
                result = ai_service.analyze_mangrove_image(frame_data, options)
                
                # Create detection
                detection = MangroveDetection(
                    mission_id=mission_id,
                    area_id=area_id,
                    tree_count=result.tree_count,
                    canopy_density=result.canopy_density,
                    confidence=result.confidence,
                    health_status=result.health_status.lower() if result.health_status else 'healthy',
                    health_score=result.health_score,
                    diseases_detected=[d['name'] for d in result.diseases_detected],
                    disease_severity=result.disease_severity.lower() if result.disease_severity else 'none',
                    leaf_color_distribution=result.leaf_color_distribution,
                    defoliation_percentage=result.defoliation_percentage,
                    frame_number=frame_number,
                    source_file=file.filename,
                    timestamp=datetime.utcnow()
                )
                
                db.add(detection)
                db.flush()
                
                # Add bounding boxes
                for box_data in result.bounding_boxes:
                    bbox = MangrooveBoundingBox(
                        detection_id=detection.id,
                        xmin=box_data['xmin'],
                        ymin=box_data['ymin'],
                        xmax=box_data['xmax'],
                        ymax=box_data['ymax'],
                        label=box_data['label'],
                        confidence=box_data['confidence']
                    )
                    db.add(bbox)
                
                detections.append(detection.to_dict(include_boxes=True, include_diseases=False))
                
            except Exception as e:
                print(f"Error analyzing frame {frame_number}: {e}")
                continue
        
        db.commit()
        
        return {
            "success": True,
            "detections": detections,
            "total_frames_analyzed": len(detections),
            "message": f"Analyzed {len(detections)} frames successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detections")
async def list_mangrove_detections(
    area_id: Optional[str] = Query(None),
    health_status: Optional[str] = Query(None),
    min_health_score: Optional[float] = Query(None),
    disease_severity: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    List mangrove detections with filters.
    
    Query Parameters:
        area_id: Filter by area
        health_status: Filter by health status (healthy, stressed, declining, dead)
        min_health_score: Minimum health score (0-100)
        disease_severity: Filter by disease severity
        start_date: Start date (ISO format)
        end_date: End date (ISO format)
        limit: Max results (default 50, max 200)
        offset: Pagination offset
    """
    try:
        # Build query
        query = db.query(MangroveDetection).join(Mission).filter(
            Mission.user_id == current_user.id
        )
        
        if area_id:
            query = query.filter(MangroveDetection.area_id == area_id)
        
        if health_status:
            query = query.filter(MangroveDetection.health_status == health_status)
        
        if min_health_score is not None:
            query = query.filter(MangroveDetection.health_score >= min_health_score)
        
        if disease_severity:
            query = query.filter(MangroveDetection.disease_severity == disease_severity)
        
        if start_date:
            query = query.filter(MangroveDetection.timestamp >= datetime.fromisoformat(start_date))
        
        if end_date:
            query = query.filter(MangroveDetection.timestamp <= datetime.fromisoformat(end_date))
        
        # Get total count
        total = query.count()
        
        # Apply pagination and ordering
        detections = query.order_by(MangroveDetection.timestamp.desc()).offset(offset).limit(limit).all()
        
        return {
            "detections": [d.to_dict() for d in detections],
            "total": total,
            "limit": limit,
            "offset": offset,
            "has_more": (offset + limit) < total
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detections/{detection_id}")
async def get_mangrove_detection(
    detection_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get detailed mangrove detection by ID"""
    detection = db.query(MangroveDetection).join(Mission).filter(
        MangroveDetection.id == detection_id,
        Mission.user_id == current_user.id
    ).first()
    
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    return {
        "detection": detection.to_dict(include_boxes=True, include_diseases=True, include_location=True)
    }


@router.get("/detections/{detection_id}/history")
async def get_detection_history(
    detection_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get historical comparisons for a detection"""
    detection = db.query(MangroveDetection).join(Mission).filter(
        MangroveDetection.id == detection_id,
        Mission.user_id == current_user.id
    ).first()
    
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    # Get comparisons where this is the current detection
    comparisons = db.query(HistoricalComparison).filter(
        HistoricalComparison.current_detection_id == detection_id
    ).all()
    
    return {
        "detection_id": detection_id,
        "comparisons": [c.to_dict(include_detections=True) for c in comparisons],
        "total": len(comparisons)
    }


@router.post("/areas")
async def create_monitoring_area(
    name: str = Form(...),
    description: Optional[str] = Form(None),
    center_latitude: float = Form(...),
    center_longitude: float = Form(...),
    radius_meters: float = Form(1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Create a new monitoring area for mangrove tracking"""
    try:
        area = Area(
            user_id=current_user.id,
            name=name,
            description=description,
            center_latitude=center_latitude,
            center_longitude=center_longitude,
            radius_meters=radius_meters,
            area_type='mangrove_monitoring'
        )
        
        db.add(area)
        db.commit()
        db.refresh(area)
        
        return {
            "success": True,
            "area": area.to_dict()
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/areas")
async def list_monitoring_areas(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """List all monitoring areas for current user"""
    areas = db.query(Area).filter(Area.user_id == current_user.id).all()
    
    return {
        "areas": [a.to_dict(include_detections=False) for a in areas],
        "total": len(areas)
    }


@router.get("/areas/{area_id}")
async def get_monitoring_area(
    area_id: str,
    include_detections: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get monitoring area details"""
    area = db.query(Area).filter(
        Area.id == area_id,
        Area.user_id == current_user.id
    ).first()
    
    if not area:
        raise HTTPException(status_code=404, detail="Area not found")
    
    return {
        "area": area.to_dict(include_detections=include_detections)
    }


@router.get("/areas/{area_id}/timeline")
async def get_area_timeline(
    area_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get timeline of all detections for an area"""
    # Verify area ownership
    area = db.query(Area).filter(
        Area.id == area_id,
        Area.user_id == current_user.id
    ).first()
    
    if not area:
        raise HTTPException(status_code=404, detail="Area not found")
    
    # Get all detections for area, ordered by time
    detections = db.query(MangroveDetection).filter(
        MangroveDetection.area_id == area_id
    ).order_by(MangroveDetection.timestamp.asc()).all()
    
    # Build timeline data
    timeline = []
    for detection in detections:
        timeline.append({
            'timestamp': detection.timestamp.isoformat(),
            'tree_count': detection.tree_count,
            'health_score': float(detection.health_score) if detection.health_score else 0,
            'health_status': detection.health_status.value if detection.health_status else 'unknown',
            'canopy_density': float(detection.canopy_density) if detection.canopy_density else 0,
            'disease_count': len(detection.diseases_detected or []),
            'disease_severity': detection.disease_severity.value if detection.disease_severity else 'none',
            'detection_id': detection.id
        })
    
    return {
        "area_id": area_id,
        "area_name": area.name,
        "timeline": timeline,
        "total_surveys": len(timeline),
        "date_range": {
            "first": timeline[0]['timestamp'] if timeline else None,
            "last": timeline[-1]['timestamp'] if timeline else None
        }
    }


@router.post("/areas/{area_id}/set-baseline")
async def set_area_baseline(
    area_id: str,
    detection_id: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Set baseline detection for an area"""
    # Verify area ownership
    area = db.query(Area).filter(
        Area.id == area_id,
        Area.user_id == current_user.id
    ).first()
    
    if not area:
        raise HTTPException(status_code=404, detail="Area not found")
    
    # Verify detection exists and belongs to area
    detection = db.query(MangroveDetection).filter(
        MangroveDetection.id == detection_id,
        MangroveDetection.area_id == area_id
    ).first()
    
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found or doesn't belong to area")
    
    # Set baseline
    area.set_baseline(detection)
    db.commit()
    
    return {
        "success": True,
        "message": "Baseline set successfully",
        "area": area.to_dict()
    }


@router.get("/health/summary")
async def get_health_summary(
    area_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get overall health summary across areas or specific area"""
    try:
        # Build query
        query = db.query(MangroveDetection).join(Mission).filter(
            Mission.user_id == current_user.id
        )
        
        if area_id:
            query = query.filter(MangroveDetection.area_id == area_id)
        
        detections = query.all()
        
        if not detections:
            return {
                "total_detections": 0,
                "average_health_score": 0,
                "health_distribution": {},
                "disease_distribution": {},
                "total_trees": 0
            }
        
        # Calculate statistics
        total_trees = sum(d.tree_count for d in detections)
        avg_health = sum(float(d.health_score or 0) for d in detections) / len(detections)
        
        # Health status distribution
        health_dist = {}
        for d in detections:
            status = d.health_status.value if d.health_status else 'unknown'
            health_dist[status] = health_dist.get(status, 0) + 1
        
        # Disease distribution
        disease_dist = {}
        for d in detections:
            severity = d.disease_severity.value if d.disease_severity else 'none'
            disease_dist[severity] = disease_dist.get(severity, 0) + 1
        
        return {
            "total_detections": len(detections),
            "total_trees": total_trees,
            "average_health_score": round(avg_health, 2),
            "health_distribution": health_dist,
            "disease_distribution": disease_dist,
            "area_id": area_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/diseases/summary")
async def get_diseases_summary(
    area_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get summary of detected diseases"""
    try:
        # Build query for disease records
        query = db.query(DiseaseRecord).join(MangroveDetection).join(Mission).filter(
            Mission.user_id == current_user.id
        )
        
        if area_id:
            query = query.filter(MangroveDetection.area_id == area_id)
        
        diseases = query.all()
        
        # Group by disease name
        disease_stats = {}
        for disease in diseases:
            name = disease.disease_name
            if name not in disease_stats:
                disease_stats[name] = {
                    'count': 0,
                    'type': disease.disease_type.value if disease.disease_type else 'unknown',
                    'avg_severity': [],
                    'total_affected_area': 0
                }
            
            disease_stats[name]['count'] += 1
            disease_stats[name]['avg_severity'].append(
                {'mild': 1, 'moderate': 2, 'severe': 3}.get(disease.severity.value if disease.severity else 'mild', 1)
            )
            disease_stats[name]['total_affected_area'] += float(disease.affected_area_percentage or 0)
        
        # Calculate averages
        for name, stats in disease_stats.items():
            if stats['avg_severity']:
                avg_sev = sum(stats['avg_severity']) / len(stats['avg_severity'])
                stats['avg_severity'] = 'severe' if avg_sev > 2.5 else 'moderate' if avg_sev > 1.5 else 'mild'
            else:
                stats['avg_severity'] = 'mild'
        
        return {
            "total_disease_records": len(diseases),
            "unique_diseases": len(disease_stats),
            "diseases": disease_stats,
            "area_id": area_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/compare/images")
async def compare_mangrove_images(
    file1: UploadFile = File(...),
    file2: UploadFile = File(...),
    label1: str = Form("Before"),
    label2: str = Form("After"),
    analysis_mode: str = Form('llm'),
    min_confidence: float = Form(0.4),
    sensitivity: str = Form('medium'),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    Compare two mangrove images directly without requiring historical data.
    
    Args:
        file1: First image (typically the 'before' or 'baseline' image)
        file2: Second image (typically the 'after' or 'current' image)
        label1: Label for first image
        label2: Label for second image
        analysis_mode: 'llm' for AI analysis, 'ml' for ML models
        min_confidence: Minimum confidence threshold
        sensitivity: Analysis sensitivity
    
    Returns:
        Comparison results with metrics from both images
    """
    try:
        # Read image data
        image_data1 = await file1.read()
        image_data2 = await file2.read()
        
        # Initialize analysis options
        options = AnalysisOptions(
            min_confidence=min_confidence,
            sensitivity=sensitivity,
            extract_gps=True
        )
        
        # Analyze both images
        if analysis_mode.lower() == 'ml':
            ml_service = MLService()
            result1_dict = ml_service.analyze_mangrove_image(image_data1, options)
            result2_dict = ml_service.analyze_mangrove_image(image_data2, options)
            
            # Convert to consistent format
            result1 = {
                'tree_count': result1_dict.get('tree_count', 0),
                'canopy_density': result1_dict.get('canopy_density', 0.0),
                'confidence': result1_dict.get('confidence', 0.0),
                'health_status': result1_dict.get('health_status', 'unknown'),
                'health_score': result1_dict.get('health_score', 0.0),
                'diseases_detected': result1_dict.get('diseases_detected', []),
                'disease_severity': result1_dict.get('disease_severity', 'none'),
                'leaf_color_distribution': result1_dict.get('leaf_color_distribution', {}),
                'defoliation_percentage': result1_dict.get('defoliation_percentage', 0.0),
                'description': result1_dict.get('description', ''),
            }
            result2 = {
                'tree_count': result2_dict.get('tree_count', 0),
                'canopy_density': result2_dict.get('canopy_density', 0.0),
                'confidence': result2_dict.get('confidence', 0.0),
                'health_status': result2_dict.get('health_status', 'unknown'),
                'health_score': result2_dict.get('health_score', 0.0),
                'diseases_detected': result2_dict.get('diseases_detected', []),
                'disease_severity': result2_dict.get('disease_severity', 'none'),
                'leaf_color_distribution': result2_dict.get('leaf_color_distribution', {}),
                'defoliation_percentage': result2_dict.get('defoliation_percentage', 0.0),
                'description': result2_dict.get('description', ''),
            }
        else:
            ai_service = MangroveAIService()
            ai_result1 = ai_service.analyze_mangrove_image(image_data1, options)
            ai_result2 = ai_service.analyze_mangrove_image(image_data2, options)
            
            result1 = {
                'tree_count': ai_result1.tree_count,
                'canopy_density': ai_result1.canopy_density,
                'confidence': ai_result1.confidence,
                'health_status': ai_result1.health_status.lower() if ai_result1.health_status else 'unknown',
                'health_score': ai_result1.health_score,
                'diseases_detected': [d['name'] for d in ai_result1.diseases_detected],
                'disease_severity': ai_result1.disease_severity.lower() if ai_result1.disease_severity else 'none',
                'leaf_color_distribution': ai_result1.leaf_color_distribution,
                'defoliation_percentage': ai_result1.defoliation_percentage,
                'description': ai_result1.description,
            }
            result2 = {
                'tree_count': ai_result2.tree_count,
                'canopy_density': ai_result2.canopy_density,
                'confidence': ai_result2.confidence,
                'health_status': ai_result2.health_status.lower() if ai_result2.health_status else 'unknown',
                'health_score': ai_result2.health_score,
                'diseases_detected': [d['name'] for d in ai_result2.diseases_detected],
                'disease_severity': ai_result2.disease_severity.lower() if ai_result2.disease_severity else 'none',
                'leaf_color_distribution': ai_result2.leaf_color_distribution,
                'defoliation_percentage': ai_result2.defoliation_percentage,
                'description': ai_result2.description,
            }
        
        # Calculate changes
        tree_count_change = result2['tree_count'] - result1['tree_count']
        tree_count_change_percent = (tree_count_change / result1['tree_count'] * 100) if result1['tree_count'] > 0 else 0
        
        health_score_change = result2['health_score'] - result1['health_score']
        
        if health_score_change > 5:
            health_trend = 'improving'
        elif health_score_change < -5:
            health_trend = 'declining'
        else:
            health_trend = 'stable'
        
        canopy_density_change = result2['canopy_density'] - result1['canopy_density']
        defoliation_change = result2['defoliation_percentage'] - result1['defoliation_percentage']
        
        # Disease changes
        prev_diseases = set(result1['diseases_detected'])
        curr_diseases = set(result2['diseases_detected'])
        new_diseases = list(curr_diseases - prev_diseases)
        resolved_diseases = list(prev_diseases - curr_diseases)
        persistent_diseases = list(prev_diseases & curr_diseases)
        
        # Generate alert level
        alert_level = 'none'
        alert_messages = []
        
        if tree_count_change_percent < -30:
            alert_level = 'critical'
            alert_messages.append(f"Critical tree loss: {abs(tree_count_change_percent):.1f}% decrease")
        elif tree_count_change_percent < -15:
            alert_level = 'warning'
            alert_messages.append(f"Moderate tree loss: {abs(tree_count_change_percent):.1f}% decrease")
        
        if health_score_change < -20:
            alert_level = 'critical'
            alert_messages.append(f"Severe health decline: {abs(health_score_change):.1f} point drop")
        elif health_score_change < -10:
            if alert_level != 'critical':
                alert_level = 'warning'
            alert_messages.append(f"Health declining: {abs(health_score_change):.1f} point drop")
        
        if new_diseases:
            if alert_level == 'none':
                alert_level = 'warning'
            alert_messages.append(f"New diseases detected: {', '.join(new_diseases)}")
        
        if health_score_change > 10:
            if alert_level == 'none':
                alert_level = 'info'
            alert_messages.append(f"Health improving: {health_score_change:.1f} point increase")
        
        if resolved_diseases:
            if alert_level == 'none':
                alert_level = 'info'
            alert_messages.append(f"Diseases resolved: {', '.join(resolved_diseases)}")
        
        # Generate summary
        summary_parts = []
        if tree_count_change != 0:
            summary_parts.append(f"Tree count {'increased' if tree_count_change > 0 else 'decreased'} by {abs(tree_count_change)} ({abs(tree_count_change_percent):.1f}%)")
        if abs(health_score_change) > 0:
            summary_parts.append(f"Health score {'improved' if health_score_change > 0 else 'declined'} by {abs(health_score_change):.1f} points")
        if abs(canopy_density_change) > 0:
            summary_parts.append(f"Canopy density {'increased' if canopy_density_change > 0 else 'decreased'} by {abs(canopy_density_change):.1f}%")
        
        change_summary = ". ".join(summary_parts) if summary_parts else "No significant changes detected."
        
        return {
            "success": True,
            "comparison": {
                "image1": {
                    "label": label1,
                    "filename": file1.filename,
                    **result1
                },
                "image2": {
                    "label": label2,
                    "filename": file2.filename,
                    **result2
                },
                "changes": {
                    "tree_count_change": tree_count_change,
                    "tree_count_change_percent": round(tree_count_change_percent, 2),
                    "health_score_change": round(health_score_change, 2),
                    "health_trend": health_trend,
                    "canopy_density_change": round(canopy_density_change, 2),
                    "defoliation_change": round(defoliation_change, 2),
                    "new_diseases": new_diseases,
                    "resolved_diseases": resolved_diseases,
                    "persistent_diseases": persistent_diseases
                },
                "alert": {
                    "level": alert_level,
                    "messages": alert_messages,
                    "requires_attention": alert_level in ['warning', 'critical']
                },
                "summary": change_summary
            },
            "analysis_mode": analysis_mode,
            "message": "Comparison completed successfully"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

