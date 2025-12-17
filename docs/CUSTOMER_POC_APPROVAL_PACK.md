# EcoScan Drone AI — POC Approval Pack

**Date**: 2025-12-15  
**Document owner**: Project team  
**Audience**: Customer stakeholders (business + technical)

## Executive summary
EcoScan is a web-based Proof of Concept (POC) for **AI-assisted wildlife detection from drone imagery/video**. The POC demonstrates end‑to‑end workflow: upload media, run AI analysis, review detections, visualize trends, and export mission reports.

**Decision requested**: Approve a **pilot (Phase 1)** to validate accuracy, workflow fit, and operational readiness using your representative drone footage and requirements.

## Problem statement (customer view)
- Teams need faster, more consistent identification of wildlife presence and activity from aerial footage.
- Manual review is time‑consuming and hard to standardize.
- Reporting and audit trails are often fragmented across tools.

## What the POC delivers (scope)
- **Media ingestion (POC)**: upload video or images via browser UI.
- **AI analysis (POC)**: run Gemini Vision analysis on frames/images to extract:
  - species label
  - count
  - confidence
  - behavior and description
  - bounding boxes (normalized coordinates)
- **Operational UI (Live Ops)**:
  - media viewer
  - detection log
  - radar-style situational display
  - population stats chart
- **Analytics**:
  - trend charts + species composition
  - time-range controls
- **Mission reports**:
  - filter by species and confidence
  - export CSV

## Demo evidence (screenshots)
These are generated from the working app.

### Live Ops
Shows the Live Ops dashboard layout and primary workflow entrypoints.

![](./screenshots/poc-live-ops.png)

### Analytics
Shows analytics panels for trend + composition visualizations.

![](./screenshots/poc-analytics.png)

### Mission Reports
Shows reporting/filtering UI and export controls.

![](./screenshots/poc-mission-reports.png)

## Demo script (10–12 minutes)
- **(1) Live Ops**: upload media → run **Analyze Frame** or enable **Auto‑Track**.
- **(2) Detection output**: review detection list (species/count/confidence/time).
- **(3) Visual overlays**: bounding boxes appear on image mode; radar shows detections.
- **(4) Analytics**: switch to Analytics tab and show time filters and charts.
- **(5) Mission Reports**: apply filters, export CSV, confirm data fields.

## POC success criteria (for approval)
Agree on “done” for the pilot using your data:
- **Accuracy**: top‑N species correctness and acceptable false positive/negative rate.
- **Usability**: analyst can complete a review/export flow within an agreed time.
- **Traceability**: each detection has a timestamp, media reference, confidence, and notes.
- **Operational readiness**: defined process for model prompts, thresholds, and escalation.

## Known POC limitations (transparent)
- **No backend / multi-user auth in POC**: current POC stores detections in browser local storage.
- **POC coordinates**: radar coordinates are currently mocked for visualization.
- **API key handling**: the POC uses a client-side Vite environment variable mapping for the Gemini key. In production, the AI key must be protected behind a backend (see scaling plan).
- **Streaming**: POC demonstrates upload-based workflow; real-time drone streams are a Phase 2/3 feature.

## Security & privacy notes
- **Data minimization**: only required metadata should be stored; sensitive media should have retention controls.
- **Key management**: in production, keys must be stored server-side (KMS/secret manager), never shipped to browsers.
- **Access control**: role-based access (viewer/analyst/admin) for production.
- **Responsible use**: define and enforce safe use policies, follow local regulations, and apply privacy-by-design principles.

## Recommended next step: Phase 1 Pilot
**Duration**: 2–4 weeks (depending on data availability)

**Pilot deliverables**:
- integrate customer sample footage set
- agreed evaluation metrics + scoring
- results report and decision for production build

## Approval questions (what we need from customer)
- **Primary use cases**: monitoring, survey, incident response, research support, compliance reporting, etc.
- **Target species list** and expected operating environments.
- **Data**: representative footage/images, camera specs, resolution, frame rates.
- **Compliance constraints**: storage location, retention period, access requirements.
- **Integration targets**: GIS/maps, incident/ticketing systems, reporting/data platforms.

---

## Appendix: POC tech snapshot (high level)
- **Frontend**: React + TypeScript + Vite
- **AI**: `@google/genai` with JSON schema response
- **Charts**: Recharts
- **UI styling**: Tailwind CSS v4
