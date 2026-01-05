-- Migration 001: Create Mangrove Analysis Tables (FIXED)
-- Description: Add tables for mangrove tree detection, health assessment, and historical tracking
-- Date: 2025-01-01
-- Fixed: Proper table creation order to avoid circular foreign key dependencies

-- ============================================================================
-- 1. AREAS TABLE - Geographic monitoring zones
-- Created FIRST, WITHOUT foreign key to mangrove_detections (will add later)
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
    
    -- Baseline data (from first survey)
    baseline_tree_count INT DEFAULT 0,
    baseline_health_score DECIMAL(5,2) DEFAULT 0,
    baseline_canopy_density DECIMAL(5,2) DEFAULT 0,
    baseline_date DATETIME,
    baseline_detection_id VARCHAR(36),  -- NO FK yet
    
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
    
    -- Foreign keys (only to users, NOT to mangrove_detections yet)
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. MANGROVE_DETECTIONS TABLE - Detection results with health assessment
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
-- 3. DISEASE_RECORDS TABLE - Individual disease detection records
-- Created BEFORE bounding_boxes since bounding_boxes references it
-- ============================================================================

CREATE TABLE IF NOT EXISTS disease_records (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    
    -- Disease information
    disease_name VARCHAR(200) NOT NULL,
    disease_type ENUM('fungal', 'bacterial', 'pest', 'environmental', 'unknown') DEFAULT 'unknown',
    severity ENUM('mild', 'moderate', 'severe') DEFAULT 'mild',
    confidence DECIMAL(4,3) NOT NULL,
    
    -- Impact assessment
    affected_area_percentage DECIMAL(5,2) DEFAULT 0,
    symptoms_detected JSON,
    
    -- Treatment and notes
    treatment_recommended TEXT,
    notes TEXT,
    
    -- Metadata
    detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_detection_id (detection_id),
    INDEX idx_disease_name (disease_name),
    INDEX idx_disease_type (disease_type),
    
    -- Foreign keys
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. MANGROOVE_BOUNDING_BOXES TABLE - Bounding boxes for detections
-- Created AFTER disease_records since it references them
-- ============================================================================

CREATE TABLE IF NOT EXISTS mangroove_bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    disease_record_id VARCHAR(36),
    
    -- Box coordinates (normalized 0-1)
    xmin DECIMAL(5,4) NOT NULL,
    ymin DECIMAL(5,4) NOT NULL,
    xmax DECIMAL(5,4) NOT NULL,
    ymax DECIMAL(5,4) NOT NULL,
    
    -- Box details
    label VARCHAR(100),
    confidence DECIMAL(4,3),
    box_type VARCHAR(50),
    
    -- Indexes
    INDEX idx_detection_id (detection_id),
    INDEX idx_disease_record_id (disease_record_id),
    
    -- Foreign keys
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (disease_record_id) REFERENCES disease_records(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. HISTORICAL_COMPARISONS TABLE - Track changes over time
-- ============================================================================

CREATE TABLE IF NOT EXISTS historical_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    current_detection_id VARCHAR(36) NOT NULL,
    previous_detection_id VARCHAR(36) NOT NULL,
    area_id VARCHAR(36),
    
    -- Tree count changes
    tree_count_change INT DEFAULT 0,
    tree_count_change_percent DECIMAL(7,2) DEFAULT 0,
    
    -- Health changes
    health_score_change DECIMAL(7,2) DEFAULT 0,
    health_trend ENUM('improving', 'stable', 'declining') DEFAULT 'stable',
    
    -- Environmental changes
    canopy_density_change DECIMAL(7,2) DEFAULT 0,
    defoliation_change DECIMAL(7,2) DEFAULT 0,
    
    -- Disease changes
    new_diseases JSON,
    resolved_diseases JSON,
    persistent_diseases JSON,
    disease_severity_change VARCHAR(50),
    
    -- Analysis summary
    change_summary TEXT,
    key_changes JSON,
    recommendations TEXT,
    
    -- Alert information
    alert_level ENUM('none', 'info', 'warning', 'critical') DEFAULT 'none',
    alert_message TEXT,
    requires_attention VARCHAR(10) DEFAULT 'false',
    
    -- Metadata
    comparison_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    time_interval_days INT DEFAULT 0,
    comparison_confidence DECIMAL(4,3) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_current_detection (current_detection_id),
    INDEX idx_previous_detection (previous_detection_id),
    INDEX idx_area_id (area_id),
    INDEX idx_comparison_date (comparison_date),
    INDEX idx_alert_level (alert_level),
    
    -- Foreign keys
    FOREIGN KEY (current_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (previous_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. UPDATE LOCATIONS TABLE - Add mangrove detection support
-- ============================================================================

ALTER TABLE locations 
    MODIFY COLUMN detection_id VARCHAR(36) NULL;

-- Add mangrove_detection_id column if not exists
ALTER TABLE locations 
    ADD COLUMN IF NOT EXISTS mangrove_detection_id VARCHAR(36) AFTER detection_id;

-- Add index if not exists (MySQL 5.7 compatible)
CREATE INDEX IF NOT EXISTS idx_mangrove_detection ON locations(mangrove_detection_id);

-- Add foreign key constraint (drop first if exists to avoid duplicates)
SET @fk_exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
                  WHERE CONSTRAINT_NAME = 'fk_location_mangrove_detection' 
                  AND TABLE_SCHEMA = DATABASE());

SET @sql := IF(@fk_exists = 0, 
               'ALTER TABLE locations ADD CONSTRAINT fk_location_mangrove_detection FOREIGN KEY (mangrove_detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE',
               'SELECT "FK already exists" AS Info');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================================
-- 7. ADD FOREIGN KEY FROM AREAS TO MANGROVE_DETECTIONS
-- Now that mangrove_detections exists, we can add the circular FK
-- ============================================================================

SET @fk_exists := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
                  WHERE CONSTRAINT_NAME = 'fk_area_baseline_detection' 
                  AND TABLE_SCHEMA = DATABASE());

SET @sql := IF(@fk_exists = 0,
               'ALTER TABLE areas ADD CONSTRAINT fk_area_baseline_detection FOREIGN KEY (baseline_detection_id) REFERENCES mangrove_detections(id) ON DELETE SET NULL',
               'SELECT "FK already exists" AS Info');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Verify tables created
SELECT 'Migration 001 Complete: Mangrove Analysis Tables Created' AS Status;

-- Count new tables
SELECT 
    CONCAT('Created ', COUNT(*), ' new tables') as Summary
FROM information_schema.tables 
WHERE table_schema = DATABASE() 
  AND table_name IN ('areas', 'mangrove_detections', 'disease_records', 'mangroove_bounding_boxes', 'historical_comparisons');


