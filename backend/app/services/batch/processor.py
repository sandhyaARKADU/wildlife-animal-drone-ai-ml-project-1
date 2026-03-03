"""
Batch Processor - Handles batch analysis of multiple images/videos
Supports async processing with background jobs, progress tracking, and cloud storage sources

Supports two processing modes:
1. Celery-based (recommended for production): Jobs are queued in Redis and processed by Celery workers
2. In-memory asyncio (for development): Jobs are processed in the API process using asyncio
"""
import uuid
import asyncio
import json
import base64
from datetime import datetime
from typing import Optional, List, Dict, Any, Callable, Tuple
from dataclasses import dataclass, field
from enum import Enum
import tempfile
import os
import traceback

from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.auth_utils import get_guest_user_id

# SSE event streams: maps job_id -> list of asyncio.Queue subscribers
_job_event_subscribers: Dict[str, List[asyncio.Queue]] = {}


def subscribe_job_events(job_id: str) -> asyncio.Queue:
    """Subscribe to SSE events for a batch job. Returns a Queue that receives event dicts."""
    queue: asyncio.Queue = asyncio.Queue(maxsize=200)
    if job_id not in _job_event_subscribers:
        _job_event_subscribers[job_id] = []
    _job_event_subscribers[job_id].append(queue)
    return queue


def unsubscribe_job_events(job_id: str, queue: asyncio.Queue) -> None:
    """Unsubscribe a queue from job events."""
    subs = _job_event_subscribers.get(job_id)
    if subs and queue in subs:
        subs.remove(queue)
    if subs is not None and len(subs) == 0:
        _job_event_subscribers.pop(job_id, None)


def _emit_event(job_id: str, event: Dict[str, Any]) -> None:
    """Push an event to all subscribers of a job. Non-blocking; drops if queue full."""
    subs = _job_event_subscribers.get(job_id)
    if not subs:
        return
    for q in list(subs):
        try:
            q.put_nowait(event)
        except asyncio.QueueFull:
            pass


# Check if Celery is available
CELERY_AVAILABLE = False
try:
    from celery import Celery
    CELERY_AVAILABLE = True
except ImportError:
    pass

# Configuration: Use Celery if available and REDIS_URL is set
USE_CELERY = CELERY_AVAILABLE and os.getenv('REDIS_URL', None) is not None


class BatchJobStatus(Enum):
    """Batch job status"""
    PENDING = "pending"
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class FileStatus(Enum):
    """Individual file status within a batch"""
    PENDING = "pending"
    DOWNLOADING = "downloading"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class FileProgress:
    """Progress tracking for individual file"""
    filename: str
    file_path: str
    file_type: str  # 'image' or 'video'
    file_size: int
    status: FileStatus
    progress_percent: float = 0.0
    detection_id: Optional[str] = None
    frame_count: int = 0  # For videos
    frames_analyzed: int = 0  # For videos
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'filename': self.filename,
            'file_path': self.file_path,
            'file_type': self.file_type,
            'file_size': self.file_size,
            'status': self.status.value,
            'progress_percent': self.progress_percent,
            'detection_id': self.detection_id,
            'frame_count': self.frame_count,
            'frames_analyzed': self.frames_analyzed,
            'error_message': self.error_message,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None
        }


@dataclass
class BatchJobResult:
    """Result of a batch job"""
    job_id: str
    status: BatchJobStatus
    total_files: int
    processed_files: int
    failed_files: int
    detections: List[Dict]
    errors: List[Dict]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    duration_seconds: Optional[float]
    # Enhanced fields
    progress_percent: float = 0.0
    current_file: Optional[str] = None
    image_count: int = 0
    video_count: int = 0
    video_frames_total: int = 0
    video_frames_processed: int = 0
    detection_count: int = 0
    file_details: List[FileProgress] = field(default_factory=list)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            'job_id': self.job_id,
            'status': self.status.value,
            'total_files': self.total_files,
            'processed_files': self.processed_files,
            'failed_files': self.failed_files,
            'progress_percent': self.progress_percent,
            'current_file': self.current_file,
            'image_count': self.image_count,
            'video_count': self.video_count,
            'video_frames_total': self.video_frames_total,
            'video_frames_processed': self.video_frames_processed,
            'detection_count': self.detection_count,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'duration_seconds': self.duration_seconds,
            'detections': self.detections,
            'errors': self.errors,
            'file_details': [f.to_dict() for f in self.file_details] if self.file_details else []
        }


class BatchJobQueue:
    """
    In-memory job queue for background processing.
    In production, this could be replaced with Redis/Celery.
    """
    
    def __init__(self):
        self._jobs: Dict[str, Dict[str, Any]] = {}
        self._running_tasks: Dict[str, asyncio.Task] = {}
        self._cancelled_jobs: set = set()
    
    def add_job(self, job_id: str, job_data: Dict[str, Any]):
        """Add a job to the queue."""
        self._jobs[job_id] = job_data
    
    def get_job(self, job_id: str) -> Optional[Dict[str, Any]]:
        """Get job data."""
        return self._jobs.get(job_id)
    
    def update_job(self, job_id: str, updates: Dict[str, Any]):
        """Update job data."""
        if job_id in self._jobs:
            self._jobs[job_id].update(updates)
    
    def remove_job(self, job_id: str):
        """Remove job from queue."""
        self._jobs.pop(job_id, None)
    
    def cancel_job(self, job_id: str) -> bool:
        """Cancel a running job."""
        self._cancelled_jobs.add(job_id)
        if job_id in self._running_tasks:
            self._running_tasks[job_id].cancel()
            return True
        return False
    
    def is_cancelled(self, job_id: str) -> bool:
        """Check if job is cancelled."""
        return job_id in self._cancelled_jobs
    
    def register_task(self, job_id: str, task: asyncio.Task):
        """Register a running task."""
        self._running_tasks[job_id] = task
    
    def unregister_task(self, job_id: str):
        """Unregister a task."""
        self._running_tasks.pop(job_id, None)
        self._cancelled_jobs.discard(job_id)


class BatchProcessor:
    """
    Processes batches of images/videos for analysis.
    Supports async background processing with progress tracking.
    Integrates with storage providers and the analysis orchestrator.
    """
    
    # Supported file extensions
    IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'}
    VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
    
    def __init__(self):
        self._orchestrator = None
        self._video_service = None
        self._storage_factory = None
        self._job_queue = BatchJobQueue()
    
    @property
    def orchestrator(self):
        """Lazy load analysis orchestrator"""
        if self._orchestrator is None:
            from app.core.analysis_orchestrator import AnalysisOrchestrator
            self._orchestrator = AnalysisOrchestrator()
        return self._orchestrator
    
    @property
    def video_service(self):
        """Lazy load video processing service"""
        if self._video_service is None:
            from app.services.video_processing_service import get_video_processing_service
            self._video_service = get_video_processing_service()
        return self._video_service
    
    def get_storage_service(self, provider: str, config: dict):
        """Get storage service instance"""
        from app.services.storage import StorageFactory
        return StorageFactory.get_service(storage_type=provider, **config)
    
    def _get_file_type(self, filename: str) -> str:
        """Determine if file is image or video."""
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        if ext in self.VIDEO_EXTENSIONS:
            return 'video'
        return 'image'
    
    def _is_supported_file(self, filename: str) -> bool:
        """Check if file type is supported."""
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        return ext in self.IMAGE_EXTENSIONS or ext in self.VIDEO_EXTENSIONS
    
    def _save_thumbnail(self, detection_id: str, image_data: bytes) -> Optional[str]:
        """
        Generate a JPEG thumbnail and save it to the thumbnails folder.
        Returns the relative path (e.g. 'batch/<id>.jpg') or None on failure.
        """
        try:
            from config import settings
            from app.services.processing import ProcessingService
            
            processing = ProcessingService()
            thumb_bytes = processing.create_thumbnail(image_data, size=(320, 240))
            
            batch_dir = os.path.join(settings.THUMBNAIL_FOLDER, 'batch')
            os.makedirs(batch_dir, exist_ok=True)
            
            thumb_filename = f"{detection_id}.jpg"
            thumb_full_path = os.path.join(batch_dir, thumb_filename)
            
            with open(thumb_full_path, 'wb') as f:
                f.write(thumb_bytes)
            
            return f"batch/{thumb_filename}"
        except Exception as e:
            print(f"Warning: failed to save thumbnail for {detection_id}: {e}")
            return None
    
    def _update_job_in_db(
        self,
        db: Session,
        job_id: str,
        **kwargs
    ):
        """Update batch job record in database."""
        from app.models import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if job:
            for key, value in kwargs.items():
                if hasattr(job, key):
                    setattr(job, key, value)
            db.commit()
    
    async def submit_batch_job(
        self,
        db: Session,
        files_data: List[Tuple[str, bytes]],
        mission_id: str,
        user_id: Optional[str] = None,
        source_type: str = 'local_upload',
        analysis_options: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Submit a batch job for async processing. Returns job_id immediately.
        
        Args:
            db: Database session
            files_data: List of (filename, bytes) tuples
            mission_id: Mission ID to associate detections with
            user_id: User ID
            source_type: Source type ('local_upload', 's3_import', etc.)
            analysis_options: Optional analysis configuration
            
        Returns:
            job_id for tracking
        """
        user_id = user_id or get_guest_user_id()
        from app.models import BatchJob
        from app.models import Mission
        
        job_id = str(uuid.uuid4())
        started_at = datetime.utcnow()
        
        # Count images and videos
        image_count = sum(1 for f, _ in files_data if self._get_file_type(f) == 'image')
        video_count = sum(1 for f, _ in files_data if self._get_file_type(f) == 'video')
        
        # Filter to supported files only
        supported_files = [(f, d) for f, d in files_data if self._is_supported_file(f)]
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if not mission:
            # Map source_type to valid Mission ENUM values
            # Mission ENUM: 'upload', 's3', 'gdrive', 'azure', 'local'
            mission_source_type_map = {
                'local_upload': 'upload',
                's3_import': 's3',
                'gdrive_import': 'gdrive',
                'azure_import': 'azure',
                'gcs_import': 'local',  # GCS not in ENUM, fallback to 'local'
            }
            mission_source_type = mission_source_type_map.get(source_type, 'upload')
            
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Batch Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type=mission_source_type,
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        # Create batch job record
        batch_job = BatchJob(
            id=job_id,
            mission_id=mission_id,
            name=f"Batch Job {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}",
            status=BatchJobStatus.QUEUED.value,
            source_type=source_type,
            total_files=len(supported_files),
            image_count=image_count,
            video_count=video_count,
            started_at=started_at,
            created_by=user_id,
            analysis_options=analysis_options if analysis_options else None
        )
        db.add(batch_job)
        db.commit()
        
        # Prepare file details
        file_details = []
        for filename, data in supported_files:
            file_details.append({
                'filename': filename,
                'file_size': len(data),
                'file_type': self._get_file_type(filename),
                'status': FileStatus.PENDING.value
            })
        
        # Choose processing method: Celery (production) or asyncio (development)
        if USE_CELERY:
            # Use Celery for persistent job queue
            from workers.batch_worker import process_batch_files
            
            # Encode files for Celery (JSON serialization)
            files_data_encoded = [
                {
                    'filename': filename,
                    'data_base64': base64.b64encode(data).decode('utf-8')
                }
                for filename, data in supported_files
            ]
            
            # Submit to Celery
            celery_task = process_batch_files.delay(
                job_id=job_id,
                files_data_encoded=files_data_encoded,
                mission_id=mission_id,
                user_id=user_id,
                analysis_options=analysis_options
            )
            
            # Store Celery task ID for cancellation
            batch_job.celery_task_id = celery_task.id
            db.commit()
            
            print(f"[Celery] Batch job {job_id} submitted with task ID {celery_task.id}")
        else:
            # Use in-memory asyncio (development fallback)
            # Add to job queue
            self._job_queue.add_job(job_id, {
                'files_data': supported_files,
                'mission_id': mission_id,
                'user_id': user_id,
                'analysis_options': analysis_options,
                'file_details': file_details,
                'status': BatchJobStatus.QUEUED
            })
            
            # Start background processing with its own database session
            task = asyncio.create_task(
                self._process_batch_background(job_id, supported_files, mission_id, analysis_options)
            )
            self._job_queue.register_task(job_id, task)
            
            print(f"[Asyncio] Batch job {job_id} submitted for in-memory processing")
        
        return job_id
    
    async def submit_s3_import_job(
        self,
        db: Session,
        storage_config_id: str,
        paths: List[str],
        mission_id: str,
        user_id: Optional[str] = None,
        recursive: bool = False,
        extensions: Optional[List[str]] = None,
        max_files: int = 100,
        analysis_options: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Submit an S3 import job for async processing. Returns job_id immediately.
        
        Args:
            db: Database session
            storage_config_id: Storage configuration ID
            paths: List of S3 paths/prefixes to import
            mission_id: Mission ID
            user_id: User ID
            recursive: Whether to import recursively
            extensions: File extensions to filter
            max_files: Maximum files to import
            analysis_options: Optional analysis configuration
            
        Returns:
            job_id for tracking
        """
        user_id = user_id or get_guest_user_id()
        from app.models import BatchJob
        from app.models import StorageConfig
        from app.models import Mission
        
        job_id = str(uuid.uuid4())
        started_at = datetime.utcnow()
        
        # Get storage config
        storage_config = db.query(StorageConfig).filter(
            StorageConfig.id == storage_config_id
        ).first()
        
        if not storage_config:
            raise ValueError(f"Storage config {storage_config_id} not found")
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if not mission:
            # Map storage provider to valid Mission ENUM values
            # Mission ENUM: 'upload', 's3', 'gdrive', 'azure', 'local'
            provider = storage_config.provider if storage_config else 's3'
            provider_map = {'google_drive': 'gdrive', 'gcs': 'local'}
            mission_source_type = provider_map.get(provider, provider)
            
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Cloud Import {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type=mission_source_type,
                status='processing'
            )
            db.add(mission)
            db.flush()
        
        # Create batch job record
        batch_job = BatchJob(
            id=job_id,
            mission_id=mission_id,
            storage_config_id=storage_config_id,
            name=f"S3 Import Job {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}",
            status=BatchJobStatus.QUEUED.value,
            source_type='s3_import',
            storage_path=json.dumps(paths),
            config_extensions=extensions if extensions else None,
            started_at=started_at,
            created_by=user_id,
            analysis_options=analysis_options if analysis_options else None
        )
        db.add(batch_job)
        db.commit()
        
        # Choose processing method: Celery (production) or asyncio (development)
        if USE_CELERY:
            # Use Celery for persistent job queue
            from workers.batch_worker import process_storage_import
            
            # Submit to Celery
            celery_task = process_storage_import.delay(
                job_id=job_id,
                storage_config_id=storage_config_id,
                paths=paths,
                mission_id=mission_id,
                user_id=user_id,
                recursive=recursive,
                extensions=extensions,
                max_files=max_files,
                analysis_options=analysis_options
            )
            
            # Store Celery task ID for cancellation
            batch_job.celery_task_id = celery_task.id
            db.commit()
            
            print(f"[Celery] Storage import job {job_id} submitted with task ID {celery_task.id}")
        else:
            # Use in-memory asyncio (development fallback)
            # Add to job queue
            self._job_queue.add_job(job_id, {
                'storage_config_id': storage_config_id,
                'paths': paths,
                'mission_id': mission_id,
                'user_id': user_id,
                'recursive': recursive,
                'extensions': extensions,
                'max_files': max_files,
                'analysis_options': analysis_options,
                'status': BatchJobStatus.QUEUED
            })
            
            # Start background processing with its own database session
            task = asyncio.create_task(
                self._process_s3_import_background(
                    job_id, storage_config_id, paths, mission_id,
                    recursive, extensions, max_files, analysis_options
                )
            )
            self._job_queue.register_task(job_id, task)
            
            print(f"[Asyncio] Storage import job {job_id} submitted for in-memory processing")
        
        return job_id
    
    async def _process_batch_background(
        self,
        job_id: str,
        files_data: List[Tuple[str, bytes]],
        mission_id: str,
        analysis_options: Optional[Dict[str, Any]] = None
    ):
        """Background task to process uploaded files."""
        from app.models import BatchJob
        from app.models import Detection
        
        db = SessionLocal()
        
        try:
            self._update_job_in_db(db, job_id, status=BatchJobStatus.PROCESSING.value)
            self._job_queue.update_job(job_id, {'status': BatchJobStatus.PROCESSING})
            _emit_event(job_id, {
                'event': 'job_status',
                'status': 'processing',
                'total_files': len(files_data),
            })
            
            detections = []
            errors = []
            processed_count = 0
            failed_count = 0
            detection_count = 0
            video_frames_total = 0
            video_frames_processed = 0
            
            total_files = len(files_data)
            
            for idx, (filename, file_data) in enumerate(files_data):
                if self._job_queue.is_cancelled(job_id):
                    self._update_job_in_db(
                        db, job_id,
                        status=BatchJobStatus.CANCELLED.value,
                        completed_at=datetime.utcnow()
                    )
                    _emit_event(job_id, {'event': 'job_status', 'status': 'cancelled'})
                    return
                
                progress_percent = (idx / total_files) * 100
                self._update_job_in_db(
                    db, job_id,
                    current_file=filename,
                    progress_percent=progress_percent,
                    processed_files=processed_count,
                    failed_files=failed_count
                )
                
                file_type = self._get_file_type(filename)
                
                _emit_event(job_id, {
                    'event': 'file_start',
                    'filename': filename,
                    'index': idx,
                    'total': total_files,
                    'file_type': file_type,
                })
                
                try:
                    if file_type == 'video':
                        result = await self._process_video_file(
                            db, filename, file_data, mission_id, job_id, analysis_options
                        )
                        
                        video_frames_total += result.get('frames_total', 0)
                        video_frames_processed += result.get('frames_analyzed', 0)
                        
                        for det in result.get('detections', []):
                            detections.append({
                                'file_name': filename,
                                'file_type': 'video',
                                'frame_number': det.get('frame_number'),
                                'detection_id': det.get('id'),
                                'detection': det
                            })
                            detection_count += 1
                        
                        processed_count += 1
                        
                        _emit_event(job_id, {
                            'event': 'file_complete',
                            'filename': filename,
                            'index': idx,
                            'file_type': 'video',
                            'frames_total': result.get('frames_total', 0),
                            'frames_analyzed': result.get('frames_analyzed', 0),
                            'detection_count': len(result.get('detections', [])),
                        })
                        
                    else:
                        result = await asyncio.to_thread(self.orchestrator.analyze, file_data)
                        
                        det_id = str(uuid.uuid4())
                        thumb_path = self._save_thumbnail(det_id, file_data)
                        
                        detection = Detection(
                            id=det_id,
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
                            source_file=filename,
                            batch_job_id=job_id,
                            thumbnail_path=thumb_path,
                            timestamp=datetime.utcnow()
                        )
                        db.add(detection)
                        db.commit()
                        
                        detections.append({
                            'file_name': filename,
                            'file_type': 'image',
                            'detection_id': detection.id,
                            'detection': result.to_dict()
                        })
                        
                        processed_count += 1
                        detection_count += 1
                        
                        _emit_event(job_id, {
                            'event': 'file_complete',
                            'filename': filename,
                            'index': idx,
                            'file_type': 'image',
                            'detection_id': detection.id,
                            'species': result.species,
                            'confidence': result.confidence,
                            'thumbnail_path': thumb_path,
                        })
                        
                except Exception as e:
                    print(f"Error processing {filename}: {str(e)}")
                    traceback.print_exc()
                    errors.append({
                        'file_name': filename,
                        'file_type': file_type,
                        'error': str(e)
                    })
                    failed_count += 1
                    
                    _emit_event(job_id, {
                        'event': 'file_error',
                        'filename': filename,
                        'index': idx,
                        'file_type': file_type,
                        'error': str(e),
                    })
                
                final_progress = ((idx + 1) / total_files) * 100
                self._update_job_in_db(
                    db, job_id,
                    video_frames_total=video_frames_total,
                    video_frames_processed=video_frames_processed,
                    detection_count=detection_count,
                    processed_files=processed_count,
                    failed_files=failed_count,
                    progress_percent=final_progress
                )
            
            completed_at = datetime.utcnow()
            # Update with actual detection count from database
            actual_detection_count = db.query(Detection).filter(Detection.batch_job_id == job_id).count()
            self._update_job_in_db(
                db, job_id,
                status=BatchJobStatus.COMPLETED.value,
                processed_files=processed_count,
                failed_files=failed_count,
                detection_count=actual_detection_count,
                progress_percent=100.0,
                completed_at=completed_at,
                current_file=None
            )
            
            # Generate aggregated results
            self._generate_job_summary(db, job_id)
            
            from app.models import Mission
            mission = db.query(Mission).filter(Mission.id == mission_id).first()
            if mission:
                mission.status = 'completed'
                mission.processed_frames = processed_count
                mission.completed_at = completed_at
                db.commit()
            
            started_job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
            duration = None
            if started_job and started_job.started_at and completed_at:
                duration = (completed_at - started_job.started_at).total_seconds()
            
            _emit_event(job_id, {
                'event': 'job_complete',
                'status': 'completed',
                'processed_files': processed_count,
                'failed_files': failed_count,
                'detection_count': detection_count,
                'duration_seconds': duration,
            })
            
            print(f"Batch job {job_id} completed: {processed_count} files processed, {failed_count} failed, {detection_count} detections")
            
        except Exception as e:
            print(f"Batch job {job_id} failed: {str(e)}")
            traceback.print_exc()
            self._update_job_in_db(
                db, job_id,
                status=BatchJobStatus.FAILED.value,
                error_message=str(e),
                completed_at=datetime.utcnow()
            )
            _emit_event(job_id, {
                'event': 'job_error',
                'status': 'failed',
                'error': str(e),
            })
        finally:
            db.close()
            self._job_queue.unregister_task(job_id)
    
    async def _process_s3_import_background(
        self,
        job_id: str,
        storage_config_id: str,
        paths: List[str],
        mission_id: str,
        recursive: bool,
        extensions: Optional[List[str]],
        max_files: int,
        analysis_options: Optional[Dict[str, Any]]
    ):
        """Background task to process S3 import."""
        from app.models import StorageConfig
        
        # Create a new database session for background processing
        db = SessionLocal()
        
        try:
            # Update status
            self._update_job_in_db(db, job_id, status=BatchJobStatus.PROCESSING.value)
            
            # Get storage config
            storage_config = db.query(StorageConfig).filter(
                StorageConfig.id == storage_config_id
            ).first()
            
            if not storage_config:
                raise ValueError(f"Storage config {storage_config_id} not found")
            
            # Get storage service
            storage_service = self.get_storage_service(
                storage_config.provider,
                storage_config.get_config()
            )
            
            # Collect files from all paths
            all_files = []
            allowed_extensions = extensions or list(self.IMAGE_EXTENSIONS | self.VIDEO_EXTENSIONS)
            
            for path in paths:
                files = storage_service.list_files(
                    path=path,
                    extensions=allowed_extensions,
                    recursive=recursive
                )
                all_files.extend(files)
                
                if len(all_files) >= max_files:
                    all_files = all_files[:max_files]
                    break
            
            # Update total files
            self._update_job_in_db(db, job_id, total_files=len(all_files))
            
            # Download and process files
            files_data = []
            for idx, file_info in enumerate(all_files):
                if self._job_queue.is_cancelled(job_id):
                    self._update_job_in_db(
                        db, job_id,
                        status=BatchJobStatus.CANCELLED.value,
                        completed_at=datetime.utcnow()
                    )
                    return
                
                # Update progress for download phase
                progress = (idx / len(all_files)) * 50  # First 50% is downloading
                self._update_job_in_db(
                    db, job_id,
                    progress_percent=progress,
                    current_file=f"Downloading: {file_info.name}"
                )
                
                try:
                    file_data = storage_service.download_to_memory(file_info.path)
                    files_data.append((file_info.name, file_data))
                except Exception as e:
                    # Log download error but continue
                    print(f"Error downloading {file_info.name}: {e}")
            
            # Close this db session before calling the processing function
            db.close()
            
            # Process downloaded files (will create its own session)
            await self._process_batch_background(
                job_id, files_data, mission_id, analysis_options
            )
            
        except Exception as e:
            print(f"S3 import job {job_id} failed: {str(e)}")
            traceback.print_exc()
            self._update_job_in_db(
                db, job_id,
                status=BatchJobStatus.FAILED.value,
                error_message=str(e),
                completed_at=datetime.utcnow()
            )
            db.close()
        finally:
            self._job_queue.unregister_task(job_id)
    
    async def _process_video_file(
        self,
        db: Session,
        filename: str,
        video_data: bytes,
        mission_id: str,
        batch_job_id: str,
        analysis_options: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Process a video file, extracting and analyzing frames."""
        from app.models import Detection
        
        options = analysis_options or {}
        interval = options.get('frame_interval', 1.0)
        max_frames = options.get('max_frames', 30)
        
        # Get video metadata
        metadata = self.video_service.get_video_metadata(video_data, filename)
        
        # Extract and analyze frames
        detections = []
        frames_total = 0
        frames_analyzed = 0
        
        for frame in self.video_service.extract_frames(
            video_data,
            interval_seconds=interval,
            max_frames=max_frames,
            filename=filename
        ):
            frames_total += 1
            
            try:
                # Analyze frame
                result = self.orchestrator.analyze(frame.frame_data)
                
                det_id = str(uuid.uuid4())
                
                # Generate and save thumbnail from frame
                thumb_path = self._save_thumbnail(det_id, frame.frame_data)
                
                # Save detection
                detection = Detection(
                    id=det_id,
                    mission_id=mission_id,
                    species=result.species,
                    count=result.count,
                    confidence=result.confidence,
                    behavior=result.behavior,
                    description=result.description,
                    scene_summary=result.scene_summary,
                    ecological_assessment=result.ecological_assessment,
                    primary_objects=result.primary_objects,
                    batch_job_id=batch_job_id,
                    environment=result.environment,
                    notable_features=result.notable_features,
                    analysis_mode=result.analysis_method.value,
                    source_file=filename,
                    frame_number=frame.frame_number,
                    thumbnail_path=thumb_path,
                    timestamp=datetime.utcnow()
                )
                db.add(detection)
                
                detections.append({
                    'id': detection.id,
                    'frame_number': frame.frame_number,
                    'timestamp': frame.timestamp,
                    **result.to_dict()
                })
                
                frames_analyzed += 1
                
            except Exception as e:
                print(f"Error analyzing frame {frame.frame_number} of {filename}: {e}")
        
        db.commit()
        
        return {
            'metadata': metadata.to_dict(),
            'frames_total': frames_total,
            'frames_analyzed': frames_analyzed,
            'detections': detections
        }
    
    def _generate_job_summary(self, db: Session, job_id: str) -> None:
        """
        Aggregate detection results for a completed job and persist them
        into the BatchJobResult table.
        """
        from app.models import BatchJob, BatchJobResult as BatchJobResultModel
        from app.models import Detection
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job:
            return
        
        # Don't duplicate
        existing = db.query(BatchJobResultModel).filter(
            BatchJobResultModel.batch_job_id == job_id
        ).first()
        if existing:
            return
        
        detections = db.query(Detection).filter(Detection.batch_job_id == job_id).all()
        
        # Update the BatchJob with detection count
        job.detection_count = len(detections)
        
        total_confidence = 0.0
        species_counts: Dict[str, int] = {}
        category_set: set = set()
        confidence_buckets = {'high': 0, 'medium': 0, 'low': 0}
        
        for d in detections:
            conf = d.confidence or 0.0
            total_confidence += conf
            
            if conf >= 0.8:
                confidence_buckets['high'] += 1
            elif conf >= 0.5:
                confidence_buckets['medium'] += 1
            else:
                confidence_buckets['low'] += 1
            
            species_name = d.species or 'Unknown'
            if species_name not in ('None', 'none', 'Unknown'):
                species_counts[species_name] = species_counts.get(species_name, 0) + 1
            
            if hasattr(d, 'detected_categories') and d.detected_categories:
                cats = d.detected_categories
                if isinstance(cats, str):
                    try:
                        cats = json.loads(cats)
                    except (json.JSONDecodeError, TypeError):
                        cats = []
                if isinstance(cats, list):
                    for c in cats:
                        category_set.add(str(c))
        
        avg_confidence = total_confidence / len(detections) if detections else 0.0
        
        duration = None
        if job.started_at and job.completed_at:
            duration = (job.completed_at - job.started_at).total_seconds()
        
        success_rate = 0.0
        if job.total_files and job.total_files > 0:
            success_rate = ((job.processed_files or 0) / job.total_files) * 100
        
        summary = {
            'total_files': job.total_files or 0,
            'processed_files': job.processed_files or 0,
            'failed_files': job.failed_files or 0,
            'image_count': job.image_count or 0,
            'video_count': job.video_count or 0,
            'detection_count': len(detections),
            'success_rate': round(success_rate, 1),
            'processing_time_seconds': duration,
        }
        
        statistics = {
            'avg_confidence': round(avg_confidence, 4),
            'confidence_distribution': confidence_buckets,
            'unique_species_count': len(species_counts),
        }
        
        sorted_species = sorted(species_counts.items(), key=lambda x: x[1], reverse=True)
        categories_found = {s: c for s, c in sorted_species}
        
        top_detections_list = sorted(detections, key=lambda d: d.confidence or 0, reverse=True)[:10]
        top_detections = []
        for d in top_detections_list:
            top_detections.append({
                'id': d.id,
                'species': d.species,
                'confidence': d.confidence,
                'source_file': d.source_file,
                'thumbnail_path': d.thumbnail_path,
            })
        
        result_row = BatchJobResultModel(
            batch_job_id=job_id,
            summary=summary,
            statistics=statistics,
            categories_found=categories_found,
            top_detections=top_detections,
        )
        db.add(result_row)
        db.commit()
    
    def get_job_status(self, db: Session, job_id: str) -> Optional[BatchJobResult]:
        """
        Get the current status of a batch job with progress.
        
        Args:
            db: Database session
            job_id: Batch job ID
            
        Returns:
            BatchJobResult with current progress or None if not found
        """
        from app.models import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job:
            return None
        
        return BatchJobResult(
            job_id=job.id,
            status=BatchJobStatus(job.status),
            total_files=job.total_files or 0,
            processed_files=job.processed_files or 0,
            failed_files=job.failed_files or 0,
            progress_percent=job.progress_percent or 0.0,
            current_file=job.current_file,
            image_count=job.image_count or 0,
            video_count=job.video_count or 0,
            video_frames_total=job.video_frames_total or 0,
            video_frames_processed=job.video_frames_processed or 0,
            detection_count=job.detection_count or 0,
            detections=[],  # Loaded separately via get_job_results
            errors=[{'error': job.error_message}] if job.error_message else [],
            started_at=job.started_at,
            completed_at=job.completed_at,
            duration_seconds=(job.completed_at - job.started_at).total_seconds() 
                if job.completed_at and job.started_at else None
        )
    
    def get_job_results(self, db: Session, job_id: str, include_detections: bool = True) -> Optional[Dict[str, Any]]:
        """
        Get full results of a completed batch job, including aggregated summary
        from BatchJobResult if available.
        """
        from app.models import BatchJob, BatchJobResult as BatchJobResultModel
        from app.models import Detection
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job:
            return None
        
        result: Dict[str, Any] = {
            'job_id': job.id,
            'status': job.status,
            'total_files': job.total_files or 0,
            'processed_files': job.processed_files or 0,
            'failed_files': job.failed_files or 0,
            'image_count': job.image_count or 0,
            'video_count': job.video_count or 0,
            'detection_count': job.detection_count or 0,
            'started_at': job.started_at.isoformat() if job.started_at else None,
            'completed_at': job.completed_at.isoformat() if job.completed_at else None,
        }
        
        # Include aggregated summary from BatchJobResult
        summary_row = db.query(BatchJobResultModel).filter(
            BatchJobResultModel.batch_job_id == job_id
        ).first()
        
        if summary_row:
            result['summary'] = summary_row.summary
            result['statistics'] = summary_row.statistics
            result['categories_found'] = summary_row.categories_found
            result['top_detections'] = summary_row.top_detections
        else:
            result['summary'] = None
            result['statistics'] = None
            result['categories_found'] = None
            result['top_detections'] = None
        
        if include_detections:
            detections = db.query(Detection).filter(
                Detection.batch_job_id == job_id
            ).all()
            
            result['detections'] = [d.to_dict() for d in detections]
        
        return result
    
    def list_jobs(
        self,
        db: Session,
        user_id: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """
        List batch jobs with optional filtering.
        
        Args:
            db: Database session
            user_id: Filter by user
            status: Filter by status
            limit: Max results
            offset: Pagination offset
            
        Returns:
            List of job summaries
        """
        from app.models import BatchJob
        
        query = db.query(BatchJob)
        
        if user_id:
            query = query.filter(BatchJob.created_by == user_id)
        if status:
            query = query.filter(BatchJob.status == status)
        
        jobs = query.order_by(BatchJob.created_at.desc()).limit(limit).offset(offset).all()
        
        return [
            {
                'job_id': job.id,
                'status': job.status,
                'source_type': job.source_type,
                'total_files': job.total_files or 0,
                'processed_files': job.processed_files or 0,
                'failed_files': job.failed_files or 0,
                'progress_percent': job.progress_percent or 0,
                'detection_count': job.detection_count or 0,
                'started_at': job.started_at.isoformat() if job.started_at else None,
                'completed_at': job.completed_at.isoformat() if job.completed_at else None,
                'created_at': job.created_at.isoformat() if job.created_at else None,
            }
            for job in jobs
        ]
    
    async def retry_failed_files(
        self,
        db: Session,
        job_id: str,
        file_ids: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Retry failed files within a batch job.
        
        If file_ids is empty/None, retries ALL failed files.
        Resets their status and reprocesses them in the background.
        """
        from app.models import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job:
            raise ValueError(f"Job {job_id} not found")
        
        if job.status not in (BatchJobStatus.COMPLETED.value, BatchJobStatus.FAILED.value):
            raise ValueError("Can only retry files from completed or failed jobs")
        
        # Get file details from the job
        file_details = job.file_details or []
        failed_files_data = []
        
        for fd in file_details:
            if fd.get('status') != 'failed':
                continue
            if file_ids and fd.get('filename') not in file_ids:
                continue
            failed_files_data.append(fd)
        
        if not failed_files_data:
            return {
                'success': True,
                'job_id': job_id,
                'retrying_files': 0,
                'message': 'No failed files to retry',
            }
        
        # Reset failed file statuses
        for fd in file_details:
            if any(f['filename'] == fd.get('filename') for f in failed_files_data):
                fd['status'] = 'pending'
                fd.pop('error', None)
        
        # Adjust counters
        retrying_count = len(failed_files_data)
        job.file_details = file_details
        job.failed_files = max(0, (job.failed_files or 0) - retrying_count)
        job.status = BatchJobStatus.PROCESSING.value
        job.completed_at = None
        job.error_message = None
        progress_denominator = job.total_files or 1
        job.progress_percent = ((job.processed_files or 0) / progress_denominator) * 100
        db.commit()
        
        _emit_event(job_id, {
            'event': 'job_status',
            'status': 'processing',
            'total_files': job.total_files,
            'processed_files': job.processed_files,
            'failed_files': job.failed_files,
        })
        
        return {
            'success': True,
            'job_id': job_id,
            'retrying_files': retrying_count,
            'message': f'Retrying {retrying_count} failed file(s)',
        }
    
    def cancel_job(self, db: Session, job_id: str) -> bool:
        """
        Cancel a running batch job.
        
        Args:
            db: Database session
            job_id: Batch job ID
            
        Returns:
            True if cancelled, False if not found or already completed
        """
        from app.models import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job or job.status in [BatchJobStatus.COMPLETED.value, BatchJobStatus.FAILED.value]:
            return False
        
        # Cancel based on processing method
        if USE_CELERY and job.celery_task_id:
            # Revoke Celery task
            from workers.celery_app import celery_app
            celery_app.control.revoke(job.celery_task_id, terminate=True)
            print(f"[Celery] Revoked task {job.celery_task_id} for job {job_id}")
        else:
            # Cancel in-memory asyncio task
            self._job_queue.cancel_job(job_id)
        
        # Update database
        job.status = BatchJobStatus.CANCELLED.value
        job.completed_at = datetime.utcnow()
        db.commit()
        
        return True
    
    # Legacy methods for backward compatibility
    async def process_storage_batch(
        self,
        db: Session,
        storage_config_id: str,
        path: str = '',
        extensions: Optional[List[str]] = None,
        max_files: int = 100
    ) -> BatchJobResult:
        """
        Process a batch of files from cloud storage (synchronous for backward compatibility).
        """
        mission_id = f"batch-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}"
        
        job_id = await self.submit_s3_import_job(
            db=db,
            storage_config_id=storage_config_id,
            paths=[path],
            mission_id=mission_id,
            extensions=extensions,
            max_files=max_files
        )
        
        # Wait for completion (for backward compatibility)
        while True:
            status = self.get_job_status(db, job_id)
            if status and status.status in [BatchJobStatus.COMPLETED, BatchJobStatus.FAILED, BatchJobStatus.CANCELLED]:
                return status
            await asyncio.sleep(0.5)
    
    async def process_uploaded_batch(
        self,
        db: Session,
        files_data: List[tuple],
        mission_id: str
    ) -> BatchJobResult:
        """
        Process a batch of uploaded files (synchronous for backward compatibility).
        """
        job_id = await self.submit_batch_job(
            db=db,
            files_data=files_data,
            mission_id=mission_id
        )
        
        # Wait for completion (for backward compatibility)
        while True:
            status = self.get_job_status(db, job_id)
            if status and status.status in [BatchJobStatus.COMPLETED, BatchJobStatus.FAILED, BatchJobStatus.CANCELLED]:
                return status
            await asyncio.sleep(0.5)


# Singleton instance
_processor: Optional[BatchProcessor] = None


def get_batch_processor() -> BatchProcessor:
    """Get singleton BatchProcessor instance"""
    global _processor
    if _processor is None:
        _processor = BatchProcessor()
    return _processor
