-- Migration: Add Enhanced Detection Fields
-- Version: 012
-- Date: 2026-01-31
-- Description: Adds scene_brief, scene_classification, high_confidence_counts, objects_count, detected_categories

-- Add scene_brief column
ALTER TABLE detections ADD COLUMN scene_brief TEXT NULL;

-- Add scene_classification column
ALTER TABLE detections ADD COLUMN scene_classification VARCHAR(50) NULL;

-- Add high_confidence_counts column (JSON)
ALTER TABLE detections ADD COLUMN high_confidence_counts JSON NULL;

-- Add objects_count column
ALTER TABLE detections ADD COLUMN objects_count INT DEFAULT 0;

-- Add detected_categories column (JSON)
ALTER TABLE detections ADD COLUMN detected_categories JSON NULL;

-- Verify
SELECT 'Migration 012 complete' AS status;
SHOW COLUMNS FROM detections;
