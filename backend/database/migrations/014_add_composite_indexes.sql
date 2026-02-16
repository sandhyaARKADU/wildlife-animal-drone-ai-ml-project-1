-- Composite indexes for common query patterns (missions by user+status, detections by mission+time, batch_jobs by user+created)
-- Run after 013_add_generalized_analysis_fields.sql. Run once per environment.

-- Missions: filter by user_id and status
CREATE INDEX idx_missions_user_status ON missions(user_id, status);

-- Detections: filter by mission and time range
CREATE INDEX idx_detections_mission_timestamp ON detections(mission_id, timestamp);

-- Batch jobs: list by creator and creation time
CREATE INDEX idx_batch_jobs_created_by_created_at ON batch_jobs(created_by, created_at);
