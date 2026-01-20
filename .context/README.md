# EcoScan Drone AI - Project Context Files

This folder contains comprehensive documentation for LLM assistants to understand the EcoScan Drone AI project.

## Files Overview

| File | Description |
|------|-------------|
| [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | What the project does, use cases, features, target users |
| [TECH_STACK.md](./TECH_STACK.md) | Technologies, frameworks, directory structure, architecture |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Database tables, relationships, JSON field structures |
| [API_REFERENCE.md](./API_REFERENCE.md) | All API endpoints with request/response examples |
| [CURRENT_STATE.md](./CURRENT_STATE.md) | Recent changes, known issues, pending work, running instructions |
| [CODE_PATTERNS.md](./CODE_PATTERNS.md) | Code conventions, patterns, naming standards |
| [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) | Common tasks, debugging tips, useful commands |

## How to Use These Files

### For New Conversations
Start by sharing `PROJECT_OVERVIEW.md` and `CURRENT_STATE.md` to give context about what the project is and its current status.

### For Code Changes
Reference `CODE_PATTERNS.md` and `TECH_STACK.md` to understand conventions and architecture.

### For API Work
Use `API_REFERENCE.md` for endpoint details and `DATABASE_SCHEMA.md` for data structures.

### For Quick Tasks
Check `QUICK_REFERENCE.md` for step-by-step guides on common operations.

## Project Summary

**EcoScan Drone AI** is an AI-powered wildlife detection and environmental monitoring platform that:

- Analyzes drone footage (images/videos) for wildlife and environmental features
- Uses intelligent analysis method selection (ML/LLM/Hybrid)
- Supports batch processing from cloud storage (AWS S3, Azure, Google Cloud)
- Provides reports and analytics on detections

**Tech Stack:**
- Frontend: React 19 + TypeScript + Tailwind CSS
- Backend: FastAPI + SQLAlchemy + MySQL
- AI/ML: YOLO11 + Google Gemini Vision API

**Version:** 3.0.0 (January 2026)

## Key URLs (Development)

- Frontend: http://localhost:5173
- Backend API: http://localhost:5001/api/v1
- API Docs: http://localhost:5001/api/docs
- Health Check: http://localhost:5001/health
