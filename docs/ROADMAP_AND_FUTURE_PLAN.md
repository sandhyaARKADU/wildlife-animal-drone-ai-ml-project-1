# EcoScan Drone AI — Roadmap & Future Plan

**Date**: 2025-12-15

## Product vision
Create a scalable, secure, and field-ready system to detect, track, and report wildlife activity from aerial data—supporting monitoring, research, survey, and incident-response workflows.

## Phase plan (recommended)

### Phase 0 — POC (completed)
**Goal**: Validate end-to-end UX and feasibility.
- upload media
- AI detections + bounding boxes
- analytics dashboard
- mission report export

### Phase 1 — Pilot (2–4 weeks)
**Goal**: Prove value using customer footage and success metrics.
- customer dataset onboarding
- scoring + accuracy report
- tuning: prompts, thresholds, sensitivity profiles
- usability improvements from stakeholder feedback

### Phase 2 — Production MVP (6–10 weeks)
**Goal**: Secure multi-user system with persistent storage.
- backend API + RBAC
- secure key management
- mission + asset model
- storage in DB + object store
- audit logs
- server-side export

### Phase 3 — Scale & Integrate (8–16 weeks)
**Goal**: High-throughput processing and integrations.
- job queue + worker autoscaling
- batch processing + cost controls
- GIS integration (maps, GeoJSON)
- alerting + webhook integrations
- SSO / enterprise IAM integration

## Feature backlog (options)

### Detection quality & model strategy
- prompt library per habitat/species
- confidence calibration and threshold profiles
- multi-model support (pluggable providers)
- active learning loop (human review → improved prompts/models)

### Tracking & situational awareness
- multi-frame tracking (object IDs across frames)
- heatmaps over time
- real geospatial coordinates (GPS/IMU), not mock radar
- “mission replay” timeline

### Streaming & edge
- RTSP/WebRTC live drone feed ingestion
- edge processing on field device for low-latency alerts
- offline mode + later sync

### Reporting & workflows
- PDF report templates
- role-based export approval
- case management (incidents, notes, attachments)
- scheduled reports

### Security & compliance
- tenant isolation, org/project boundaries
- data retention policies
- encryption controls and audit reporting

## Milestones & customer checkpoints
- **Pilot kickoff**: agree success criteria + provide sample data.
- **Mid-pilot review**: accuracy & usability feedback, tune parameters.
- **Pilot closeout**: decision to proceed to production MVP.
- **Production readiness review**: security, compliance, and integration plan sign-off.

## What we need to scale (inputs)
- target deployment preference (cloud provider, region)
- expected volume (missions/day, hours of video/day)
- latency expectations (batch vs real-time)
- integration targets (GIS, ticketing, data platforms)
- compliance and retention requirements

