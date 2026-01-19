"""
Batch Processor - Handles batch analysis of multiple images/videos
Supports processing from cloud storage sources
"""
import uuid
import asyncio
from datetime import datetime
from typing import Optional, List, Dict, Any
from dataclasses import dataclass
from enum import Enum

from sqlalchemy.orm import Session


class BatchJobStatus(Enum):
    """Batch job status"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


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


class BatchProcessor:
    """
    Processes batches of images/videos for analysis.
    Integrates with storage providers and the analysis orchestrator.
    """
    
    # Supported image extensions
    IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'}
    VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
    
    def __init__(self):
        self._orchestrator = None
        self._storage_factory = None
    
    @property
    def orchestrator(self):
        """Lazy load analysis orchestrator"""
        if self._orchestrator is None:
            from app.core.analysis_orchestrator import AnalysisOrchestrator
            self._orchestrator = AnalysisOrchestrator()
        return self._orchestrator
    
    def get_storage_service(self, provider: str, config: dict):
        """Get storage service instance"""
        from app.services.storage_service import StorageFactory
        return StorageFactory.create(provider, config)
    
    async def process_storage_batch(
        self,
        db: Session,
        storage_config_id: str,
        path: str = '',
        extensions: Optional[List[str]] = None,
        max_files: int = 100
    ) -> BatchJobResult:
        """
        Process a batch of files from cloud storage.
        
        Args:
            db: Database session
            storage_config_id: ID of the storage configuration
            path: Path/prefix to scan in storage
            extensions: File extensions to include (default: images)
            max_files: Maximum files to process in this batch
            
        Returns:
            BatchJobResult with processing results
        """
        from app.models.storage_config import StorageConfig
        from app.models.batch_job import BatchJob
        
        job_id = str(uuid.uuid4())
        started_at = datetime.utcnow()
        
        # Get storage config
        storage_config = db.query(StorageConfig).filter(
            StorageConfig.id == storage_config_id
        ).first()
        
        if not storage_config:
            return BatchJobResult(
                job_id=job_id,
                status=BatchJobStatus.FAILED,
                total_files=0,
                processed_files=0,
                failed_files=0,
                detections=[],
                errors=[{'error': f'Storage config {storage_config_id} not found'}],
                started_at=started_at,
                completed_at=datetime.utcnow(),
                duration_seconds=0
            )
        
        # Create batch job record
        batch_job = BatchJob(
            id=job_id,
            storage_config_id=storage_config_id,
            status=BatchJobStatus.PROCESSING.value,
            started_at=started_at
        )
        db.add(batch_job)
        db.commit()
        
        try:
            # Initialize storage service
            storage_service = self.get_storage_service(
                storage_config.provider,
                storage_config.get_config()
            )
            
            # List files
            extensions = extensions or list(self.IMAGE_EXTENSIONS)
            files = storage_service.list_files(path, extensions)[:max_files]
            
            batch_job.total_files = len(files)
            db.commit()
            
            # Process files
            detections = []
            errors = []
            
            for file_info in files:
                try:
                    # Download file
                    file_data = storage_service.download_file(file_info.id)
                    
                    # Analyze
                    result = self.orchestrator.analyze(file_data)
                    
                    detections.append({
                        'file_id': file_info.id,
                        'file_name': file_info.name,
                        'detection': result.to_dict()
                    })
                    
                    batch_job.processed_files += 1
                    
                except Exception as e:
                    errors.append({
                        'file_id': file_info.id,
                        'file_name': file_info.name,
                        'error': str(e)
                    })
                    batch_job.failed_files += 1
                
                db.commit()
            
            # Complete job
            completed_at = datetime.utcnow()
            batch_job.status = BatchJobStatus.COMPLETED.value
            batch_job.completed_at = completed_at
            db.commit()
            
            return BatchJobResult(
                job_id=job_id,
                status=BatchJobStatus.COMPLETED,
                total_files=len(files),
                processed_files=batch_job.processed_files,
                failed_files=batch_job.failed_files,
                detections=detections,
                errors=errors,
                started_at=started_at,
                completed_at=completed_at,
                duration_seconds=(completed_at - started_at).total_seconds()
            )
            
        except Exception as e:
            batch_job.status = BatchJobStatus.FAILED.value
            batch_job.error_message = str(e)
            batch_job.completed_at = datetime.utcnow()
            db.commit()
            
            return BatchJobResult(
                job_id=job_id,
                status=BatchJobStatus.FAILED,
                total_files=batch_job.total_files,
                processed_files=batch_job.processed_files,
                failed_files=batch_job.failed_files,
                detections=[],
                errors=[{'error': str(e)}],
                started_at=started_at,
                completed_at=datetime.utcnow(),
                duration_seconds=(datetime.utcnow() - started_at).total_seconds()
            )
    
    async def process_uploaded_batch(
        self,
        db: Session,
        files_data: List[tuple],  # List of (filename, bytes)
        mission_id: str
    ) -> BatchJobResult:
        """
        Process a batch of uploaded files.
        
        Args:
            db: Database session
            files_data: List of (filename, file_bytes) tuples
            mission_id: Mission ID to associate detections with
            
        Returns:
            BatchJobResult with processing results
        """
        from app.models.mission import Mission
        from app.models.detection import Detection
        
        job_id = str(uuid.uuid4())
        started_at = datetime.utcnow()
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if not mission:
            mission = Mission(
                id=mission_id,
                user_id='guest-user-uuid-0001',
                name=f"Batch Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='batch_upload',
                status='processing'
            )
            db.add(mission)
            db.commit()
        
        detections = []
        errors = []
        
        for filename, file_data in files_data:
            try:
                # Check if it's an image
                ext = filename.split('.')[-1].lower() if '.' in filename else ''
                if ext not in self.IMAGE_EXTENSIONS:
                    continue
                
                # Analyze
                result = self.orchestrator.analyze(file_data)
                
                # Save detection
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
                    source_file=filename,
                    timestamp=datetime.utcnow()
                )
                db.add(detection)
                
                detections.append({
                    'file_name': filename,
                    'detection_id': detection.id,
                    'detection': result.to_dict()
                })
                
            except Exception as e:
                errors.append({
                    'file_name': filename,
                    'error': str(e)
                })
        
        # Update mission
        mission.status = 'completed'
        mission.processed_frames = len(detections)
        mission.completed_at = datetime.utcnow()
        db.commit()
        
        completed_at = datetime.utcnow()
        
        return BatchJobResult(
            job_id=job_id,
            status=BatchJobStatus.COMPLETED if not errors else BatchJobStatus.COMPLETED,
            total_files=len(files_data),
            processed_files=len(detections),
            failed_files=len(errors),
            detections=detections,
            errors=errors,
            started_at=started_at,
            completed_at=completed_at,
            duration_seconds=(completed_at - started_at).total_seconds()
        )
    
    def get_job_status(self, db: Session, job_id: str) -> Optional[BatchJobResult]:
        """
        Get the status of a batch job.
        
        Args:
            db: Database session
            job_id: Batch job ID
            
        Returns:
            BatchJobResult or None if not found
        """
        from app.models.batch_job import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job:
            return None
        
        return BatchJobResult(
            job_id=job.id,
            status=BatchJobStatus(job.status),
            total_files=job.total_files,
            processed_files=job.processed_files,
            failed_files=job.failed_files,
            detections=[],  # Would need to load from detections table
            errors=[{'error': job.error_message}] if job.error_message else [],
            started_at=job.started_at,
            completed_at=job.completed_at,
            duration_seconds=(job.completed_at - job.started_at).total_seconds() if job.completed_at and job.started_at else None
        )
    
    def cancel_job(self, db: Session, job_id: str) -> bool:
        """
        Cancel a running batch job.
        
        Args:
            db: Database session
            job_id: Batch job ID
            
        Returns:
            True if cancelled, False if not found or already completed
        """
        from app.models.batch_job import BatchJob
        
        job = db.query(BatchJob).filter(BatchJob.id == job_id).first()
        if not job or job.status in [BatchJobStatus.COMPLETED.value, BatchJobStatus.FAILED.value]:
            return False
        
        job.status = BatchJobStatus.CANCELLED.value
        job.completed_at = datetime.utcnow()
        db.commit()
        
        return True


# Singleton instance
_processor: Optional[BatchProcessor] = None


def get_batch_processor() -> BatchProcessor:
    """Get singleton BatchProcessor instance"""
    global _processor
    if _processor is None:
        _processor = BatchProcessor()
    return _processor
