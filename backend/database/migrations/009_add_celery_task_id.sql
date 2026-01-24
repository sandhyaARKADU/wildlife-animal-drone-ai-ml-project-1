-- Migration: Add celery_task_id to batch_jobs table
-- Description: Adds celery_task_id column for tracking Celery task IDs for job cancellation

-- Add celery_task_id column if it doesn't exist
ALTER TABLE batch_jobs ADD COLUMN IF NOT EXISTS celery_task_id VARCHAR(255) NULL;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_batch_jobs_celery_task_id ON batch_jobs(celery_task_id);

-- Also add a reports directory reference if needed
-- This can be used to store generated report paths
ALTER TABLE batch_jobs ADD COLUMN IF NOT EXISTS report_path VARCHAR(1000) NULL;
