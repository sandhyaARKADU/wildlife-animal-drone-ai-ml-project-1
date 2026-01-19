-- Migration: 007_add_batch_jobs
-- Description: Add batch_jobs table and update detections table for batch processing and decision engine
-- Date: 2026-01-19

-- Create batch_jobs table
CREATE TABLE IF NOT EXISTS batch_jobs (
    id VARCHAR(36) PRIMARY KEY,
    storage_config_id VARCHAR(36),
    mission_id VARCHAR(36),
    job_type VARCHAR(50) DEFAULT 'storage_batch',
    status VARCHAR(20) DEFAULT 'pending',
    total_files INT DEFAULT 0,
    processed_files INT DEFAULT 0,
    failed_files INT DEFAULT 0,
    started_at DATETIME,
    completed_at DATETIME,
    error_message TEXT,
    config_path VARCHAR(500),
    config_extensions VARCHAR(200),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(36),
    
    INDEX idx_batch_jobs_status (status),
    INDEX idx_batch_jobs_storage_config (storage_config_id),
    INDEX idx_batch_jobs_mission (mission_id),
    INDEX idx_batch_jobs_created_at (created_at),
    
    FOREIGN KEY (storage_config_id) REFERENCES storage_configs(id) ON DELETE SET NULL,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add new columns to detections table for decision engine and batch processing
-- Note: These ALTER statements are idempotent (will not fail if columns already exist)

-- Add decision_method column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'decision_method'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE detections ADD COLUMN decision_method VARCHAR(20) NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add image_complexity column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'image_complexity'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE detections ADD COLUMN image_complexity FLOAT NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add batch_job_id column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'batch_job_id'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE detections ADD COLUMN batch_job_id VARCHAR(36) NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add index on batch_job_id
SET @index_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND INDEX_NAME = 'idx_detections_batch_job'
);
SET @sql = IF(@index_exists = 0, 
    'CREATE INDEX idx_detections_batch_job ON detections(batch_job_id)', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add foreign key constraint for batch_job_id
-- First check if constraint exists
SET @constraint_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND CONSTRAINT_NAME = 'fk_detections_batch_job'
);
SET @sql = IF(@constraint_exists = 0, 
    'ALTER TABLE detections ADD CONSTRAINT fk_detections_batch_job FOREIGN KEY (batch_job_id) REFERENCES batch_jobs(id) ON DELETE SET NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Update analysis_mode to include 'hybrid' option
-- This is just documentation, MySQL doesn't enforce string values

-- Add settings column to storage_configs if not exists (for auto_poll settings)
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'storage_configs' 
    AND COLUMN_NAME = 'settings'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE storage_configs ADD COLUMN settings JSON NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
