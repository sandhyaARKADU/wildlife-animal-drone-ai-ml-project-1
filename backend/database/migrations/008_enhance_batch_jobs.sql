-- Migration: 008_enhance_batch_jobs
-- Description: Enhance batch_jobs table for async processing with progress tracking
-- Date: 2026-01-21

-- Add progress tracking columns to batch_jobs
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'progress_percent'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN progress_percent FLOAT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add current_file column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'current_file'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN current_file VARCHAR(500) NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add file_details JSON column for per-file status tracking
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'file_details'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN file_details JSON NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add source_type column (local_upload, s3_import, azure_import, etc.)
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'source_type'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN source_type VARCHAR(50) DEFAULT ''local_upload''', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add video processing tracking columns
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'video_count'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN video_count INT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'video_frames_total'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN video_frames_total INT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'video_frames_processed'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN video_frames_processed INT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add image count column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'image_count'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN image_count INT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add detection_count column (total detections found)
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'detection_count'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN detection_count INT DEFAULT 0', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add storage_path column for S3/cloud imports
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'storage_path'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN storage_path VARCHAR(1000) NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add analysis_options JSON column
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'analysis_options'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN analysis_options JSON NULL', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add updated_at column for tracking last update time
SET @column_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND COLUMN_NAME = 'updated_at'
);
SET @sql = IF(@column_exists = 0, 
    'ALTER TABLE batch_jobs ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Create index on status and updated_at for efficient polling
SET @index_exists = (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'batch_jobs' 
    AND INDEX_NAME = 'idx_batch_jobs_status_updated'
);
SET @sql = IF(@index_exists = 0, 
    'CREATE INDEX idx_batch_jobs_status_updated ON batch_jobs(status, updated_at)', 
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Create batch_job_files table for per-file tracking
CREATE TABLE IF NOT EXISTS batch_job_files (
    id VARCHAR(36) PRIMARY KEY,
    batch_job_id VARCHAR(36) NOT NULL,
    filename VARCHAR(500) NOT NULL,
    file_path VARCHAR(1000),
    file_type VARCHAR(20) DEFAULT 'image',  -- 'image' or 'video'
    file_size BIGINT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending',  -- pending, processing, completed, failed
    progress_percent FLOAT DEFAULT 0,
    detection_id VARCHAR(36),  -- Link to detection result
    frame_count INT DEFAULT 0,  -- For videos: number of frames extracted
    frames_analyzed INT DEFAULT 0,  -- For videos: frames analyzed
    error_message TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_batch_job_files_job (batch_job_id),
    INDEX idx_batch_job_files_status (status),
    
    FOREIGN KEY (batch_job_id) REFERENCES batch_jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create batch_job_results table for aggregated results
CREATE TABLE IF NOT EXISTS batch_job_results (
    id VARCHAR(36) PRIMARY KEY,
    batch_job_id VARCHAR(36) NOT NULL,
    summary JSON,  -- Aggregated summary (species counts, object counts, etc.)
    statistics JSON,  -- Processing statistics (time, memory, etc.)
    categories_found JSON,  -- List of unique categories detected
    top_detections JSON,  -- Top detections by confidence
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_batch_job_results_job (batch_job_id),
    
    FOREIGN KEY (batch_job_id) REFERENCES batch_jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
