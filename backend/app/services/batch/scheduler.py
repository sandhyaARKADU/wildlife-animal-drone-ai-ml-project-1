"""
Batch Scheduler - Schedules and manages batch processing jobs
"""
import asyncio
from datetime import datetime, timedelta
from typing import Optional, Callable, List
from dataclasses import dataclass
import threading


@dataclass
class ScheduledTask:
    """A scheduled task"""
    id: str
    name: str
    interval_seconds: int
    last_run: Optional[datetime]
    next_run: datetime
    is_active: bool
    run_count: int


class BatchScheduler:
    """
    Schedules periodic batch processing tasks.
    Manages polling intervals and job execution.
    """
    
    def __init__(self):
        self._tasks: dict = {}
        self._running = False
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._thread: Optional[threading.Thread] = None
        self._poller = None
    
    @property
    def poller(self):
        """Lazy load storage poller"""
        if self._poller is None:
            from app.services.batch.poller import StoragePoller
            self._poller = StoragePoller()
        return self._poller
    
    def add_polling_task(
        self,
        task_id: str,
        name: str,
        interval_seconds: int = 300  # 5 minutes default
    ) -> ScheduledTask:
        """
        Add a storage polling task.
        
        Args:
            task_id: Unique task ID
            name: Human-readable task name
            interval_seconds: Interval between polls
            
        Returns:
            ScheduledTask object
        """
        task = ScheduledTask(
            id=task_id,
            name=name,
            interval_seconds=interval_seconds,
            last_run=None,
            next_run=datetime.utcnow(),
            is_active=True,
            run_count=0
        )
        self._tasks[task_id] = task
        return task
    
    def remove_task(self, task_id: str) -> bool:
        """Remove a scheduled task"""
        if task_id in self._tasks:
            del self._tasks[task_id]
            return True
        return False
    
    def pause_task(self, task_id: str) -> bool:
        """Pause a scheduled task"""
        if task_id in self._tasks:
            self._tasks[task_id].is_active = False
            return True
        return False
    
    def resume_task(self, task_id: str) -> bool:
        """Resume a paused task"""
        if task_id in self._tasks:
            self._tasks[task_id].is_active = True
            self._tasks[task_id].next_run = datetime.utcnow()
            return True
        return False
    
    def get_task(self, task_id: str) -> Optional[ScheduledTask]:
        """Get a task by ID"""
        return self._tasks.get(task_id)
    
    def list_tasks(self) -> List[ScheduledTask]:
        """List all scheduled tasks"""
        return list(self._tasks.values())
    
    async def run_scheduler(self, db_session_factory: Callable):
        """
        Run the scheduler loop.
        
        Args:
            db_session_factory: Function that returns a database session
        """
        self._running = True
        print("Batch scheduler started")
        
        while self._running:
            now = datetime.utcnow()
            
            for task_id, task in self._tasks.items():
                if not task.is_active:
                    continue
                
                if now >= task.next_run:
                    try:
                        # Create a new database session for this task
                        db = db_session_factory()
                        
                        try:
                            # Run the polling task
                            results = await self.poller.poll_all_active_storages(
                                db=db,
                                max_files_per_storage=20
                            )
                            
                            # Log results
                            for result in results:
                                if result.processed_count > 0:
                                    print(f"Scheduled poll {task.name}: processed {result.processed_count} files from {result.provider}")
                                if result.errors:
                                    print(f"Scheduled poll {task.name}: {len(result.errors)} errors")
                            
                            db.commit()
                            
                        finally:
                            db.close()
                        
                        # Update task
                        task.last_run = now
                        task.next_run = now + timedelta(seconds=task.interval_seconds)
                        task.run_count += 1
                        
                    except Exception as e:
                        print(f"Scheduler error for task {task_id}: {e}")
                        # Still update next_run to prevent rapid retries
                        task.next_run = now + timedelta(seconds=task.interval_seconds)
            
            # Sleep for a bit before checking again
            await asyncio.sleep(10)  # Check every 10 seconds
        
        print("Batch scheduler stopped")
    
    def start(self, db_session_factory: Callable):
        """
        Start the scheduler in a background thread.
        
        Args:
            db_session_factory: Function that returns a database session
        """
        if self._running:
            return
        
        def run_in_thread():
            self._loop = asyncio.new_event_loop()
            asyncio.set_event_loop(self._loop)
            self._loop.run_until_complete(self.run_scheduler(db_session_factory))
        
        self._thread = threading.Thread(target=run_in_thread, daemon=True)
        self._thread.start()
        print("Batch scheduler thread started")
    
    def stop(self):
        """Stop the scheduler"""
        self._running = False
        if self._loop:
            self._loop.call_soon_threadsafe(self._loop.stop)
        if self._thread:
            self._thread.join(timeout=5)
        print("Batch scheduler stopped")
    
    def is_running(self) -> bool:
        """Check if scheduler is running"""
        return self._running


# Singleton instance
_scheduler: Optional[BatchScheduler] = None


def get_batch_scheduler() -> BatchScheduler:
    """Get singleton BatchScheduler instance"""
    global _scheduler
    if _scheduler is None:
        _scheduler = BatchScheduler()
    return _scheduler
