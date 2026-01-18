-- Migration: Add Environment Analysis Tables
-- Description: Adds tables for comprehensive environment analysis and comparison data
-- Date: 2025-01-27

-- ============================================================================
-- 1. ENVIRONMENT_ANALYSES TABLE - Comprehensive environment analysis results
-- ============================================================================

CREATE TABLE IF NOT EXISTS environment_analyses (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    detection_id VARCHAR(36),
    
    -- Scene Analysis
    scene_summary TEXT NOT NULL,
    ecological_assessment TEXT,
    confidence DECIMAL(4,3) NOT NULL DEFAULT 0.0,
    
    -- Primary Objects (JSON)
    primary_objects JSON,
    
    -- Environment Data (JSON)
    environment JSON,
    
    -- Notable Features (JSON array)
    notable_features JSON,
    
    -- Ecosystem Health
    ecosystem_health_score DECIMAL(5,2),
    ecosystem_threats JSON,
    ecosystem_positive_indicators JSON,
    
    -- Human Impact
    human_impact_presence BOOLEAN DEFAULT FALSE,
    human_impact_types JSON,
    human_impact_severity VARCHAR(20),
    
    -- Metadata
    source_file VARCHAR(255),
    storage_source VARCHAR(50),
    storage_file_path VARCHAR(500),
    frame_number INT,
    analysis_mode VARCHAR(10),
    sensitivity VARCHAR(10),
    
    -- Timestamps
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    
    -- Indexes
    INDEX idx_mission_id (mission_id),
    INDEX idx_detection_id (detection_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_confidence (confidence),
    INDEX idx_ecosystem_health_score (ecosystem_health_score),
    INDEX idx_storage_source (storage_source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. ENVIRONMENT_COMPARISONS TABLE - Comparison results between two analyses
-- ============================================================================

CREATE TABLE IF NOT EXISTS environment_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36),
    
    -- References to analyses being compared
    analysis1_id VARCHAR(36) NOT NULL,
    analysis2_id VARCHAR(36) NOT NULL,
    
    -- Comparison Labels
    label1 VARCHAR(100) DEFAULT 'Before',
    label2 VARCHAR(100) DEFAULT 'After',
    
    -- Comparison Results (JSON)
    changes JSON,
    summary TEXT,
    overall_change_score DECIMAL(4,3),
    change_categories JSON,
    
    -- Metadata
    source_file1 VARCHAR(255),
    source_file2 VARCHAR(255),
    
    -- Timestamps
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (analysis1_id) REFERENCES environment_analyses(id) ON DELETE CASCADE,
    FOREIGN KEY (analysis2_id) REFERENCES environment_analyses(id) ON DELETE CASCADE,
    
    -- Indexes
    INDEX idx_mission_id (mission_id),
    INDEX idx_analysis1_id (analysis1_id),
    INDEX idx_analysis2_id (analysis2_id),
    INDEX idx_created_at (created_at),
    INDEX idx_overall_change_score (overall_change_score)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. Enhance existing detections table to support environment data
-- ============================================================================

-- Add columns to detections table (MySQL doesn't support IF NOT EXISTS for ALTER TABLE)
-- Using stored procedure to safely add columns only if they don't exist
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

-- Add indexes for storage queries (using stored procedure)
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

-- ============================================================================
-- 4. Create view for analysis summary
-- ============================================================================

CREATE OR REPLACE VIEW environment_analysis_summary AS
SELECT 
    ea.id,
    ea.mission_id,
    ea.scene_summary,
    ea.confidence,
    ea.ecosystem_health_score,
    ea.human_impact_presence,
    ea.human_impact_severity,
    ea.source_file,
    ea.storage_source,
    ea.timestamp,
    m.name as mission_name,
    m.status as mission_status,
    COUNT(DISTINCT bb.id) as bounding_box_count
FROM environment_analyses ea
LEFT JOIN missions m ON ea.mission_id = m.id
LEFT JOIN detections d ON ea.detection_id = d.id
LEFT JOIN bounding_boxes bb ON d.id = bb.detection_id
GROUP BY ea.id, ea.mission_id, ea.scene_summary, ea.confidence, 
         ea.ecosystem_health_score, ea.human_impact_presence, 
         ea.human_impact_severity, ea.source_file, ea.storage_source, 
         ea.timestamp, m.name, m.status;
