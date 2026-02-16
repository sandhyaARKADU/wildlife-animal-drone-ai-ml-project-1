-- Migration 013: Add Generalized Analysis Fields
-- Adds new fields for comprehensive image/video analysis
-- Includes scene overview, time of day, detected objects structure, and anomaly detection

-- Add new columns to detections table for generalized analysis
ALTER TABLE detections ADD COLUMN IF NOT EXISTS scene_overview TEXT;
ALTER TABLE detections ADD COLUMN IF NOT EXISTS time_of_day VARCHAR(50);
ALTER TABLE detections ADD COLUMN IF NOT EXISTS lighting_conditions VARCHAR(50);
ALTER TABLE detections ADD COLUMN IF NOT EXISTS scene_explanation TEXT;
ALTER TABLE detections ADD COLUMN IF NOT EXISTS detected_objects JSON;
ALTER TABLE detections ADD COLUMN IF NOT EXISTS anomalies JSON;

-- Make species nullable for general analysis (not always wildlife)
ALTER TABLE detections MODIFY COLUMN species VARCHAR(100) NULL;

-- Update analysis_mode column to support new modes
ALTER TABLE detections MODIFY COLUMN analysis_mode VARCHAR(50) DEFAULT 'general';

-- Add index on analysis_mode for filtering
CREATE INDEX IF NOT EXISTS idx_detections_analysis_mode ON detections(analysis_mode);

-- Create anomalies table for detailed anomaly tracking
CREATE TABLE IF NOT EXISTS anomalies (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    anomaly_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    location_description VARCHAR(255),
    location_bbox JSON,
    description TEXT NOT NULL,
    confidence FLOAT NOT NULL,
    extra_data JSON,
    frame_number INT,
    frame_timestamp FLOAT,
    detected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_anomalies_detection_id (detection_id),
    INDEX idx_anomalies_type (anomaly_type),
    INDEX idx_anomalies_severity (severity),
    INDEX idx_anomalies_detected_at (detected_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add comment describing the changes
-- This migration supports the generalized image analysis feature:
-- 1. scene_overview: Comprehensive 2-3 sentence overview of the image
-- 2. time_of_day: Time analysis (dawn, morning, midday, afternoon, golden_hour, evening, dusk, night)
-- 3. lighting_conditions: Lighting analysis (natural_daylight, artificial, etc.)
-- 4. scene_explanation: Detailed paragraph explaining the scene context
-- 5. detected_objects: New structure with count and confidence per category
-- 6. anomalies: Inline anomaly storage for quick access
-- 7. anomalies table: Detailed anomaly records for survey/CCTV analysis
