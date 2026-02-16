# VisionAI Platform

**Enterprise-Grade AI-Powered Video Analytics Platform**

[![Version](https://img.shields.io/badge/version-4.1.0-blue.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![API](https://img.shields.io/badge/API-85%2B%20endpoints-green.svg)](docs/API_GUIDE.md)

---

## Why VisionAI?

**The only video analytics platform with Hybrid AI (ML + LLM) and automatic method selection.**

| Traditional Analytics | VisionAI Platform |
|----------------------|-------------------|
| Limited to trained object classes | Detect and describe **any** object |
| Single AI provider (single point of failure) | Multi-provider LLM with **automatic failover** |
| Manual configuration required | **Smart Analysis Engine** auto-selects best method |
| Basic object detection | Context-aware **scene understanding** |
| Rigid feature set | Extensible with **85+ API endpoints** |

---

## Platform Highlights

### Hybrid AI Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Smart Analysis Engine                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   YOLO11    │  │   Decision  │  │   Multi-Provider    │  │
│  │  Detection  │──│   Engine    │──│   LLM (Fallback)    │  │
│  │  (Fast ML)  │  │ (Auto-Select)│  │ Gemini→OpenAI→Claude│  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Key Capabilities

| Capability | Description |
|------------|-------------|
| **Smart Analysis** | Auto-selects ML, LLM, or Hybrid based on image characteristics |
| **Streaming Video** | Real-time SSE streaming - see results as each frame completes |
| **Multi-Provider LLM** | Gemini, OpenAI GPT-4V, Anthropic Claude with 99.9% uptime |
| **Activity Detection** | Zone monitoring, intrusion detection, crowd analysis |
| **People Analytics** | Counting, tracking, entry/exit, heatmaps, dwell time |
| **Enterprise Ready** | Multi-tenancy, Stripe billing, GDPR/CCPA compliance |
| **Cloud Integration** | AWS S3, Azure Blob, Google Cloud, Google Drive |
| **Batch Processing** | Scheduled jobs, cloud polling, async processing |
| **Complete API** | 87+ REST endpoints with Python SDK |

---

## Industry Solutions

| Industry | Use Cases | Key Features |
|----------|-----------|--------------|
| **Security & Surveillance** | Intrusion detection, perimeter monitoring, anomaly alerts | Activity detection, zone monitoring, real-time alerts |
| **Retail Analytics** | Customer counting, traffic flow, store optimization | People counting, heatmaps, dwell time analysis |
| **Smart Cities** | Traffic monitoring, crowd management, public safety | Multi-site dashboard, batch processing, analytics |
| **Industrial** | Equipment inspection, safety compliance, defect detection | Anomaly detection, survey mode, reporting |
| **Agriculture** | Crop health, pest detection, livestock monitoring | Environmental analysis, batch processing |
| **Conservation** | Species detection, population monitoring, habitat analysis | Wildlife detection, GPS extraction, temporal comparison |

---

## Enterprise Features

### Security & Compliance

| Feature | Description |
|---------|-------------|
| **Authentication** | JWT tokens + API keys with configurable expiration |
| **Multi-Tenancy** | Organizations, teams, role-based access |
| **Audit Logging** | Complete action trail for compliance |
| **GDPR/CCPA** | Data export, deletion, consent management |
| **Rate Limiting** | Configurable per-endpoint limits |
| **Security Headers** | CSP, X-Frame-Options, XSS protection |

### Deployment Options

| Option | Best For |
|--------|----------|
| **SaaS (Cloud)** | Quick start, managed infrastructure |
| **On-Premise** | Data sovereignty, air-gapped environments |
| **Hybrid** | Cloud processing with local storage |

---

## Quick Start

### 1. Clone & Install

```bash
# Clone repository
git clone https://github.com/your-org/visionai-platform.git
cd visionai-platform

# Backend setup
cd backend
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Backend (.env)
DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/visionai
GEMINI_API_KEY=your-gemini-key
OPENAI_API_KEY=your-openai-key        # Optional fallback
ANTHROPIC_API_KEY=your-anthropic-key  # Optional fallback
STRIPE_API_KEY=your-stripe-key
JWT_SECRET_KEY=your-secret-key
```

### 3. Run

```bash
# Terminal 1: Backend
cd backend
python -m app.main

# Terminal 2: Frontend
cd frontend
npm run dev
```

### 4. Access

- **Frontend**: http://localhost:5173
- **API Docs**: http://localhost:5001/api/docs
- **Health Check**: http://localhost:5001/health

**Full setup, contribution, and testing:** See [docs/SETUP_CONTRIBUTE_AND_TEST.md](docs/SETUP_CONTRIBUTE_AND_TEST.md) for detailed environment setup, database/Redis, contribution guidelines, and manual test scenarios.

---

## SDK Usage

```python
from visionai import VisionAIClient

# Initialize client
client = VisionAIClient(base_url="https://api.yourdomain.com")
client.login("user@example.com", "password")

# Analyze an image (auto method selection)
result = client.analyze_image("photo.jpg")
print(f"Scene: {result.scene_description}")
print(f"Objects: {len(result.detections)} detected")

# People counting
count = client.count_people("store_camera.jpg")
print(f"People count: {count.total}")
print(f"Heatmap available: {count.heatmap_url}")

# Batch processing from S3
job = client.import_from_s3(
    bucket="my-bucket",
    prefix="images/",
    recursive=True
)
results = client.wait_for_job(job.id)
```

---

## API Overview

### Core Analysis

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/analyze/image` | POST | Analyze image with auto method selection |
| `/api/v1/analyze/video` | POST | Analyze video with activity detection |
| `/api/v1/analyze/video/stream` | POST | **Stream** video analysis with real-time SSE events |
| `/api/v1/analyze/batch` | POST | Batch analyze multiple images |

### Security Analytics

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/activity/zones` | POST | Define monitoring zones |
| `/api/v1/activity/detect` | POST | Detect intrusion, crowd, anomalies |
| `/api/v1/counting/analyze` | POST | People counting with heatmaps |

### Enterprise

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/organizations` | CRUD | Multi-tenant organization management |
| `/api/v1/organizations/{id}/api-keys` | CRUD | API key management |
| `/api/v1/privacy/data/export` | GET | GDPR data export |
| `/api/v1/privacy/data` | DELETE | GDPR data deletion |

**[View Full API Documentation →](docs/API_GUIDE.md)**

---

## Technology Stack

### Backend
- **Framework**: FastAPI (Python 3.9+)
- **Database**: MySQL 8.0+ / SQLAlchemy ORM
- **AI/ML**: YOLO11 (Ultralytics) + Multi-Provider LLM
- **LLM Providers**: Google Gemini, OpenAI GPT-4V, Anthropic Claude
- **Authentication**: JWT + API Keys
- **Billing**: Stripe
- **Monitoring**: Sentry, Prometheus

### Frontend
- **Framework**: React 19 + TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Routing**: React Router

---

## Pricing

| Tier | Monthly | API Calls | Video | Features |
|------|---------|-----------|-------|----------|
| **Free** | $0 | 100 images | 5 min | Basic analysis, community support |
| **Starter** | $49 | 2,000 images | 30 min | All analysis modes |
| **Professional** | $149 | 10,000 images | 2 hrs | API access, webhooks |
| **Business** | $399 | 50,000 images | 8 hrs | Multi-user, priority support |
| **Enterprise** | Custom | Unlimited | Unlimited | SSO, SLA, dedicated support, on-premise |

---

## Documentation

| Document | Description |
|----------|-------------|
| [SETUP.md](SETUP.md) | Development environment setup |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production deployment guide |
| [docs/API_GUIDE.md](docs/API_GUIDE.md) | Complete API reference |
| [docs/ON_PREMISE_DEPLOYMENT.md](docs/ON_PREMISE_DEPLOYMENT.md) | On-premise installation |
| [.context/](/.context) | Architecture and design docs |

---

## Architecture

```
visionai-platform/
├── backend/
│   ├── app/
│   │   ├── api/              # 85+ REST endpoints
│   │   ├── core/             # Smart Analysis Engine
│   │   │   ├── decision_engine.py
│   │   │   └── analysis_orchestrator.py
│   │   ├── services/
│   │   │   ├── ml/           # YOLO11 detection
│   │   │   ├── llm/          # Multi-provider LLM
│   │   │   ├── analytics/    # People counting, heatmaps
│   │   │   ├── security/     # Activity detection
│   │   │   ├── billing/      # Stripe integration
│   │   │   ├── batch/        # Async job processing
│   │   │   └── storage/      # Cloud storage providers
│   │   ├── observability/    # Sentry, Prometheus, logging
│   │   └── middleware/       # Auth, rate limiting
│   └── workers/              # Celery background tasks
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   └── services/         # API clients
└── sdk/
    └── python/               # Official Python SDK
```

---

## Version History

### v4.1.0 (February 2026) - Streaming Update
- **Streaming video analysis** with Server-Sent Events (SSE)
- Real-time progressive frame results - no waiting for entire video
- Live progress bar with percentage completion
- Cancellable streaming analysis
- Progressive frame thumbnail display

### v4.0.0 (January 2026) - Market Ready
- Multi-provider LLM with automatic failover
- Activity detection & people counting
- Multi-tenancy with organizations
- Stripe billing integration
- GDPR/CCPA compliance endpoints
- Python SDK
- Enterprise security hardening

### v3.0.0 (December 2025)
- Smart Analysis Engine
- Batch processing with cloud storage
- Modular service architecture

---

## Support

| Channel | For |
|---------|-----|
| **Documentation** | Self-service guides and API reference |
| **GitHub Issues** | Bug reports and feature requests |
| **Email** | support@visionai.com |
| **Enterprise** | Dedicated support with SLA |

---

## License

VisionAI Platform is proprietary software. See [LICENSE](LICENSE) for details.

For enterprise licensing inquiries, contact sales@visionai.com.

---

<p align="center">
  <strong>VisionAI Platform</strong><br>
  Enterprise-Grade AI Video Analytics<br>
  <em>Built with Hybrid AI for a Smarter World</em>
</p>
