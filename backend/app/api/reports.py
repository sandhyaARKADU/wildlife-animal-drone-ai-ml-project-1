"""
Reports API Routes - Comprehensive reporting and analytics
Provides endpoints for viewing detection history, statistics, and exports
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
from typing import Optional, List
from datetime import datetime, timedelta
import json
import csv
import io

from app.database import get_db
from app.auth_utils import get_optional_user
from app.models.user import User
from app.models.detection import Detection, BoundingBox
from app.models.mission import Mission
from app.models.environment_analysis import EnvironmentAnalysis, EnvironmentComparison
from app.models.mangrove_detection import MangroveDetection

router = APIRouter(prefix="/api/v1/reports", tags=["Reports"])


# =============================================================================
# DASHBOARD / OVERVIEW
# =============================================================================

@router.get("/dashboard")
async def get_dashboard_stats(
    days: int = Query(30, description="Number of days to include in stats"),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get dashboard statistics and summary.
    
    Returns:
        Overview statistics including total analyses, detections, etc.
    """
    try:
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        # Total counts
        total_detections = db.query(func.count(Detection.id)).scalar() or 0
        total_missions = db.query(func.count(Mission.id)).scalar() or 0
        total_comparisons = db.query(func.count(EnvironmentComparison.id)).scalar() or 0
        total_env_analyses = db.query(func.count(EnvironmentAnalysis.id)).scalar() or 0
        
        # Recent counts (within date range)
        recent_detections = db.query(func.count(Detection.id)).filter(
            Detection.timestamp >= cutoff_date
        ).scalar() or 0
        
        recent_missions = db.query(func.count(Mission.id)).filter(
            Mission.created_at >= cutoff_date
        ).scalar() or 0
        
        # Detection by mode
        mode_stats = db.query(
            Detection.analysis_mode,
            func.count(Detection.id)
        ).group_by(Detection.analysis_mode).all()
        
        by_mode = {mode or 'unknown': count for mode, count in mode_stats}
        
        # Average confidence
        avg_confidence = db.query(func.avg(Detection.confidence)).scalar() or 0
        
        # Top detected species/objects
        top_species = db.query(
            Detection.species,
            func.count(Detection.id).label('count')
        ).group_by(Detection.species).order_by(
            desc('count')
        ).limit(10).all()
        
        # Detection trend (daily for last N days)
        daily_trend = db.query(
            func.date(Detection.timestamp).label('date'),
            func.count(Detection.id).label('count')
        ).filter(
            Detection.timestamp >= cutoff_date
        ).group_by(
            func.date(Detection.timestamp)
        ).order_by('date').all()
        
        # Mission status breakdown
        mission_status = db.query(
            Mission.status,
            func.count(Mission.id)
        ).group_by(Mission.status).all()
        
        return {
            "success": True,
            "period_days": days,
            "summary": {
                "total_detections": total_detections,
                "total_missions": total_missions,
                "total_comparisons": total_comparisons,
                "total_environment_analyses": total_env_analyses,
                "recent_detections": recent_detections,
                "recent_missions": recent_missions,
                "average_confidence": round(float(avg_confidence) * 100, 1),
            },
            "by_analysis_mode": by_mode,
            "top_detected": [
                {"species": species, "count": count} 
                for species, count in top_species
            ],
            "daily_trend": [
                {"date": str(date), "count": count}
                for date, count in daily_trend
            ],
            "mission_status": {
                status or 'unknown': count 
                for status, count in mission_status
            },
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# DETECTIONS
# =============================================================================

@router.get("/detections")
async def get_detections_report(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    analysis_mode: Optional[str] = Query(None, description="Filter by mode: llm, ml, hybrid"),
    min_confidence: Optional[float] = Query(None, ge=0, le=1),
    species: Optional[str] = Query(None, description="Filter by species/object type"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    mission_id: Optional[str] = Query(None, description="Filter by mission"),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get detection history with filtering and pagination.
    
    Args:
        limit: Maximum results per page
        offset: Pagination offset
        analysis_mode: Filter by analysis mode
        min_confidence: Minimum confidence threshold
        species: Filter by species/object type
        start_date: Filter start date
        end_date: Filter end date
        mission_id: Filter by mission ID
    
    Returns:
        Paginated list of detections
    """
    try:
        query = db.query(Detection)
        
        # Apply filters
        if analysis_mode:
            query = query.filter(Detection.analysis_mode == analysis_mode)
        
        if min_confidence is not None:
            query = query.filter(Detection.confidence >= min_confidence)
        
        if species:
            query = query.filter(Detection.species.ilike(f'%{species}%'))
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(Detection.timestamp >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(Detection.timestamp < end)
            except ValueError:
                pass
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        # Get total count before pagination
        total = query.count()
        
        # Apply pagination and ordering
        detections = query.order_by(
            desc(Detection.timestamp)
        ).offset(offset).limit(limit).all()
        
        return {
            "success": True,
            "detections": [d.to_dict(include_boxes=True) for d in detections],
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "has_more": offset + limit < total
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detections/{detection_id}")
async def get_detection_detail(
    detection_id: str,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get detailed information about a specific detection.
    
    Args:
        detection_id: Detection ID
    
    Returns:
        Full detection details including bounding boxes and location
    """
    try:
        detection = db.query(Detection).filter(Detection.id == detection_id).first()
        
        if not detection:
            raise HTTPException(status_code=404, detail="Detection not found")
        
        return {
            "success": True,
            "detection": detection.to_dict(include_boxes=True, include_location=True)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# MISSIONS
# =============================================================================

@router.get("/missions")
async def get_missions_report(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    status: Optional[str] = Query(None, description="Filter by status"),
    source_type: Optional[str] = Query(None, description="Filter by source type"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get missions/analysis sessions report.
    
    Args:
        limit: Maximum results per page
        offset: Pagination offset
        status: Filter by status
        source_type: Filter by source type
        start_date: Filter start date
        end_date: Filter end date
    
    Returns:
        Paginated list of missions with detection counts
    """
    try:
        query = db.query(Mission)
        
        if status:
            query = query.filter(Mission.status == status)
        
        if source_type:
            query = query.filter(Mission.source_type == source_type)
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(Mission.created_at >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(Mission.created_at < end)
            except ValueError:
                pass
        
        total = query.count()
        
        missions = query.order_by(
            desc(Mission.created_at)
        ).offset(offset).limit(limit).all()
        
        # Include detection count for each mission
        mission_data = []
        for m in missions:
            data = m.to_dict()
            data['detection_count'] = len(m.detections)
            mission_data.append(data)
        
        return {
            "success": True,
            "missions": mission_data,
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "has_more": offset + limit < total
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/missions/{mission_id}")
async def get_mission_detail(
    mission_id: str,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get detailed mission report including all detections.
    
    Args:
        mission_id: Mission ID
    
    Returns:
        Full mission details with all detections
    """
    try:
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        
        if not mission:
            raise HTTPException(status_code=404, detail="Mission not found")
        
        return {
            "success": True,
            "mission": mission.to_dict(include_detections=True)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# COMPARISONS
# =============================================================================

@router.get("/comparisons")
async def get_comparisons_report(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get environment comparison history.
    
    Returns:
        Paginated list of comparisons
    """
    try:
        query = db.query(EnvironmentComparison)
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(EnvironmentComparison.created_at >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(EnvironmentComparison.created_at < end)
            except ValueError:
                pass
        
        total = query.count()
        
        comparisons = query.order_by(
            desc(EnvironmentComparison.created_at)
        ).offset(offset).limit(limit).all()
        
        return {
            "success": True,
            "comparisons": [c.to_dict() for c in comparisons],
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "has_more": offset + limit < total
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# ENVIRONMENT ANALYSES
# =============================================================================

@router.get("/environment")
async def get_environment_analyses(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    analysis_mode: Optional[str] = Query(None),
    min_confidence: Optional[float] = Query(None, ge=0, le=1),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get environment analysis history.
    
    Returns:
        Paginated list of environment analyses
    """
    try:
        query = db.query(EnvironmentAnalysis)
        
        if analysis_mode:
            query = query.filter(EnvironmentAnalysis.analysis_mode == analysis_mode)
        
        if min_confidence is not None:
            query = query.filter(EnvironmentAnalysis.confidence >= min_confidence)
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(EnvironmentAnalysis.timestamp >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(EnvironmentAnalysis.timestamp < end)
            except ValueError:
                pass
        
        total = query.count()
        
        analyses = query.order_by(
            desc(EnvironmentAnalysis.timestamp)
        ).offset(offset).limit(limit).all()
        
        return {
            "success": True,
            "analyses": [a.to_dict() for a in analyses],
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "has_more": offset + limit < total
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# EXPORTS
# =============================================================================

@router.get("/export/detections")
async def export_detections_csv(
    analysis_mode: Optional[str] = Query(None),
    min_confidence: Optional[float] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Export detections to CSV file.
    
    Returns:
        CSV file download
    """
    try:
        query = db.query(Detection)
        
        if analysis_mode:
            query = query.filter(Detection.analysis_mode == analysis_mode)
        
        if min_confidence is not None:
            query = query.filter(Detection.confidence >= min_confidence)
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(Detection.timestamp >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(Detection.timestamp < end)
            except ValueError:
                pass
        
        detections = query.order_by(desc(Detection.timestamp)).limit(1000).all()
        
        # Create CSV
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            'ID', 'Timestamp', 'Species/Object', 'Count', 'Confidence',
            'Analysis Mode', 'Scene Summary', 'Ecological Assessment',
            'Source File', 'Mission ID'
        ])
        
        # Data rows
        for d in detections:
            writer.writerow([
                d.id,
                d.timestamp.isoformat() if d.timestamp else '',
                d.species or '',
                d.count or 0,
                f"{d.confidence:.2%}" if d.confidence else '',
                d.analysis_mode or '',
                (d.scene_summary or '')[:200],
                (d.ecological_assessment or '')[:200],
                d.source_file or '',
                d.mission_id or ''
            ])
        
        output.seek(0)
        
        filename = f"detections_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
        
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/detections/json")
async def export_detections_json(
    analysis_mode: Optional[str] = Query(None),
    min_confidence: Optional[float] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Export detections to JSON file.
    
    Returns:
        JSON file download
    """
    try:
        query = db.query(Detection)
        
        if analysis_mode:
            query = query.filter(Detection.analysis_mode == analysis_mode)
        
        if min_confidence is not None:
            query = query.filter(Detection.confidence >= min_confidence)
        
        if start_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                query = query.filter(Detection.timestamp >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)
                query = query.filter(Detection.timestamp < end)
            except ValueError:
                pass
        
        detections = query.order_by(desc(Detection.timestamp)).limit(1000).all()
        
        # Create JSON
        data = {
            "export_date": datetime.utcnow().isoformat(),
            "total_records": len(detections),
            "detections": [d.to_dict(include_boxes=True) for d in detections]
        }
        
        output = json.dumps(data, indent=2, default=str)
        
        filename = f"detections_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"
        
        return StreamingResponse(
            iter([output]),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/summary")
async def export_summary_report(
    days: int = Query(30),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Export summary report as JSON.
    
    Returns:
        Summary report with statistics
    """
    try:
        # Get dashboard stats
        dashboard = await get_dashboard_stats(days=days, current_user=current_user, db=db)
        
        # Add export metadata
        dashboard["export_info"] = {
            "export_date": datetime.utcnow().isoformat(),
            "export_type": "summary_report",
            "period_days": days
        }
        
        output = json.dumps(dashboard, indent=2, default=str)
        
        filename = f"summary_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"
        
        return StreamingResponse(
            iter([output]),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
