-- Migration: Fix nullable columns
-- Version: 006
-- Date: 2026-01-18
-- Description: Makes user_id nullable in missions table for anonymous usage

USE ecoscan_db;

-- Make user_id nullable in missions table
ALTER TABLE missions MODIFY COLUMN user_id VARCHAR(36) NULL;

-- Also ensure other tables have nullable user_id for anonymous access
ALTER TABLE detections MODIFY COLUMN mission_id VARCHAR(36) NULL;

-- Verify the change
DESCRIBE missions;
