"""
Storage Poller - Polls cloud storage for new files to process
"""
import asyncio
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Set
from dataclasses import dataclass

from sqlalchemy.orm import Session


@dataclass
class PollResult:
    """Result of a storage poll"""
    storage_config_id: str
    provider: str
    new_files_count: int
    processed_count: int
    errors: List[Dict]
    poll_time: datetime


class StoragePoller:
    """
    Polls configured cloud storage sources for new files.
    Tracks processed files to avoid duplicate processing.
    """
    
    # Supported file extensions
    SUPPORTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'avi', 'mov']
    
    def __init__(self):
        self._processed_files: Dict[str, Set[str]] = {}  # config_id -> set of file_ids
        self._last_poll: Dict[str, datetime] = {}  # config_id -> last poll time
        self._batch_processor = None
    
    @property
    def batch_processor(self):
        """Lazy load batch processor"""
        if self._batch_processor is None:
            from app.services.batch.processor import BatchProcessor
            self._batch_processor = BatchProcessor()
        return self._batch_processor
    
    async def poll_storage(
        self,
        db: Session,
        storage_config_id: str,
        path: str = '',
        max_files: int = 50,
        only_new: bool = True
    ) -> PollResult:
        """
        Poll a storage source for new files and process them.
        
        Args:
            db: Database session
            storage_config_id: Storage configuration ID
            path: Path/prefix to poll
            max_files: Maximum files to process per poll
            only_new: Only process new files (not seen before)
            
        Returns:
            PollResult with processing summary
        """
        from app.models.storage_config import StorageConfig
        
        poll_time = datetime.utcnow()
        errors = []
        
        # Get storage config
        storage_config = db.query(StorageConfig).filter(
            StorageConfig.id == storage_config_id
        ).first()
        
        if not storage_config:
            return PollResult(
                storage_config_id=storage_config_id,
                provider='unknown',
                new_files_count=0,
                processed_count=0,
                errors=[{'error': f'Storage config {storage_config_id} not found'}],
                poll_time=poll_time
            )
        
        try:
            # Initialize storage service
            from app.services.storage_service import StorageFactory
            storage_service = StorageFactory.create(
                storage_config.provider,
                storage_config.get_config()
            )
            
            # List files
            files = storage_service.list_files(path, self.SUPPORTED_EXTENSIONS)
            
            # Initialize tracking for this config
            if storage_config_id not in self._processed_files:
                self._processed_files[storage_config_id] = set()
            
            # Filter to new files only if requested
            if only_new:
                new_files = [
                    f for f in files 
                    if f.id not in self._processed_files[storage_config_id]
                ]
            else:
                new_files = files
            
            # Limit to max_files
            files_to_process = new_files[:max_files]
            
            # Process files
            processed_count = 0
            for file_info in files_to_process:
                try:
                    # Download file
                    file_data = storage_service.download_file(file_info.id)
                    
                    # Analyze using orchestrator
                    result = self.batch_processor.orchestrator.analyze(file_data)
                    
                    # Mark as processed
                    self._processed_files[storage_config_id].add(file_info.id)
                    processed_count += 1
                    
                    # TODO: Save detection to database
                    
                except Exception as e:
                    errors.append({
                        'file_id': file_info.id,
                        'file_name': file_info.name,
                        'error': str(e)
                    })
            
            # Update last poll time
            self._last_poll[storage_config_id] = poll_time
            
            return PollResult(
                storage_config_id=storage_config_id,
                provider=storage_config.provider,
                new_files_count=len(files_to_process),
                processed_count=processed_count,
                errors=errors,
                poll_time=poll_time
            )
            
        except Exception as e:
            return PollResult(
                storage_config_id=storage_config_id,
                provider=storage_config.provider if storage_config else 'unknown',
                new_files_count=0,
                processed_count=0,
                errors=[{'error': str(e)}],
                poll_time=poll_time
            )
    
    async def poll_all_active_storages(
        self,
        db: Session,
        max_files_per_storage: int = 20
    ) -> List[PollResult]:
        """
        Poll all active storage configurations.
        
        Args:
            db: Database session
            max_files_per_storage: Max files to process per storage
            
        Returns:
            List of PollResult for each storage
        """
        from app.models.storage_config import StorageConfig
        
        # Get all active storage configs with polling enabled
        storage_configs = db.query(StorageConfig).filter(
            StorageConfig.is_active == True
        ).all()
        
        results = []
        for config in storage_configs:
            # Check if config has auto_poll enabled (stored in settings)
            settings = config.settings or {}
            if not settings.get('auto_poll', False):
                continue
            
            # Get poll path from settings
            poll_path = settings.get('poll_path', '')
            
            result = await self.poll_storage(
                db=db,
                storage_config_id=config.id,
                path=poll_path,
                max_files=max_files_per_storage,
                only_new=True
            )
            results.append(result)
        
        return results
    
    def get_last_poll_time(self, storage_config_id: str) -> Optional[datetime]:
        """Get the last poll time for a storage config"""
        return self._last_poll.get(storage_config_id)
    
    def get_processed_file_count(self, storage_config_id: str) -> int:
        """Get count of processed files for a storage config"""
        return len(self._processed_files.get(storage_config_id, set()))
    
    def clear_processed_files(self, storage_config_id: str = None):
        """
        Clear processed file tracking.
        
        Args:
            storage_config_id: Specific config to clear, or None for all
        """
        if storage_config_id:
            self._processed_files.pop(storage_config_id, None)
        else:
            self._processed_files.clear()


# Singleton instance
_poller: Optional[StoragePoller] = None


def get_storage_poller() -> StoragePoller:
    """Get singleton StoragePoller instance"""
    global _poller
    if _poller is None:
        _poller = StoragePoller()
    return _poller
