"""
Celery Application Configuration
Provides persistent job queue with Redis backend for batch processing
"""
import os
from celery import Celery
from kombu import Exchange, Queue

# Get Redis URL from environment or default to localhost
REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')
REDIS_BACKEND_URL = os.getenv('REDIS_BACKEND_URL', 'redis://localhost:6379/1')

# Create Celery app
celery_app = Celery(
    'ecoscan',
    broker=REDIS_URL,
    backend=REDIS_BACKEND_URL,
    include=[
        'workers.batch_worker',
        'workers.report_worker',
    ]
)

# Celery configuration
celery_app.conf.update(
    # Serialization
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    
    # Time settings
    timezone='UTC',
    enable_utc=True,
    
    # Task execution
    task_track_started=True,
    task_time_limit=3600,  # 1 hour max per task
    task_soft_time_limit=3300,  # Soft limit 55 minutes
    task_acks_late=True,  # Acknowledge task after completion
    task_reject_on_worker_lost=True,
    
    # Result backend settings
    result_expires=86400,  # Results expire after 24 hours
    result_extended=True,  # Store additional task metadata
    
    # Worker settings
    worker_prefetch_multiplier=1,  # Fetch one task at a time for ML workloads
    worker_concurrency=2,  # Limit concurrent tasks for GPU/memory constraints
    worker_max_tasks_per_child=50,  # Restart worker after 50 tasks to free memory
    
    # Task routing
    task_default_queue='default',
    task_queues=(
        Queue('default', Exchange('default'), routing_key='default'),
        Queue('batch', Exchange('batch'), routing_key='batch.#'),
        Queue('reports', Exchange('reports'), routing_key='reports.#'),
        Queue('priority', Exchange('priority'), routing_key='priority.#'),
    ),
    task_routes={
        'workers.batch_worker.*': {'queue': 'batch'},
        'workers.report_worker.*': {'queue': 'reports'},
    },
    
    # Beat scheduler (for periodic tasks)
    beat_schedule={
        'cleanup-old-jobs': {
            'task': 'workers.batch_worker.cleanup_old_jobs',
            'schedule': 3600.0,  # Every hour
        },
    },
)


# Task state update callback
@celery_app.task(bind=True)
def debug_task(self):
    """Debug task for testing Celery connection"""
    print(f'Request: {self.request!r}')
    return {'status': 'ok', 'worker_id': self.request.id}


def get_celery_app():
    """Get the Celery app instance"""
    return celery_app
