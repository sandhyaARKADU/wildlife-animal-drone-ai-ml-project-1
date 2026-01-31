# VisionAI Platform (EcoScan Drone AI)

**Enterprise-Grade AI-Powered Image & Video Analysis Platform**

---

## Overview

VisionAI Platform is a comprehensive platform for AI-powered image and video analysis. Originally designed for wildlife detection and environmental monitoring, it has evolved into a versatile platform supporting multiple use cases including security surveillance, retail analytics, traffic monitoring, and industrial inspection.

The platform features a **Smart Analysis Engine** that automatically selects the best analysis method (ML, LLM, or Hybrid) based on image characteristics, with **multi-provider LLM support** for reliability and **enterprise-grade features** for production deployments.

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Smart Analysis Engine** | Decision Engine auto-selects ML, LLM, or Hybrid mode based on image characteristics |
| **Universal Object Detection** | Detect animals, vehicles, buildings, people, text, and more |
| **Video Analysis** | Process video streams with activity detection and people tracking |
| **Multi-Provider LLM** | Gemini, OpenAI GPT-4V, Anthropic Claude with automatic fallback |
| **Activity Detection** | Zone-based monitoring, intrusion alerts, crowd analysis |
| **People Counting** | Unique tracking, entry/exit counting, heatmaps, dwell time |
| **Multi-Tenancy** | Organizations, team management, API keys, usage quotas |
| **Batch Processing** | Process multiple images from cloud storage automatically |
| **Cloud Storage Integration** | AWS S3, Google Drive, Azure Blob, Google Cloud Storage |
| **Enterprise Security** | JWT auth, API keys, audit logging, GDPR/CCPA compliance |
| **Billing Integration** | Stripe integration, usage metering, tiered pricing |
| **REST API & SDK** | Complete API with Python SDK for integration |

---

## Use Cases

| Industry | Application |
|----------|-------------|
| **Wildlife Conservation** | Species detection, population monitoring, habitat analysis |
| **Security & Surveillance** | Intrusion detection, perimeter monitoring, anomaly alerts |
| **Retail Analytics** | Customer counting, traffic flow, heatmaps, dwell time |
| **Smart Cities** | Traffic monitoring, crowd management, parking analysis |
| **Industrial** | Equipment inspection, safety compliance, defect detection |
| **Agriculture** | Crop health, pest detection, livestock monitoring |

---

## Architecture Highlights

### Smart Analysis Engine

The system automatically decides the best analysis approach:

| Image Type | Auto-Selected Method | Reason |
|------------|---------------------|--------|
| Simple urban scenes | **ML** (YOLO11) | Fast, accurate object detection |
| Wildlife/nature | **LLM** (Gemini) | Detailed species identification |
| Complex scenes | **Hybrid** | Best of both: ML boxes + LLM descriptions |
| Low complexity | **ML** | Quick processing |
| Text-heavy images | **LLM** | OCR capabilities |

### Backend Modules

```
backend/app/
├── core/                    # Smart Analysis Engine
│   ├── decision_engine.py   # Auto-selects analysis method
│   └── analysis_orchestrator.py
├── services/
│   ├── ml/                  # ML Services (YOLO11)
│   ├── llm/                 # LLM Services (Multi-Provider)
│   │   ├── gemini_service.py
│   │   └── multi_provider.py  # Fallback support
│   ├── analytics/           # People Counting & Heatmaps
│   ├── security/            # Activity Detection
│   ├── billing/             # Stripe Integration
│   ├── enterprise/          # Audit Logging
│   ├── batch/               # Batch Processing
│   └── storage/             # Cloud Storage Providers
├── models/
│   └── organization.py      # Multi-tenancy models
├── observability/           # Sentry, Logging, Metrics
└── api/
    ├── analysis.py          # Unified analysis endpoints
    ├── organizations.py     # Multi-tenancy API
    ├── privacy.py           # GDPR/CCPA compliance
    └── ...
```

---

## Technology Stack

### Backend
- **Framework**: FastAPI (Python 3.9+)
- **Database**: MySQL 8.0+ with SQLAlchemy ORM
- **AI/LLM**: Google Gemini, OpenAI GPT-4V, Anthropic Claude
- **ML**: YOLO11 Medium (Ultralytics)
- **Authentication**: JWT tokens, API Keys
- **Billing**: Stripe
- **Monitoring**: Sentry

### Frontend
- **Framework**: React 19 with TypeScript
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Charts**: Recharts

---

## API Endpoints

### Analysis

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/analyze/image` | POST | Analyze image (auto method selection) |
| `/api/v1/analyze/video` | POST | Analyze video with activity detection |
| `/api/v1/analyze/batch` | POST | Batch analyze multiple images |
| `/api/v1/analyze/methods` | GET | Get available analysis methods |

### Security & Analytics

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/activity/zones` | POST | Define monitoring zones |
| `/api/v1/activity/detect` | POST | Detect activities in video |
| `/api/v1/counting/lines` | POST | Add entry/exit counting lines |
| `/api/v1/counting/analyze` | POST | Analyze people flow |

### Organizations (Multi-Tenancy)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/organizations` | POST/GET | Create/list organizations |
| `/api/v1/organizations/{id}/members` | GET/POST | Manage team members |
| `/api/v1/organizations/{id}/api-keys` | GET/POST | Manage API keys |
| `/api/v1/organizations/{id}/usage` | GET | View usage statistics |

### Privacy & Compliance

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/privacy/data/export` | GET | Export user data (GDPR) |
| `/api/v1/privacy/data` | DELETE | Delete all user data |
| `/api/v1/privacy/consent` | GET/POST | Manage consent preferences |
| `/api/v1/privacy/do-not-sell` | POST | CCPA opt-out |

### Health & Monitoring

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Basic health check |
| `/health/detailed` | GET | Detailed component status |

---

## Security Features

- **Authentication**: JWT tokens with refresh, API key authentication
- **File Validation**: Magic number verification, extension checks, size limits
- **Rate Limiting**: Configurable per-endpoint limits
- **Input Sanitization**: XSS prevention, SQL injection protection
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, CSP
- **CORS Protection**: Configurable allowed origins
- **Password Security**: Bcrypt hashing, minimum complexity requirements
- **Audit Logging**: Complete action trail for compliance
- **Secret Management**: Environment-based, production validation

---

## Pricing Tiers

| Tier           | Monthly | Images    | Video      | Features                       |
|------          |---------|--------   |-------     |----------                      |
| **Free**       | $0      | 100       | 5 min      | Basic analysis                 |
| **Starter**    | $49     | 2,000     | 30 min     | Standard analysis              |
| **Professional** | $149  | 10,000    | 120 min    | All analysis modes, API access |
| **Business**   | $399    | 50,000    | 500 min    | Multi-user, priority support   |
| **Enterprise** | Custom  | Unlimited | Unlimited  | SSO, SLA, dedicated support    |

---

## Quick Links

- **Setup Guide**: See [SETUP.md](SETUP.md)
- **Deployment & Running**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **API Documentation**: See [docs/API_GUIDE.md](docs/API_GUIDE.md)
- **On-Premise Deployment**: See [docs/ON_PREMISE_DEPLOYMENT.md](docs/ON_PREMISE_DEPLOYMENT.md)
- **Swagger Docs**: http://localhost:5001/api/docs (when running)

---

## Python SDK

```python
from visionai import VisionAIClient

client = VisionAIClient(base_url="https://api.yourdomain.com")
client.login("user@example.com", "password")

# Analyze an image
result = client.analyze_image("photo.jpg")
print(f"Found {len(result.detections)} objects")

# Batch processing
job = client.submit_batch(["img1.jpg", "img2.jpg", "img3.jpg"])
results = client.wait_for_batch(job.id)
```

---

## Version

- **Current**: v4.0.0
- **Last Updated**: January 2026

---

## Changelog

### v4.0.0 (January 2026) - Market Ready Release
- **Multi-Provider LLM**: Added OpenAI GPT-4V and Anthropic Claude with automatic fallback
- **Activity Detection**: Zone-based monitoring, intrusion detection, crowd analysis
- **People Counting**: Unique tracking, entry/exit counting, heatmaps, dwell time
- **Multi-Tenancy**: Organizations, team management, API keys, usage quotas
- **Billing Integration**: Stripe integration with tiered pricing
- **Privacy Compliance**: GDPR/CCPA endpoints, data export/deletion
- **Enterprise Features**: Audit logging, enhanced security, on-premise deployment guide
- **Monitoring**: Sentry error tracking, detailed health checks
- **Python SDK**: Official SDK for API integration
- **Security Hardening**: File validation with magic numbers, production secret enforcement

### v3.0.0 (December 2025)
- Added Smart Analysis Engine with Decision Engine
- Unified analysis endpoint (no more manual mode selection)
- Added batch processing with cloud storage polling
- Reorganized backend into modular services
- Removed deprecated Mangrove and Plantation modules

---

**Built with AI for a Smarter World**
