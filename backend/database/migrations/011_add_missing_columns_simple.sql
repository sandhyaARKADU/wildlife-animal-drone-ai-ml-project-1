-- Migration: Add Missing Detection Columns (MySQL 8.0 Compatible)
-- Version: 011
-- Date: 2026-01-31
-- Description: Adds all missing columns to detections table

-- Disable strict mode temporarily for safer alterations
SET sql_mode = '';

-- Add columns one by one (MySQL will error if column exists, but we handle that)
-- Using separate statements so if one fails, others can still run

-- First, let's see what columns already exist
SELECT 'Current detections columns:' AS info;
SHOW COLUMNS FROM detections;

-- Add missing columns (run each separately - ignore errors for existing columns)
ALTER TABLE detections ADD COLUMN scene_summary TEXT NULL;
ALTER TABLE detections ADD COLUMN ecological_assessment TEXT NULL;
ALTER TABLE detections ADD COLUMN primary_objects JSON NULL;
ALTER TABLE detections ADD COLUMN environment JSON NULL;
ALTER TABLE detections ADD COLUMN notable_features JSON NULL;
ALTER TABLE detections ADD COLUMN analysis_mode VARCHAR(20) DEFAULT 'llm';
ALTER TABLE detections ADD COLUMN decision_method VARCHAR(20) NULL;
ALTER TABLE detections ADD COLUMN image_complexity FLOAT NULL;
ALTER TABLE detections ADD COLUMN batch_job_id VARCHAR(36) NULL;

-- Add to bounding_boxes
ALTER TABLE bounding_boxes ADD COLUMN category VARCHAR(50) NULL;

-- Show final schema
SELECT 'Updated detections columns:' AS info;
SHOW COLUMNS FROM detections;
