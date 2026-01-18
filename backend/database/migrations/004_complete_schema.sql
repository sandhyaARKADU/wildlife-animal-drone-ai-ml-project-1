-- EcoScan Drone AI - Complete Database Schema Migration
-- Run this script to create all tables for the application

USE ecoscan_db;

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Users table (if not exists)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role ENUM('admin', 'analyst', 'viewer') DEFAULT 'viewer',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Missions table (if not exists)
CREATE TABLE IF NOT EXISTS missions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    source_type ENUM('upload', 's3', 'gdrive', 'azure', 'gcs', 'local') NOT NULL DEFAULT 'upload',
    source_path VARCHAR(500),
    total_frames INT DEFAULT 0,
    processed_frames INT DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Detections table with extended fields
CREATE TABLE IF NOT EXISTS detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    species VARCHAR(100) NOT NULL,
    count INT DEFAULT 1,
    confidence DECIMAL(5,4) NOT NULL,
    behavior VARCHAR(100),
    description TEXT,
    scene_summary TEXT,
    ecological_assessment TEXT,
    primary_objects JSON,
    environment JSON,
    notable_features JSON,
    analysis_mode VARCHAR(20) DEFAULT 'llm',
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    frame_number INT,
    thumbnail_path VARCHAR(500),
    source_file VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    INDEX idx_mission_id (mission_id),
    INDEX idx_species (species),
    INDEX idx_timestamp (timestamp),
    INDEX idx_confidence (confidence),
    INDEX idx_analysis_mode (analysis_mode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Locations table
CREATE TABLE IF NOT EXISTS locations (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL UNIQUE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    altitude DECIMAL(8, 2),
    accuracy DECIMAL(6, 2),
    heading DECIMAL(5, 2),
    address VARCHAR(500),
    region VARCHAR(100),
    country VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_detection_id (detection_id),
    INDEX idx_coordinates (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bounding boxes table with category
CREATE TABLE IF NOT EXISTS bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    xmin DECIMAL(6,5) NOT NULL,
    ymin DECIMAL(6,5) NOT NULL,
    xmax DECIMAL(6,5) NOT NULL,
    ymax DECIMAL(6,5) NOT NULL,
    label VARCHAR(100),
    confidence DECIMAL(5,4),
    category VARCHAR(50),
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_detection_id (detection_id),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- STORAGE TABLES
-- ============================================================================

-- Storage configurations table
CREATE TABLE IF NOT EXISTS storage_configs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    provider ENUM('s3', 'gdrive', 'azure', 'gcs', 'local') NOT NULL,
    name VARCHAR(100) NOT NULL,
    config_encrypted TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_synced TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_provider_name (user_id, provider, name),
    INDEX idx_user_id (user_id),
    INDEX idx_provider (provider)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Media assets table
CREATE TABLE IF NOT EXISTS media_assets (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255),
    file_type ENUM('image', 'video') NOT NULL,
    mime_type VARCHAR(100),
    file_size INT,
    storage_path VARCHAR(500) NOT NULL,
    thumbnail_path VARCHAR(500),
    storage_provider ENUM('local', 's3', 'gdrive', 'azure', 'gcs') DEFAULT 'local',
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    INDEX idx_mission_id (mission_id),
    INDEX idx_file_type (file_type),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- AREA & MANGROVE TABLES
-- ============================================================================

-- Areas table
CREATE TABLE IF NOT EXISTS areas (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    area_type VARCHAR(50),
    center_latitude DECIMAL(10, 8),
    center_longitude DECIMAL(11, 8),
    boundary_coordinates JSON,
    total_area_sqm DECIMAL(15, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_area_type (area_type),
    INDEX idx_coordinates (center_latitude, center_longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mangrove detections table
CREATE TABLE IF NOT EXISTS mangrove_detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    area_id VARCHAR(36),
    tree_count INT DEFAULT 0,
    canopy_density DECIMAL(4,3),
    health_status VARCHAR(50),
    health_score DECIMAL(5,2),
    confidence DECIMAL(5,4) NOT NULL,
    diseases_detected JSON,
    disease_severity VARCHAR(20),
    leaf_color_distribution JSON,
    defoliation_percentage DECIMAL(5,2),
    water_level VARCHAR(50),
    human_impact JSON,
    storm_damage JSON,
    description TEXT,
    source_file VARCHAR(255),
    analysis_mode VARCHAR(20) DEFAULT 'llm',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL,
    INDEX idx_mission_id (mission_id),
    INDEX idx_area_id (area_id),
    INDEX idx_health_status (health_status),
    INDEX idx_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mangrove bounding boxes
CREATE TABLE IF NOT EXISTS mangrove_bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    xmin DECIMAL(6,5) NOT NULL,
    ymin DECIMAL(6,5) NOT NULL,
    xmax DECIMAL(6,5) NOT NULL,
    ymax DECIMAL(6,5) NOT NULL,
    label VARCHAR(100),
    confidence DECIMAL(5,4),
    health_status VARCHAR(50),
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    INDEX idx_detection_id (detection_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Disease records
CREATE TABLE IF NOT EXISTS disease_records (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    disease_name VARCHAR(100) NOT NULL,
    severity VARCHAR(20),
    affected_area_percentage DECIMAL(5,2),
    symptoms JSON,
    recommended_actions JSON,
    confidence DECIMAL(5,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (detection_id) REFERENCES mangrove_detections(id) ON DELETE CASCADE,
    INDEX idx_detection_id (detection_id),
    INDEX idx_disease_name (disease_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PLANTATION TABLES
-- ============================================================================

-- Plantation projects
CREATE TABLE IF NOT EXISTS plantation_projects (
    id VARCHAR(36) PRIMARY KEY,
    area_id VARCHAR(36),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    project_type VARCHAR(50),
    status VARCHAR(50) DEFAULT 'planned',
    start_date DATE,
    end_date DATE,
    target_tree_count INT,
    planted_tree_count INT DEFAULT 0,
    surviving_tree_count INT DEFAULT 0,
    survival_rate DECIMAL(5,2),
    species_planted JSON,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    budget DECIMAL(12, 2),
    spent DECIMAL(12, 2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL,
    INDEX idx_area_id (area_id),
    INDEX idx_status (status),
    INDEX idx_project_type (project_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Growth records
CREATE TABLE IF NOT EXISTS growth_records (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL,
    record_date DATE NOT NULL,
    tree_count INT,
    average_height_cm DECIMAL(8, 2),
    average_trunk_diameter_cm DECIMAL(6, 2),
    canopy_coverage_sqm DECIMAL(10, 2),
    health_score DECIMAL(5, 2),
    mortality_count INT DEFAULT 0,
    new_plantings INT DEFAULT 0,
    soil_moisture DECIMAL(5, 2),
    weather_conditions VARCHAR(100),
    notes TEXT,
    source_file VARCHAR(255),
    analysis_mode VARCHAR(20) DEFAULT 'manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES plantation_projects(id) ON DELETE CASCADE,
    INDEX idx_project_id (project_id),
    INDEX idx_record_date (record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ENVIRONMENT ANALYSIS TABLES
-- ============================================================================

-- Environment analyses
CREATE TABLE IF NOT EXISTS environment_analyses (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36),
    detection_id VARCHAR(36),
    scene_summary TEXT,
    ecological_assessment TEXT,
    confidence DECIMAL(5,4) NOT NULL,
    primary_objects JSON,
    environment JSON,
    notable_features JSON,
    ecosystem_health_score DECIMAL(5, 2),
    ecosystem_threats JSON,
    ecosystem_positive_indicators JSON,
    human_impact_presence BOOLEAN DEFAULT FALSE,
    human_impact_types JSON,
    human_impact_severity VARCHAR(20),
    source_file VARCHAR(255),
    storage_source VARCHAR(50),
    storage_file_path VARCHAR(500),
    frame_number INT,
    analysis_mode VARCHAR(20) DEFAULT 'llm',
    sensitivity VARCHAR(20) DEFAULT 'medium',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE SET NULL,
    INDEX idx_mission_id (mission_id),
    INDEX idx_detection_id (detection_id),
    INDEX idx_analysis_mode (analysis_mode),
    INDEX idx_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Environment comparisons
CREATE TABLE IF NOT EXISTS environment_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36),
    analysis1_id VARCHAR(36),
    analysis2_id VARCHAR(36),
    label1 VARCHAR(100) DEFAULT 'Before',
    label2 VARCHAR(100) DEFAULT 'After',
    changes JSON,
    summary TEXT,
    overall_change_score DECIMAL(4, 3),
    change_categories JSON,
    source_file1 VARCHAR(255),
    source_file2 VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE SET NULL,
    FOREIGN KEY (analysis1_id) REFERENCES environment_analyses(id) ON DELETE SET NULL,
    FOREIGN KEY (analysis2_id) REFERENCES environment_analyses(id) ON DELETE SET NULL,
    INDEX idx_mission_id (mission_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historical comparisons
CREATE TABLE IF NOT EXISTS historical_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    area_id VARCHAR(36),
    baseline_date TIMESTAMP NOT NULL,
    comparison_date TIMESTAMP NOT NULL,
    baseline_source VARCHAR(255),
    comparison_source VARCHAR(255),
    tree_count_change INT,
    canopy_density_change DECIMAL(5, 3),
    health_score_change DECIMAL(5, 2),
    overall_change_score DECIMAL(4, 3),
    changes JSON,
    change_categories JSON,
    summary TEXT,
    analysis_mode VARCHAR(20) DEFAULT 'llm',
    confidence DECIMAL(5, 4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL,
    INDEX idx_area_id (area_id),
    INDEX idx_baseline_date (baseline_date),
    INDEX idx_comparison_date (comparison_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- VIEWS FOR ANALYTICS
-- ============================================================================

-- Species summary view
CREATE OR REPLACE VIEW species_summary AS
SELECT 
    d.species,
    COUNT(*) as detection_count,
    SUM(d.count) as total_animals,
    AVG(d.confidence) as avg_confidence,
    MIN(d.timestamp) as first_seen,
    MAX(d.timestamp) as last_seen
FROM detections d
WHERE d.species != 'None' AND d.species IS NOT NULL
GROUP BY d.species
ORDER BY total_animals DESC;

-- Mission summary view
CREATE OR REPLACE VIEW mission_summary AS
SELECT 
    m.id,
    m.name,
    m.status,
    m.source_type,
    m.created_at,
    m.completed_at,
    COUNT(d.id) as detection_count,
    SUM(d.count) as total_animals,
    COUNT(DISTINCT d.species) as unique_species,
    AVG(d.confidence) as avg_confidence
FROM missions m
LEFT JOIN detections d ON m.id = d.mission_id
GROUP BY m.id;

-- Environment health summary view
CREATE OR REPLACE VIEW environment_health_summary AS
SELECT 
    DATE(timestamp) as analysis_date,
    COUNT(*) as analysis_count,
    AVG(ecosystem_health_score) as avg_health_score,
    SUM(CASE WHEN human_impact_presence THEN 1 ELSE 0 END) as with_human_impact,
    analysis_mode
FROM environment_analyses
WHERE ecosystem_health_score IS NOT NULL
GROUP BY DATE(timestamp), analysis_mode
ORDER BY analysis_date DESC;

-- ============================================================================
-- DEFAULT DATA
-- ============================================================================

-- Create a default admin user if not exists (password: admin123)
INSERT INTO users (id, email, password_hash, name, role) 
VALUES (
    'admin-user-uuid-0001',
    'admin@ecoscan.local',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKyNiLXCJqDj.Wy',
    'System Admin',
    'admin'
) ON DUPLICATE KEY UPDATE id=id;

-- Create a default guest user for anonymous access
INSERT INTO users (id, email, password_hash, name, role, is_active) 
VALUES (
    'guest-user-uuid-0001',
    'guest@ecoscan.local',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKyNiLXCJqDj.Wy',
    'Guest User',
    'viewer',
    TRUE
) ON DUPLICATE KEY UPDATE id=id;

COMMIT;
