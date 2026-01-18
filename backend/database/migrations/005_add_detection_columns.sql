-- Migration: Add extended detection columns
-- Version: 005
-- Date: 2026-01-18
-- Description: Adds new columns for comprehensive analysis to detections table

USE ecoscan_db;

-- Add missing columns to detections table
ALTER TABLE detections
    ADD COLUMN IF NOT EXISTS scene_summary TEXT NULL AFTER source_file,
    ADD COLUMN IF NOT EXISTS ecological_assessment TEXT NULL AFTER scene_summary,
    ADD COLUMN IF NOT EXISTS primary_objects JSON NULL AFTER ecological_assessment,
    ADD COLUMN IF NOT EXISTS environment JSON NULL AFTER primary_objects,
    ADD COLUMN IF NOT EXISTS notable_features JSON NULL AFTER environment,
    ADD COLUMN IF NOT EXISTS analysis_mode VARCHAR(20) DEFAULT 'llm' AFTER notable_features;

-- Add missing columns to bounding_boxes table if needed
ALTER TABLE bounding_boxes
    ADD COLUMN IF NOT EXISTS category VARCHAR(50) NULL AFTER confidence;

-- Add missing columns to environment_analyses table if it exists
-- These support the new universal detection features

-- Verify the changes
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'ecoscan_db' 
AND TABLE_NAME = 'detections'
ORDER BY ORDINAL_POSITION;
