"""
Plantation Growth Tracking API Routes - FastAPI
Provides endpoints for tracking mangrove plantation projects and growth over time
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User
from app.models.plantation_project import PlantationProject, GrowthRecord
from app.models.area import Area
from app.models.mangrove_detection import MangroveDetection
from app.services.growth_analysis_service import GrowthAnalysisService

router = APIRouter(prefix="/api/v1/plantation", tags=["plantation"])


@router.post("/projects")
async def create_plantation_project(
    name: str = Form(...),
    area_id: str = Form(...),
    plantation_date: str = Form(...),  # ISO date format
    species_planted: str = Form(...),  # Comma-separated
    total_saplings_planted: int = Form(...),
    initial_average_height_cm: float = Form(...),
    planting_area_sqm: Optional[float] = Form(None),
    monitoring_frequency: str = Form('monthly'),
    target_survival_rate: float = Form(75),
    target_height_cm: float = Form(150),
    target_completion_months: int = Form(24),
    description: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    Create a new plantation project for tracking growth over time.
    
    Args:
        name: Project name
        area_id: Monitoring area ID
        plantation_date: Date of planting (YYYY-MM-DD)
        species_planted: Comma-separated list of species
        total_saplings_planted: Number of saplings planted
        initial_average_height_cm: Initial height at planting
        planting_area_sqm: Total area in square meters
        monitoring_frequency: weekly, biweekly, monthly, quarterly
        target_survival_rate: Target survival percentage (0-100)
        target_height_cm: Target height at completion
        target_completion_months: Months to reach target
        description: Optional description
    """
    try:
        # Verify area exists and belongs to user
        area = db.query(Area).filter(
            Area.id == area_id,
            Area.user_id == current_user.id
        ).first()
        
        if not area:
            raise HTTPException(status_code=404, detail="Area not found")
        
        # Parse species list
        species_list = [s.strip() for s in species_planted.split(',')]
        
        # Create project
        project = PlantationProject(
            user_id=current_user.id,
            area_id=area_id,
            name=name,
            description=description,
            plantation_date=date.fromisoformat(plantation_date),
            species_planted=species_list,
            total_saplings_planted=total_saplings_planted,
            planting_area_sqm=planting_area_sqm,
            planting_density_per_sqm=(total_saplings_planted / planting_area_sqm) if planting_area_sqm else None,
            monitoring_frequency=monitoring_frequency,
            initial_average_height_cm=initial_average_height_cm,
            initial_survival_rate=100,
            target_survival_rate=target_survival_rate,
            target_height_cm=target_height_cm,
            target_completion_months=target_completion_months
        )
        
        # Calculate first monitoring date
        project.calculate_next_monitoring_date()
        
        db.add(project)
        db.commit()
        db.refresh(project)
        
        return {
            "success": True,
            "project": project.to_dict(),
            "message": "Plantation project created successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/projects")
async def list_plantation_projects(
    area_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """List all plantation projects for current user"""
    query = db.query(PlantationProject).filter(
        PlantationProject.user_id == current_user.id
    )
    
    if area_id:
        query = query.filter(PlantationProject.area_id == area_id)
    
    if status:
        query = query.filter(PlantationProject.status == status)
    
    projects = query.order_by(PlantationProject.plantation_date.desc()).all()
    
    return {
        "projects": [p.to_dict() for p in projects],
        "total": len(projects)
    }


@router.get("/projects/{project_id}")
async def get_plantation_project(
    project_id: str,
    include_growth_records: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get plantation project details"""
    project = db.query(PlantationProject).filter(
        PlantationProject.id == project_id,
        PlantationProject.user_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {
        "project": project.to_dict(include_growth_records=include_growth_records)
    }


@router.post("/analyze-growth")
async def analyze_plantation_growth(
    file: UploadFile = File(...),
    project_id: str = Form(...),
    monitoring_date: str = Form(...),  # ISO date format
    recorded_by: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """
    Analyze growth from uploaded image.
    
    Args:
        file: Image file of plantation
        project_id: Plantation project ID
        monitoring_date: Date of monitoring (YYYY-MM-DD)
        recorded_by: Optional name of person recording
    
    Returns:
        Growth record with measurements and analysis
    """
    try:
        # Verify project exists and belongs to user
        project = db.query(PlantationProject).filter(
            PlantationProject.id == project_id,
            PlantationProject.user_id == current_user.id
        ).first()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Read image data
        image_data = await file.read()
        
        # Get previous growth record for comparison
        previous_record = db.query(GrowthRecord).filter(
            GrowthRecord.project_id == project_id
        ).order_by(GrowthRecord.monitoring_date.desc()).first()
        
        # Prepare plantation info for AI
        monitoring_date_obj = date.fromisoformat(monitoring_date)
        days_since_plantation = (monitoring_date_obj - project.plantation_date).days
        days_since_last = 0
        
        if previous_record:
            days_since_last = (monitoring_date_obj - previous_record.monitoring_date).days
        
        plantation_info = {
            'plantation_date': project.plantation_date.isoformat(),
            'days_since_plantation': days_since_plantation,
            'days_since_last_monitoring': days_since_last,
            'species_planted': project.species_planted,
            'total_saplings_planted': project.total_saplings_planted,
            'initial_average_height_cm': float(project.initial_average_height_cm or 0)
        }
        
        # Analyze growth
        growth_service = GrowthAnalysisService()
        result = growth_service.analyze_plantation_growth(
            image_data,
            plantation_info,
            previous_record.to_dict() if previous_record else None
        )
        
        # Calculate monitoring round
        monitoring_round = db.query(GrowthRecord).filter(
            GrowthRecord.project_id == project_id
        ).count() + 1
        
        # Create growth record
        growth_record = GrowthRecord(
            project_id=project_id,
            monitoring_date=monitoring_date_obj,
            days_since_plantation=days_since_plantation,
            monitoring_round=monitoring_round,
            surviving_trees=result.surviving_trees,
            survival_rate=result.survival_rate,
            mortality_count=result.mortality_estimate,
            mortality_rate=100 - result.survival_rate,
            average_height_cm=result.average_height_cm,
            min_height_cm=result.min_height_cm,
            max_height_cm=result.max_height_cm,
            average_canopy_diameter_cm=result.average_canopy_diameter_cm,
            average_stem_diameter_mm=result.average_stem_diameter_mm,
            height_growth_since_last_cm=result.height_growth_since_last_cm,
            growth_rate_cm_per_day=result.growth_rate_cm_per_day,
            health_score=result.health_score,
            health_status=result.health_status,
            leaf_color_quality=result.leaf_color_quality,
            weather_condition=result.weather_condition,
            water_level=result.water_level,
            soil_condition=result.soil_condition,
            pest_presence='true' if result.pest_presence else 'false',
            disease_presence='true' if result.disease_presence else 'false',
            issues_detected=result.issues_detected,
            observations=result.observations,
            recommendations=result.recommendations,
            measurement_confidence=result.measurement_confidence,
            image_quality=result.image_quality,
            recorded_by=recorded_by
        )
        
        # Calculate growth since previous
        if previous_record:
            growth_record.calculate_growth_since_last(previous_record)
        
        db.add(growth_record)
        db.flush()
        
        # Update project statistics
        project.update_growth_metrics(growth_record)
        
        db.commit()
        db.refresh(growth_record)
        
        return {
            "success": True,
            "growth_record": growth_record.to_dict(),
            "project_updated": project.to_dict(),
            "message": "Growth analysis completed successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/projects/{project_id}/timeline")
async def get_project_timeline(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get timeline of all growth records for a project"""
    # Verify project ownership
    project = db.query(PlantationProject).filter(
        PlantationProject.id == project_id,
        PlantationProject.user_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all growth records
    records = db.query(GrowthRecord).filter(
        GrowthRecord.project_id == project_id
    ).order_by(GrowthRecord.monitoring_date.asc()).all()
    
    # Build timeline
    timeline = []
    for record in records:
        timeline.append({
            'monitoring_date': record.monitoring_date.isoformat(),
            'days_since_plantation': record.days_since_plantation,
            'monitoring_round': record.monitoring_round,
            'surviving_trees': record.surviving_trees,
            'survival_rate': float(record.survival_rate),
            'average_height_cm': float(record.average_height_cm),
            'height_growth_cm': float(record.height_growth_since_last_cm) if record.height_growth_since_last_cm else 0,
            'growth_rate_cm_per_day': float(record.growth_rate_cm_per_day) if record.growth_rate_cm_per_day else 0,
            'health_score': float(record.health_score),
            'health_status': record.health_status,
            'record_id': record.id
        })
    
    return {
        "project_id": project_id,
        "project_name": project.name,
        "plantation_date": project.plantation_date.isoformat(),
        "timeline": timeline,
        "total_monitorings": len(timeline),
        "current_status": {
            "survival_rate": float(project.current_survival_rate) if project.current_survival_rate else None,
            "average_height": float(project.current_average_height_cm) if project.current_average_height_cm else None,
            "health_score": float(project.health_score) if project.health_score else None,
            "completion_percentage": float(project.completion_percentage) if project.completion_percentage else 0
        }
    }


@router.get("/projects/{project_id}/report")
async def get_project_report(
    project_id: str,
    period: str = Query('all', regex='^(monthly|quarterly|all)$'),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Generate comprehensive growth report for a project"""
    # Verify project ownership
    project = db.query(PlantationProject).filter(
        PlantationProject.id == project_id,
        PlantationProject.user_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all growth records
    records = db.query(GrowthRecord).filter(
        GrowthRecord.project_id == project_id
    ).order_by(GrowthRecord.monitoring_date.asc()).all()
    
    # Generate report using growth service
    growth_service = GrowthAnalysisService()
    report = growth_service.generate_growth_report(
        project.to_dict(),
        [r.to_dict() for r in records]
    )
    
    return {
        "project_id": project_id,
        "report_generated": datetime.utcnow().isoformat(),
        "report_period": period,
        "report": report
    }


@router.get("/projects/{project_id}/comparison")
async def compare_growth_records(
    project_id: str,
    record1_id: str = Query(...),
    record2_id: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Compare two growth records"""
    # Verify project ownership
    project = db.query(PlantationProject).filter(
        PlantationProject.id == project_id,
        PlantationProject.user_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get both records
    record1 = db.query(GrowthRecord).filter(
        GrowthRecord.id == record1_id,
        GrowthRecord.project_id == project_id
    ).first()
    
    record2 = db.query(GrowthRecord).filter(
        GrowthRecord.id == record2_id,
        GrowthRecord.project_id == project_id
    ).first()
    
    if not record1 or not record2:
        raise HTTPException(status_code=404, detail="One or both records not found")
    
    # Calculate comparison
    comparison = {
        'record1': record1.to_dict(),
        'record2': record2.to_dict(),
        'changes': {
            'survival_rate_change': float(record2.survival_rate - record1.survival_rate),
            'height_change_cm': float(record2.average_height_cm - record1.average_height_cm),
            'health_score_change': float(record2.health_score - record1.health_score),
            'days_between': (record2.monitoring_date - record1.monitoring_date).days,
            'growth_rate': float(record2.average_height_cm - record1.average_height_cm) / max((record2.monitoring_date - record1.monitoring_date).days, 1)
        }
    }
    
    return comparison


@router.get("/dashboard/summary")
async def get_plantation_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_optional_user)
):
    """Get dashboard summary of all plantation projects"""
    # Get all user's projects
    projects = db.query(PlantationProject).filter(
        PlantationProject.user_id == current_user.id
    ).all()
    
    # Calculate statistics
    total_projects = len(projects)
    active_projects = len([p for p in projects if p.status == 'active'])
    completed_projects = len([p for p in projects if p.status == 'completed'])
    
    total_saplings = sum(p.total_saplings_planted for p in projects)
    total_surviving = sum(p.current_survival_count or 0 for p in projects)
    
    avg_survival_rate = sum(float(p.current_survival_rate or 0) for p in projects) / len(projects) if projects else 0
    avg_health_score = sum(float(p.health_score or 0) for p in projects) / len(projects) if projects else 0
    
    # Projects needing monitoring (due within 7 days)
    from datetime import timedelta
    upcoming_due = []
    for p in projects:
        if p.next_monitoring_date and p.status == 'active':
            days_until = (p.next_monitoring_date - date.today()).days
            if days_until <= 7:
                upcoming_due.append({
                    'project_id': p.id,
                    'project_name': p.name,
                    'next_monitoring_date': p.next_monitoring_date.isoformat(),
                    'days_until_due': days_until
                })
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_saplings_planted": total_saplings,
        "total_surviving": total_surviving,
        "overall_survival_rate": round(avg_survival_rate, 2),
        "average_health_score": round(avg_health_score, 2),
        "monitoring_due_soon": upcoming_due,
        "projects": [p.to_dict() for p in projects[:10]]  # Latest 10
    }

