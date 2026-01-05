-- Migration 001: Create Mangrove Analysis Tables (SIMPLE VERSION)
-- Description: Add tables for mangrove tree detection, health assessment, and historical tracking
-- Date: 2025-01-01
-- Fixed: Proper table creation order, MySQL 5.7/8.0 compatible

-- ============================================================================
-- 1. AREAS TABLE - Geographic monitoring zones
-- ============================================================================

CREATE TABLE IF NOT EXISTS areas (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    area_type VARCHAR(50) DEFAULT 'monitoring_zone',
    
    -- Geographic bounds
    center_latitude DECIMAL(10,7) NOT NULL,
    center_longitude DECIMAL(10,7) NOT NULL,
    radius_meters DECIMAL(10,2),
    polygon_coordinates JSON,
    
    -- Baseline data
    baseline_tree_count INT DEFAULT 0,
    baseline_health_score DECIMAL(5,2) DEFAULT 0,
    baseline_canopy_density DECIMAL(5,2) DEFAULT 0,
    baseline_date DATETIME,
    baseline_detection_id VARCHAR(36),
    
    -- Tracking metadata
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_surveyed DATETIME,
    survey_count INT DEFAULT 0,
    
    -- Status
    active VARCHAR(10) DEFAULT 'true',
    alert_enabled VARCHAR(10) DEFAULT 'true',
    
    -- Indexes
    INDEX idx_user_id (user_id),
    INDEX idx_name (name),
    INDEX idx_coordinates (center_latitude, center_longitude),
    
    -- Foreign keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. MANGROVE_DETECTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS mangrove_detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    area_id VARCHAR(36),
    
    -- Detection details
    tree_count INT DEFAULT 0,
    canopy_density DECIMAL(5,2) DEFAULT 0,
    confidence DECIMAL(4,3) NOT NULL,
    
    -- Health assessment
    health_status ENUM('healthy', 'stressed', 'declining', 'dead') DEFAULT 'healthy',
    health_score DECIMAL(5,2) DEFAULT 100,
    
    -- Disease detection
    diseases_detected JSON,
    disease_severity ENUM('none', 'mild', 'moderate', 'severe') DEFAULT 'none',
    
    -- Environmental assessment
    leaf_color_distribution JSON,
    defoliation_percentage DECIMAL(5,2) DEFAULT 0,
    water_level VARCHAR(50),
    human_impact_detected JSON,
    storm_damage JSON,
    
    -- Metadata
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    frame_number INT,
    source_file VARCHAR(255),
    thumbnail_path VARCHAR(500),
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_mission_id (mission_id),
    INDEX idx_area_id (area_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_health_status (health_status),
    
    -- Foreign keys
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. DISEASE_RECORDS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS disease_records (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    disease_name VARCHAR(200) NOT NULL,
    disease_type ENUM('fungal', 'bacterial', 'pest', 'environmental', 'unknown') DEFAULT 'unknown',
    severity ENUM('mild', 'moderate', 'severe') DEFAULT 'mild',
    confidence DECIMAL(4,3) NOT NULL,
    affected_area_percentage DECIMAL(5,2) DEFAULT 0,
    symptoms_detected JSON,
    treatment_recommended TEXT,
    notes TEXT,
    detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_detection_id (detection_id),
    INDEX idx_disease_name (disease_name),
    INDEX idx_disease_type (disease_type),
    
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. MANGROOVE_BOUNDING_BOXES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS mangroove_bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    disease_record_id VARCHAR(36),
    xmin DECIMAL(5,4) NOT NULL,
    ymin DECIMAL(5,4) NOT NULL,
    xmax DECIMAL(5,4) NOT NULL,
    ymax DECIMAL(5,4) NOT NULL,
    label VARCHAR(100),
    confidence DECIMAL(4,3),
    box_type VARCHAR(50),
    
    INDEX idx_detection_id (detection_id),
    INDEX idx_disease_record_id (disease_record_id),
    
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (disease_record_id) REFERENCES disease_records(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. HISTORICAL_COMPARISONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS historical_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    current_detection_id VARCHAR(36) NOT NULL,
    previous_detection_id VARCHAR(36) NOT NULL,
    area_id VARCHAR(36),
    tree_count_change INT DEFAULT 0,
    tree_count_change_percent DECIMAL(7,2) DEFAULT 0,
    health_score_change DECIMAL(7,2) DEFAULT 0,
    health_trend ENUM('improving', 'stable', 'declining') DEFAULT 'stable',
    canopy_density_change DECIMAL(7,2) DEFAULT 0,
    defoliation_change DECIMAL(7,2) DEFAULT 0,
    new_diseases JSON,
    resolved_diseases JSON,
    persistent_diseases JSON,
    disease_severity_change VARCHAR(50),
    change_summary TEXT,
    key_changes JSON,
    recommendations TEXT,
    alert_level ENUM('none', 'info', 'warning', 'critical') DEFAULT 'none',
    alert_message TEXT,
    requires_attention VARCHAR(10) DEFAULT 'false',
    comparison_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    time_interval_days INT DEFAULT 0,
    comparison_confidence DECIMAL(4,3) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_current_detection (current_detection_id),
    INDEX idx_previous_detection (previous_detection_id),
    INDEX idx_area_id (area_id),
    INDEX idx_comparison_date (comparison_date),
    INDEX idx_alert_level (alert_level),
    
    FOREIGN KEY (current_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (previous_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. UPDATE LOCATIONS TABLE - Add mangrove support
-- ============================================================================

-- Check if column exists before adding
SET @col_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS 
                   WHERE TABLE_SCHEMA = DATABASE() 
                   AND TABLE_NAME = 'locations' 
                   AND COLUMN_NAME = 'mangrove_detection_id');

-- Modify detection_id to allow NULL
ALTER TABLE locations MODIFY COLUMN detection_id VARCHAR(36) NULL;

-- Add mangrove_detection_id if it doesn't exist
SET @sql := IF(@col_exists = 0,
               'ALTER TABLE locations ADD COLUMN mangrove_detection_id VARCHAR(36) AFTER detection_id',
               'SELECT "Column already exists" AS Info');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add index
SET @idx_exists := (SELECT COUNT(*) FROM information_schema.STATISTICS 
                   WHERE TABLE_SCHEMA = DATABASE() 
                   AND TABLE_NAME = 'locations' 
                   AND INDEX_NAME = 'idx_mangrove_detection');

SET @sql := IF(@idx_exists = 0,
               'CREATE INDEX idx_mangrove_detection ON locations(mangrove_detection_id)',
               'SELECT "Index already exists" AS Info');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add foreign key
SET @fk_exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
                  WHERE CONSTRAINT_NAME = 'fk_location_mangrove' 
                  AND TABLE_SCHEMA = DATABASE());

SET @sql := IF(@fk_exists = 0,
               'ALTER TABLE locations ADD CONSTRAINT fk_location_mangrove FOREIGN KEY (mangrove_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE',
               'SELECT "FK already exists" AS Info');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================================
-- 7. ADD CIRCULAR FK FROM AREAS TO MANGROVE_DETECTIONS
-- ============================================================================

SET @fk_exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
                  WHERE CONSTRAINT_NAME = 'fk_area_baseline' 
                  AND TABLE_SCHEMA = DATABASE());

SET @sql := IF(@fk_exists = 0,
               'ALTER TABLE areas ADD CONSTRAINT fk_area_baseline FOREIGN KEY (baseline_detection_id) REFERENCES mangrove_detections(id) ON DELETE SET NULL',
               'SELECT "FK already exists" AS Info');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

SELECT 'Migration 001 Complete: Mangrove Analysis Tables Created' AS Status;

-- Show created tables
SELECT TABLE_NAME, TABLE_ROWS, CREATE_TIME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('areas', 'mangrove_detections', 'disease_records', 'mangroove_bounding_boxes', 'historical_comparisons')
ORDER BY TABLE_NAME;

