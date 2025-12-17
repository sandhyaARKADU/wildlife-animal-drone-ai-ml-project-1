# EcoScan Drone AI — Architecture & Scaling Plan

**Date**: 2025-12-15

## Current POC architecture (as implemented)

### Components
- **Web UI (React/Vite)**: Live Ops, Analytics, Mission Reports.
- **Gemini integration**: browser calls Gemini via `@google/genai`.
- **Persistence**: detections stored in browser **localStorage**.

### Data flow (POC)
1. User uploads video/images.
2. App extracts a frame (video) or reads an image and converts to base64.
3. App calls Gemini model for structured JSON (schema-enforced).
4. App creates a detection record (id, timestamp, species, confidence, count, behavior, description, bounding boxes).
5. UI renders detections; analytics/reports computed from local state.

### Key POC constraints
- **Client-only**: no server-side storage, auth, or auditing.
- **API key exposure risk**: Vite environment variables used by client; this is not production-grade.
- **Mock radar coordinates**: used for visualization; not geospatially accurate.

## Target production architecture (recommended)

### Goals
- Protect credentials and media.
- Support multi-user, multi-project, audit trails.
- Scale processing with queues and concurrency.
- Enable integrations (GIS, alerts, reporting).

### Proposed services
- **Frontend** (Vercel/Netlify or CDN): UI only.
- **API Gateway / Backend** (Cloud Run / Kubernetes):
  - authentication + authorization
  - request signing
  - policy enforcement
  - audit logging
- **Media storage** (Object storage: S3/GCS/Azure Blob):
  - customer-controlled buckets
  - retention policies
  - encrypted at rest
- **Job orchestration** (Queue + workers):
  - Cloud Tasks / Pub/Sub / SQS + worker service
  - frame extraction + batching
  - retry & dead-letter
- **Database** (Postgres/Cloud SQL):
  - detections, missions, assets, users
  - indexing for search and analytics
- **Observability**:
  - centralized logs + metrics + traces
  - cost/usage telemetry

### Data flow (production)
1. User uploads media via **pre-signed upload**.
2. Backend creates a processing job (mission id + asset metadata).
3. Worker extracts frames (configurable cadence), runs AI, writes detections.
4. UI reads detections from backend with filters and pagination.
5. Exports generated server-side (CSV/PDF) with audit records.

## Scaling strategy

### Performance & throughput levers
- **Frame sampling**: configurable (e.g., every N seconds) to control cost.
- **Batching**: analyze multiple frames per request (when supported).
- **Parallel workers**: autoscale by queue depth.
- **Caching**: avoid reprocessing identical frames (hash-based).

### Reliability
- **Idempotency**: mission/job IDs prevent duplicates.
- **Retries**: bounded retries with backoff.
- **Dead-letter**: capture failed jobs for manual review.
- **Rate limits**: protect model quotas and prevent runaway spend.

### Cost controls
- **Budget guards**: max frames per mission, max daily spend.
- **Adaptive sampling**: increase sampling only when movement/animals detected.
- **Confidence thresholds**: filter low-confidence boxes early.

## Security & compliance
- **Secrets**: store in secret manager/KMS; never expose to browsers.
- **RBAC**: roles per project/mission.
- **Tenant isolation**: per-customer org boundary.
- **Data retention**: configurable retention and deletion workflows.
- **Audit trail**: who accessed what, when, and exports.

## Integration roadmap (technical)
- **GIS**: export GeoJSON; map overlays.
- **Alerts**: webhook/email/SMS when high-confidence detections occur.
- **Data lake**: push detections into BigQuery/Snowflake.
- **Streaming**: RTSP/WebRTC gateway feeding the same pipeline.

