"""
Batch Processing API Routes
Endpoints for batch analysis, job management, and storage polling
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form, Query, BackgroundTasks
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User
from app.services.batch.processor import BatchProcessor, get_batch_processor, BatchJobStatus
from app.services.batch.poller import StoragePoller, get_storage_poller
from app.services.batch.scheduler import BatchScheduler, get_batch_scheduler

router = APIRouter(prefix="/api/v1/batch", tags=["batch"])


@router.post("/analyze")
async def batch_analyze(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    mission_id: str = Form(None),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Batch analyze multiple uploaded images.
    
    The analysis method (ML/LLM/Hybrid) is automatically determined
    by the Decision Engine based on image characteristics.
    
    Args:
        files: List of image files to analyze
        mission_id: Optional mission ID (auto-generated if not provided)
    
    Returns:
        Batch processing results with detections
    """
    try:
        # Generate mission ID if not provided
        if not mission_id:
            mission_id = f"batch-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}"
        
        # Read all files
        files_data = []
        for file in files:
            content = await file.read()
            files_data.append((file.filename, content))
        
        # Process batch
        processor = get_batch_processor()
        result = await processor.process_uploaded_batch(
            db=db,
            files_data=files_data,
            mission_id=mission_id
        )
        
        return {
            "success": True,
            "job_id": result.job_id,
            "status": result.status.value,
            "total_files": result.total_files,
            "processed_files": result.processed_files,
            "failed_files": result.failed_files,
            "detections": result.detections,
            "errors": result.errors,
            "duration_seconds": result.duration_seconds,
            "message": f"Processed {result.processed_files} of {result.total_files} files"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/storage/{storage_config_id}")
async def process_storage_batch(
    storage_config_id: str,
    background_tasks: BackgroundTasks,
    path: str = Form(''),
    max_files: int = Form(100),
    extensions: Optional[str] = Form(None),  # Comma-separated
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Process a batch of files from cloud storage.
    
    Args:
        storage_config_id: ID of the storage configuration
        path: Path/prefix in storage to process
        max_files: Maximum files to process
        extensions: Comma-separated list of extensions (default: images)
    
    Returns:
        Batch job information
    """
    try:
        ext_list = extensions.split(',') if extensions else None
        
        processor = get_batch_processor()
        result = await processor.process_storage_batch(
            db=db,
            storage_config_id=storage_config_id,
            path=path,
            extensions=ext_list,
            max_files=max_files
        )
        
        return {
            "success": result.status != BatchJobStatus.FAILED,
            "job_id": result.job_id,
            "status": result.status.value,
            "total_files": result.total_files,
            "processed_files": result.processed_files,
            "failed_files": result.failed_files,
            "errors": result.errors,
            "duration_seconds": result.duration_seconds
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/jobs/{job_id}")
async def get_job_status(
    job_id: str,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Get the status of a batch job.
    
    Args:
        job_id: Batch job ID
    
    Returns:
        Job status and progress
    """
    processor = get_batch_processor()
    result = processor.get_job_status(db, job_id)
    
    if not result:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")
    
    return {
        "job_id": result.job_id,
        "status": result.status.value,
        "total_files": result.total_files,
        "processed_files": result.processed_files,
        "failed_files": result.failed_files,
        "started_at": result.started_at.isoformat() if result.started_at else None,
        "completed_at": result.completed_at.isoformat() if result.completed_at else None,
        "duration_seconds": result.duration_seconds,
        "errors": result.errors
    }


@router.delete("/jobs/{job_id}")
async def cancel_job(
    job_id: str,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Cancel a running batch job.
    
    Args:
        job_id: Batch job ID
    
    Returns:
        Success status
    """
    processor = get_batch_processor()
    cancelled = processor.cancel_job(db, job_id)
    
    if not cancelled:
        raise HTTPException(
            status_code=400, 
            detail=f"Job {job_id} not found or already completed"
        )
    
    return {
        "success": True,
        "job_id": job_id,
        "status": "cancelled",
        "message": "Job cancelled successfully"
    }


@router.post("/poll/{storage_config_id}")
async def poll_storage(
    storage_config_id: str,
    path: str = Form(''),
    max_files: int = Form(50),
    only_new: bool = Form(True),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Poll a storage source for new files and process them.
    
    Args:
        storage_config_id: Storage configuration ID
        path: Path/prefix to poll
        max_files: Maximum files to process
        only_new: Only process new files (not seen before)
    
    Returns:
        Poll results
    """
    try:
        poller = get_storage_poller()
        result = await poller.poll_storage(
            db=db,
            storage_config_id=storage_config_id,
            path=path,
            max_files=max_files,
            only_new=only_new
        )
        
        return {
            "success": len(result.errors) == 0,
            "storage_config_id": result.storage_config_id,
            "provider": result.provider,
            "new_files_count": result.new_files_count,
            "processed_count": result.processed_count,
            "errors": result.errors,
            "poll_time": result.poll_time.isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/scheduler/tasks")
async def list_scheduler_tasks(
    current_user: User = Depends(get_optional_user)
):
    """
    List all scheduled tasks.
    
    Returns:
        List of scheduled tasks
    """
    scheduler = get_batch_scheduler()
    tasks = scheduler.list_tasks()
    
    return {
        "tasks": [
            {
                "id": t.id,
                "name": t.name,
                "interval_seconds": t.interval_seconds,
                "is_active": t.is_active,
                "last_run": t.last_run.isoformat() if t.last_run else None,
                "next_run": t.next_run.isoformat() if t.next_run else None,
                "run_count": t.run_count
            }
            for t in tasks
        ],
        "scheduler_running": scheduler.is_running()
    }


@router.post("/scheduler/tasks")
async def create_scheduler_task(
    task_id: str = Form(...),
    name: str = Form(...),
    interval_seconds: int = Form(300),
    current_user: User = Depends(get_optional_user)
):
    """
    Create a new scheduled polling task.
    
    Args:
        task_id: Unique task identifier
        name: Human-readable task name
        interval_seconds: Poll interval in seconds
    
    Returns:
        Created task info
    """
    scheduler = get_batch_scheduler()
    
    # Check if task already exists
    if scheduler.get_task(task_id):
        raise HTTPException(
            status_code=400,
            detail=f"Task {task_id} already exists"
        )
    
    task = scheduler.add_polling_task(
        task_id=task_id,
        name=name,
        interval_seconds=interval_seconds
    )
    
    return {
        "success": True,
        "task": {
            "id": task.id,
            "name": task.name,
            "interval_seconds": task.interval_seconds,
            "is_active": task.is_active,
            "next_run": task.next_run.isoformat()
        }
    }


@router.put("/scheduler/tasks/{task_id}/pause")
async def pause_scheduler_task(
    task_id: str,
    current_user: User = Depends(get_optional_user)
):
    """Pause a scheduled task"""
    scheduler = get_batch_scheduler()
    
    if not scheduler.pause_task(task_id):
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found")
    
    return {"success": True, "task_id": task_id, "status": "paused"}


@router.put("/scheduler/tasks/{task_id}/resume")
async def resume_scheduler_task(
    task_id: str,
    current_user: User = Depends(get_optional_user)
):
    """Resume a paused task"""
    scheduler = get_batch_scheduler()
    
    if not scheduler.resume_task(task_id):
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found")
    
    return {"success": True, "task_id": task_id, "status": "active"}


@router.delete("/scheduler/tasks/{task_id}")
async def delete_scheduler_task(
    task_id: str,
    current_user: User = Depends(get_optional_user)
):
    """Delete a scheduled task"""
    scheduler = get_batch_scheduler()
    
    if not scheduler.remove_task(task_id):
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found")
    
    return {"success": True, "task_id": task_id, "message": "Task deleted"}
