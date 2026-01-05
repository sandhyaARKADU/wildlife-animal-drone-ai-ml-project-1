-- Migration 002: Create Plantation Growth Tracking Tables (SIMPLE VERSION)
-- Description: Add tables for tracking mangrove plantation projects and growth over time
-- Date: 2025-01-01
-- Fixed: MySQL 5.7/8.0 compatible (no complex subqueries in views)

-- ============================================================================
-- 1. PLANTATION_PROJECTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS plantation_projects (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    area_id VARCHAR(36) NOT NULL,
    
    -- Project Information
    name VARCHAR(255) NOT NULL,
    description TEXT,
    project_type VARCHAR(50) DEFAULT 'restoration',
    
    -- Plantation Details
    plantation_date DATE NOT NULL,
    species_planted JSON,
    total_saplings_planted INT DEFAULT 0,
    planting_density_per_sqm DECIMAL(6,2),
    planting_area_sqm DECIMAL(10,2),
    
    -- Monitoring Schedule
    monitoring_frequency VARCHAR(50) DEFAULT 'monthly',
    next_monitoring_date DATE,
    last_monitoring_date DATE,
    
    -- Initial Measurements
    initial_average_height_cm DECIMAL(6,2),
    initial_survival_rate DECIMAL(5,2) DEFAULT 100,
    
    -- Current Status
    current_survival_count INT,
    current_survival_rate DECIMAL(5,2),
    current_average_height_cm DECIMAL(7,2),
    current_average_canopy_diameter_cm DECIMAL(7,2),
    
    -- Growth Metrics
    total_growth_cm DECIMAL(7,2) DEFAULT 0,
    average_growth_rate_cm_per_month DECIMAL(6,2),
    health_score DECIMAL(5,2),
    
    -- Project Status
    status VARCHAR(50) DEFAULT 'active',
    completion_percentage DECIMAL(5,2) DEFAULT 0,
    
    -- Goals and Targets
    target_survival_rate DECIMAL(5,2) DEFAULT 75,
    target_height_cm DECIMAL(7,2),
    target_completion_months INT DEFAULT 24,
    
    -- Metadata
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at DATETIME,
    
    -- Additional Info
    funding_source VARCHAR(200),
    project_partners JSON,
    notes TEXT,
    
    -- Indexes
    INDEX idx_user_id (user_id),
    INDEX idx_area_id (area_id),
    INDEX idx_name (name),
    INDEX idx_plantation_date (plantation_date),
    INDEX idx_next_monitoring (next_monitoring_date),
    INDEX idx_status (status),
    
    -- Foreign Keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. GROWTH_RECORDS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS growth_records (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL,
    detection_id VARCHAR(36),
    
    -- Monitoring Details
    monitoring_date DATE NOT NULL,
    days_since_plantation INT DEFAULT 0,
    monitoring_round INT DEFAULT 1,
    
    -- Survival Metrics
    surviving_trees INT NOT NULL,
    survival_rate DECIMAL(5,2) NOT NULL,
    mortality_count INT DEFAULT 0,
    mortality_rate DECIMAL(5,2) DEFAULT 0,
    
    -- Growth Measurements
    average_height_cm DECIMAL(7,2) NOT NULL,
    min_height_cm DECIMAL(7,2),
    max_height_cm DECIMAL(7,2),
    average_canopy_diameter_cm DECIMAL(7,2),
    average_stem_diameter_mm DECIMAL(6,2),
    
    -- Growth Since Previous
    height_growth_since_last_cm DECIMAL(6,2),
    growth_rate_cm_per_day DECIMAL(6,3),
    canopy_growth_since_last_cm DECIMAL(6,2),
    
    -- Health Assessment
    health_score DECIMAL(5,2) NOT NULL,
    health_status VARCHAR(50),
    leaf_color_quality VARCHAR(50),
    
    -- Environmental Conditions
    weather_condition VARCHAR(100),
    water_level VARCHAR(50),
    soil_condition VARCHAR(100),
    pest_presence VARCHAR(10) DEFAULT 'false',
    disease_presence VARCHAR(10) DEFAULT 'false',
    
    -- Issues and Observations
    issues_detected JSON,
    observations TEXT,
    recommendations TEXT,
    
    -- Quality Metrics
    measurement_confidence DECIMAL(4,3),
    image_quality VARCHAR(50),
    weather_impact VARCHAR(50),
    
    -- Metadata
    recorded_by VARCHAR(100),
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_project_id (project_id),
    INDEX idx_detection_id (detection_id),
    INDEX idx_monitoring_date (monitoring_date),
    INDEX idx_monitoring_round (monitoring_round),
    
    -- Foreign Keys
    FOREIGN KEY (project_id) REFERENCES plantation_projects(id) ON DELETE CASCADE,
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

SELECT 'Migration 002 Complete: Plantation Growth Tracking Tables Created' AS Status;

-- Verify tables created
SELECT 
    TABLE_NAME, 
    TABLE_ROWS,
    CREATE_TIME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('plantation_projects', 'growth_records')
ORDER BY TABLE_NAME;

