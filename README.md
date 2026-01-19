# EcoScan Drone AI

**AI-Powered Wildlife Detection and Environmental Analysis Platform**

---

## Overview

EcoScan Drone AI is a comprehensive platform for analyzing drone footage and images for wildlife detection, environmental assessment, and ecosystem health monitoring. It features a **Smart Analysis Engine** that automatically selects the best analysis method (ML, LLM, or Hybrid) based on image characteristics.

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Smart Analysis Engine** | Decision Engine auto-selects ML, LLM, or Hybrid mode based on image characteristics |
| **Universal Object Detection** | Detect animals, vehicles, buildings, people, text, and more |
| **Environment Comparison** | Compare two images to detect changes over time |
| **Batch Processing** | Process multiple images from cloud storage automatically |
| **Data Persistence** | All analyses automatically saved to database |
| **Cloud Storage Integration** | AWS S3, Google Drive, Azure Blob, Google Cloud Storage |
| **REST API** | Complete API for integration with other systems |
| **Comprehensive Reports** | Dashboard analytics, export to CSV/JSON |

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
│   ├── llm/                 # LLM Services (Gemini)
│   ├── batch/               # Batch Processing
│   └── assets/              # Asset Management
└── api/
    ├── analysis.py          # Unified analysis endpoints
    ├── batch.py             # Batch processing endpoints
    └── reports.py           # Analytics & reporting
```

---

## Technology Stack

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **Database**: MySQL 8.0+ with SQLAlchemy ORM
- **AI**: Google Gemini API (gemini-2.0-flash-exp)
- **ML**: YOLO11 Medium (Ultralytics)
- **Authentication**: JWT tokens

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
| `/api/v1/analyze/video` | POST | Analyze video frames |
| `/api/v1/analyze/batch` | POST | Batch analyze multiple images |
| `/api/v1/analyze/methods` | GET | Get available analysis methods |
| `/api/v1/analyze/history` | GET | Get analysis history |

### Batch Processing

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/batch/analyze` | POST | Batch analyze uploaded files |
| `/api/v1/batch/storage/{id}` | POST | Process files from cloud storage |
| `/api/v1/batch/jobs/{id}` | GET | Get batch job status |
| `/api/v1/batch/poll/{id}` | POST | Poll storage for new files |

### Environment & Reports

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/environment/compare/images` | POST | Compare two images |
| `/api/v1/reports/dashboard` | GET | Dashboard statistics |
| `/api/v1/reports/detections` | GET | Detection history |
| `/api/v1/reports/export` | GET | Export data (CSV/JSON) |

---

## Analysis Method Selection

The Decision Engine analyzes these image characteristics:

| Factor | Impact |
|--------|--------|
| **Image Size** | Smaller images → ML for speed |
| **Complexity** | High edge density → Hybrid |
| **Scene Type** | Nature/wildlife → LLM |
| **Color Distribution** | Urban gray → ML |
| **Estimated Objects** | Many objects → Hybrid |

---

## Cost Estimation (Monthly)

| Scale | Users | Images/Month | Estimated Cost |
|-------|-------|--------------|----------------|
| Starter | 1-10 | 1,000 | $50 - $150 |
| Small | 10-50 | 10,000 | $200 - $500 |
| Medium | 50-200 | 50,000 | $800 - $2,000 |
| Enterprise | 200+ | 200,000+ | $3,000 - $10,000+ |

---

## Security Features

- JWT authentication
- Rate limiting
- Input validation
- Security headers (X-Content-Type-Options, X-Frame-Options, CSP)
- CORS protection
- Password hashing (bcrypt)

---

## Quick Links

- **Setup Guide**: See [SETUP.md](SETUP.md)
- **Deployment & Running**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **API Documentation**: http://localhost:5001/api/docs (when running)

---

## Version

- **Current**: v3.0.0
- **Last Updated**: January 2026

---

## Changelog (v3.0.0)

- Added Smart Analysis Engine with Decision Engine
- Unified analysis endpoint (no more manual mode selection)
- Added batch processing with cloud storage polling
- Reorganized backend into modular services
- Removed deprecated Mangrove and Plantation modules
- Enhanced scene analysis with complexity detection
- Added comprehensive reporting and analytics

---

**Built with AI for Environmental Conservation**
