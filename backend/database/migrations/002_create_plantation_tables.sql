-- Migration 002: Create Plantation Growth Tracking Tables
-- Description: Add tables for tracking mangrove plantation projects and growth over time
-- Date: 2025-01-01

-- ============================================================================
-- 1. PLANTATION_PROJECTS TABLE - Track plantation/restoration projects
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
-- 2. GROWTH_RECORDS TABLE - Individual growth monitoring records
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
    
    -- Growth Since Previous Monitoring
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
-- 3. CREATE VIEWS FOR EASY QUERYING
-- ============================================================================

-- View: Active Projects Due for Monitoring
CREATE OR REPLACE VIEW v_projects_due_monitoring AS
SELECT 
    pp.*,
    a.name as area_name,
    u.email as user_email,
    DATEDIFF(CURRENT_DATE, pp.plantation_date) as days_since_plantation,
    DATEDIFF(pp.next_monitoring_date, CURRENT_DATE) as days_until_next_monitoring
FROM plantation_projects pp
JOIN areas a ON pp.area_id = a.id
JOIN users u ON pp.user_id = u.id
WHERE pp.status = 'active'
  AND pp.next_monitoring_date IS NOT NULL
  AND pp.next_monitoring_date <= DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY)
ORDER BY pp.next_monitoring_date ASC;

-- View: Latest Growth Records Per Project
CREATE OR REPLACE VIEW v_latest_growth_records AS
SELECT 
    gr.*,
    pp.name as project_name,
    pp.plantation_date,
    pp.target_survival_rate,
    CASE 
        WHEN gr.survival_rate >= pp.target_survival_rate THEN 'meeting_target'
        WHEN gr.survival_rate >= pp.target_survival_rate * 0.8 THEN 'near_target'
        ELSE 'below_target'
    END as survival_status
FROM growth_records gr
JOIN plantation_projects pp ON gr.project_id = pp.id
WHERE gr.id IN (
    SELECT id FROM growth_records gr2
    WHERE gr2.project_id = gr.project_id
    ORDER BY gr2.monitoring_date DESC
    LIMIT 1
);

-- View: Project Summary Statistics
CREATE OR REPLACE VIEW v_project_statistics AS
SELECT 
    pp.id as project_id,
    pp.name,
    pp.plantation_date,
    pp.total_saplings_planted,
    pp.current_survival_count,
    pp.current_survival_rate,
    pp.total_growth_cm,
    pp.average_growth_rate_cm_per_month,
    pp.status,
    pp.completion_percentage,
    COUNT(gr.id) as total_monitoring_rounds,
    MAX(gr.monitoring_date) as last_monitoring,
    MIN(gr.health_score) as min_health_score,
    MAX(gr.health_score) as max_health_score,
    AVG(gr.health_score) as avg_health_score,
    DATEDIFF(CURRENT_DATE, pp.plantation_date) as days_active
FROM plantation_projects pp
LEFT JOIN growth_records gr ON pp.id = gr.project_id
GROUP BY pp.id;

-- ============================================================================
-- 4. CREATE STORED PROCEDURES FOR COMMON OPERATIONS
-- ============================================================================

DELIMITER $$

-- Procedure: Calculate Next Monitoring Date
CREATE PROCEDURE sp_calculate_next_monitoring(IN project_id_param VARCHAR(36))
BEGIN
    DECLARE last_date DATE;
    DECLARE frequency VARCHAR(50);
    DECLARE next_date DATE;
    
    SELECT last_monitoring_date, monitoring_frequency
    INTO last_date, frequency
    FROM plantation_projects
    WHERE id = project_id_param;
    
    IF last_date IS NULL THEN
        SELECT plantation_date INTO last_date
        FROM plantation_projects
        WHERE id = project_id_param;
    END IF;
    
    SET next_date = CASE frequency
        WHEN 'weekly' THEN DATE_ADD(last_date, INTERVAL 7 DAY)
        WHEN 'biweekly' THEN DATE_ADD(last_date, INTERVAL 14 DAY)
        WHEN 'monthly' THEN DATE_ADD(last_date, INTERVAL 30 DAY)
        WHEN 'quarterly' THEN DATE_ADD(last_date, INTERVAL 90 DAY)
        ELSE DATE_ADD(last_date, INTERVAL 30 DAY)
    END;
    
    UPDATE plantation_projects
    SET next_monitoring_date = next_date
    WHERE id = project_id_param;
END$$

-- Procedure: Update Project Statistics
CREATE PROCEDURE sp_update_project_statistics(IN project_id_param VARCHAR(36))
BEGIN
    DECLARE latest_survival INT;
    DECLARE latest_survival_rate DECIMAL(5,2);
    DECLARE latest_height DECIMAL(7,2);
    DECLARE latest_canopy DECIMAL(7,2);
    DECLARE latest_health DECIMAL(5,2);
    DECLARE initial_height DECIMAL(6,2);
    DECLARE months_elapsed DECIMAL(6,2);
    
    -- Get latest growth record
    SELECT 
        surviving_trees,
        survival_rate,
        average_height_cm,
        average_canopy_diameter_cm,
        health_score
    INTO 
        latest_survival,
        latest_survival_rate,
        latest_height,
        latest_canopy,
        latest_health
    FROM growth_records
    WHERE project_id = project_id_param
    ORDER BY monitoring_date DESC
    LIMIT 1;
    
    -- Get initial height and calculate months
    SELECT 
        initial_average_height_cm,
        DATEDIFF(CURRENT_DATE, plantation_date) / 30.44
    INTO 
        initial_height,
        months_elapsed
    FROM plantation_projects
    WHERE id = project_id_param;
    
    -- Update project
    UPDATE plantation_projects
    SET 
        current_survival_count = latest_survival,
        current_survival_rate = latest_survival_rate,
        current_average_height_cm = latest_height,
        current_average_canopy_diameter_cm = latest_canopy,
        health_score = latest_health,
        total_growth_cm = latest_height - IFNULL(initial_height, 0),
        average_growth_rate_cm_per_month = 
            CASE 
                WHEN months_elapsed > 0 THEN (latest_height - IFNULL(initial_height, 0)) / months_elapsed
                ELSE 0
            END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = project_id_param;
    
    -- Calculate next monitoring date
    CALL sp_calculate_next_monitoring(project_id_param);
END$$

DELIMITER ;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Verify tables created
SELECT 'Migration 002 Complete: Plantation Growth Tracking Tables Created' AS Status;

SELECT 
    COUNT(*) as plantation_projects_created
FROM information_schema.tables 
WHERE table_schema = DATABASE() 
  AND table_name = 'plantation_projects';

SELECT 
    COUNT(*) as growth_records_created
FROM information_schema.tables 
WHERE table_schema = DATABASE() 
  AND table_name = 'growth_records';

