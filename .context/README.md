# VisionAI Platform - Project Context Files

This folder contains comprehensive documentation for LLM assistants to understand the VisionAI Platform project.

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
| [ML_TRAINING_GUIDE.md](./ML_TRAINING_GUIDE.md) | **NEW** - ML model training, custom datasets, accuracy improvements |
| [COMPETITIVE_ANALYSIS_ROADMAP.md](./COMPETITIVE_ANALYSIS_ROADMAP.md) | Competitive analysis, feature gaps, seed funding roadmap |

## How to Use These Files

### For New Conversations
Start by sharing `PROJECT_OVERVIEW.md` and `CURRENT_STATE.md` to give context about what the project is and its current status.

### For Code Changes
Reference `CODE_PATTERNS.md` and `TECH_STACK.md` to understand conventions and architecture.

### For API Work
Use `API_REFERENCE.md` for endpoint details and `DATABASE_SCHEMA.md` for data structures.

### For Quick Tasks
Check `QUICK_REFERENCE.md` for step-by-step guides on common operations.

### For Business Planning
See `COMPETITIVE_ANALYSIS_ROADMAP.md` for competitive positioning and feature roadmap.

## Project Summary

**VisionAI Platform** is an enterprise-grade AI-powered video analytics platform that:

- Analyzes images and videos using Hybrid AI (ML + LLM)
- Auto-selects optimal analysis method via Smart Analysis Engine
- **Streams video analysis results in real-time** using Server-Sent Events (SSE)
- Supports multi-provider LLM (Gemini, OpenAI, Anthropic) with automatic failover
- Provides activity detection, people counting, and security analytics
- Includes multi-tenancy, billing (Stripe), and GDPR/CCPA compliance
- Offers batch processing from cloud storage (AWS S3, Azure, Google Cloud, Google Drive)
- Has 87+ REST API endpoints with Python SDK

**Target Markets:**
- Security & Surveillance
- Retail Analytics
- Smart Cities
- Industrial Inspection
- Agriculture
- Wildlife Conservation

**Tech Stack:**
- Frontend: React 19 + TypeScript + Tailwind CSS
- Backend: FastAPI + SQLAlchemy + MySQL
- AI/ML: YOLO11 + Multi-Provider LLM (Gemini, OpenAI, Anthropic)
- Billing: Stripe
- Monitoring: Sentry, Prometheus

**Version:** 4.1.0 (Streaming Update - February 2026)

## Key URLs (Development)

- Frontend: http://localhost:5173
- Backend API: http://localhost:5001/api/v1
- API Docs: http://localhost:5001/api/docs
- Health Check: http://localhost:5001/health
- Metrics: http://localhost:5001/metrics
