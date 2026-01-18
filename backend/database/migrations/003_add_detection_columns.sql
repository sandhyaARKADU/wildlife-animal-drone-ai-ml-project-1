-- Migration: Add columns to detections table
-- Description: Adds storage and analysis metadata columns to detections table
-- Date: 2025-01-27
-- Note: Run this separately if the main migration fails on ALTER TABLE

-- This script uses a stored procedure to safely add columns only if they don't exist

DELIMITER $$

DROP PROCEDURE IF EXISTS add_detection_columns$$
CREATE PROCEDURE add_detection_columns()
BEGIN
    DECLARE column_count INT;
    
    -- Check and add storage_source column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'storage_source';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN storage_source VARCHAR(50) AFTER source_file;
    END IF;
    
    -- Check and add storage_file_path column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'storage_file_path';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN storage_file_path VARCHAR(500) AFTER storage_source;
    END IF;
    
    -- Check and add analysis_mode column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'analysis_mode';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN analysis_mode VARCHAR(10) AFTER storage_file_path;
    END IF;
    
    -- Check and add sensitivity column
    SELECT COUNT(*) INTO column_count
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND COLUMN_NAME = 'sensitivity';
    
    IF column_count = 0 THEN
        ALTER TABLE detections ADD COLUMN sensitivity VARCHAR(10) AFTER analysis_mode;
    END IF;
END$$

DELIMITER ;

-- Execute the procedure
CALL add_detection_columns();

-- Drop the procedure
DROP PROCEDURE IF EXISTS add_detection_columns;

-- Add indexes using stored procedure
DELIMITER $$

DROP PROCEDURE IF EXISTS add_detection_indexes$$
CREATE PROCEDURE add_detection_indexes()
BEGIN
    DECLARE index_count INT;
    
    -- Check and create idx_detections_storage_source
    SELECT COUNT(*) INTO index_count
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND INDEX_NAME = 'idx_detections_storage_source';
    
    IF index_count = 0 THEN
        CREATE INDEX idx_detections_storage_source ON detections(storage_source);
    END IF;
    
    -- Check and create idx_detections_storage_file_path
    SELECT COUNT(*) INTO index_count
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = 'detections' 
    AND INDEX_NAME = 'idx_detections_storage_file_path';
    
    IF index_count = 0 THEN
        CREATE INDEX idx_detections_storage_file_path ON detections(storage_file_path);
    END IF;
END$$

DELIMITER ;

-- Execute the index procedure
CALL add_detection_indexes();

-- Drop the procedure
DROP PROCEDURE IF EXISTS add_detection_indexes;
