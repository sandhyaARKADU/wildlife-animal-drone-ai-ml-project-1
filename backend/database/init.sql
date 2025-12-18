-- EcoScan Drone AI - Database Initialization Script
-- Run this script to set up the MySQL database

-- Create database
CREATE DATABASE IF NOT EXISTS ecoscan_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE ecoscan_db;

-- Users table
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
);

-- Missions table
CREATE TABLE IF NOT EXISTS missions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    source_type ENUM('upload', 's3', 'gdrive', 'azure', 'local') NOT NULL DEFAULT 'upload',
    source_path VARCHAR(500),
    total_frames INT DEFAULT 0,
    processed_frames INT DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Detections table
CREATE TABLE IF NOT EXISTS detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    species VARCHAR(100) NOT NULL,
    count INT DEFAULT 1,
    confidence DECIMAL(4,3) NOT NULL,
    behavior VARCHAR(100),
    description TEXT,
    timestamp TIMESTAMP NOT NULL,
    frame_number INT,
    thumbnail_path VARCHAR(500),
    source_file VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    INDEX idx_mission_id (mission_id),
    INDEX idx_species (species),
    INDEX idx_timestamp (timestamp),
    INDEX idx_confidence (confidence)
);

-- Locations table (for Google Maps integration)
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
);

-- Bounding boxes table
CREATE TABLE IF NOT EXISTS bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    xmin DECIMAL(5,4) NOT NULL,
    ymin DECIMAL(5,4) NOT NULL,
    xmax DECIMAL(5,4) NOT NULL,
    ymax DECIMAL(5,4) NOT NULL,
    label VARCHAR(100),
    confidence DECIMAL(4,3),
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_detection_id (detection_id)
);

-- Storage configurations table
CREATE TABLE IF NOT EXISTS storage_configs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    provider ENUM('s3', 'gdrive', 'azure', 'local') NOT NULL,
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
);

-- Create a default admin user (password: admin123)
-- In production, change this password immediately!
INSERT INTO users (id, email, password_hash, name, role) 
VALUES (
    'admin-user-uuid-0001',
    'admin@ecoscan.local',
    'scrypt:32768:8:1$salt$hash',  -- Replace with actual hash
    'System Admin',
    'admin'
) ON DUPLICATE KEY UPDATE id=id;

-- Grant privileges (run as MySQL root)
-- CREATE USER 'ecoscan'@'localhost' IDENTIFIED BY 'ecoscan_password';
-- GRANT ALL PRIVILEGES ON ecoscan_db.* TO 'ecoscan'@'localhost';
-- FLUSH PRIVILEGES;

-- Views for analytics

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
WHERE d.species != 'None'
GROUP BY d.species
ORDER BY total_animals DESC;

-- Mission summary view
CREATE OR REPLACE VIEW mission_summary AS
SELECT 
    m.id,
    m.name,
    m.status,
    m.created_at,
    m.completed_at,
    COUNT(d.id) as detection_count,
    SUM(d.count) as total_animals,
    COUNT(DISTINCT d.species) as unique_species,
    AVG(d.confidence) as avg_confidence
FROM missions m
LEFT JOIN detections d ON m.id = d.mission_id
GROUP BY m.id;

-- Location heatmap view
CREATE OR REPLACE VIEW location_heatmap AS
SELECT 
    l.latitude,
    l.longitude,
    d.species,
    d.count,
    d.confidence,
    d.timestamp,
    l.region,
    l.country
FROM locations l
JOIN detections d ON l.detection_id = d.id
WHERE l.latitude IS NOT NULL AND l.longitude IS NOT NULL;

COMMIT;

