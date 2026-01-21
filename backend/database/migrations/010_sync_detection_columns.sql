-- Migration: Sync Detection Table with SQLAlchemy Model
-- Version: 010
-- Date: 2026-01-21
-- Description: Adds all missing columns to detections table for comprehensive analysis

USE ecoscan_db;

-- Add all missing columns to detections table
-- Using stored procedure for safe column addition

DELIMITER $$

DROP PROCEDURE IF EXISTS sync_detection_columns$$
CREATE PROCEDURE sync_detection_columns()
BEGIN
    DECLARE column_count INT;
    
    -- Add scene_summary column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'scene_summary';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN scene_summary TEXT NULL;
    END IF;
    
    -- Add ecological_assessment column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'ecological_assessment';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN ecological_assessment TEXT NULL;
    END IF;
    
    -- Add primary_objects column (JSON)
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'primary_objects';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN primary_objects JSON NULL;
    END IF;
    
    -- Add environment column (JSON)
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'environment';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN environment JSON NULL;
    END IF;
    
    -- Add notable_features column (JSON)
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'notable_features';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN notable_features JSON NULL;
    END IF;
    
    -- Add analysis_mode column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'analysis_mode';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN analysis_mode VARCHAR(20) DEFAULT 'llm';
    END IF;
    
    -- Add decision_method column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'decision_method';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN decision_method VARCHAR(20) NULL;
    END IF;
    
    -- Add image_complexity column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'image_complexity';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN image_complexity FLOAT NULL;
    END IF;
    
    -- Add batch_job_id column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'batch_job_id';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN batch_job_id VARCHAR(36) NULL;
        -- Add index for batch_job_id
        CREATE INDEX idx_detections_batch_job_id ON detections(batch_job_id);
    END IF;
    
    -- Add category column to bounding_boxes if missing
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'bounding_boxes' 
    AND COLUMN_NAME = 'category';
    
    IF column_count = 0 THEN
        ALTER TABLE bounding_boxes ADD COLUMN category VARCHAR(50) NULL;
    END IF;
    
END$$

DELIMITER ;

-- Execute the procedure
CALL sync_detection_columns();

-- Drop the procedure
DROP PROCEDURE IF EXISTS sync_detection_columns;

-- Verify the changes
SELECT 'Detection table columns after migration:' AS message;
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'ecoscan_db' 
AND TABLE_NAME = 'detections'
ORDER BY ORDINAL_POSITION;

SELECT 'BoundingBox table columns after migration:' AS message;
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'ecoscan_db' 
AND TABLE_NAME = 'bounding_boxes'
ORDER BY ORDINAL_POSITION;
