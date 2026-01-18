# EcoScan Drone AI

**AI-Powered Wildlife Detection and Environmental Analysis Platform**

---

## Overview

EcoScan Drone AI is a comprehensive platform for analyzing drone footage and images for wildlife detection, environmental assessment, and ecosystem health monitoring. It combines Google Gemini AI with YOLO11 machine learning models to provide accurate, real-time object detection and analysis.

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Universal Object Detection** | Detect animals, vehicles, buildings, people, text, and more |
| **Multiple Analysis Modes** | LLM (Gemini), ML (YOLO11), or Hybrid mode |
| **Environment Comparison** | Compare two images to detect changes over time |
| **Mangrove Health Analysis** | Specialized health assessment for mangrove forests |
| **Data Persistence** | All analyses automatically saved to database |
| **Cloud Storage Integration** | AWS S3, Google Drive, Azure Blob support |
| **REST API** | Complete API for integration with other systems |

---

## Technology Stack

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **Database**: MySQL 8.0+ with SQLAlchemy ORM
- **AI**: Google Gemini API
- **ML**: YOLO11 (Ultralytics)
- **Authentication**: JWT tokens

### Frontend
- **Framework**: React 19 with TypeScript
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Charts**: Recharts

---

## Project Structure

```
oyp/
├── backend/                 # FastAPI Backend
│   ├── app/
│   │   ├── api/            # API route handlers
│   │   ├── models/         # SQLAlchemy database models
│   │   ├── services/       # Business logic & AI services
│   │   └── utils/          # Utilities & security
│   ├── database/           # SQL migrations
│   └── requirements.txt
│
├── frontend/               # React Frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   └── types/          # TypeScript types
│   └── package.json
│
├── README.md               # This file
├── SETUP.md                # First-time setup guide
└── DEPLOYMENT.md           # Running & AWS deployment
```

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/analyze/image` | POST | Analyze single image |
| `/api/v1/analyze/video` | POST | Analyze video file |
| `/api/v1/analyze/batch` | POST | Batch analyze images |
| `/api/v1/environment/compare/images` | POST | Compare two images |
| `/api/v1/analyze/history` | GET | Get analysis history |

---

## Analysis Modes

| Mode | Engine | Use Case |
|------|--------|----------|
| **LLM** | Google Gemini | Detailed scene understanding with descriptions |
| **ML** | YOLO11 | Fast real-time detection with bounding boxes |
| **Hybrid** | Both | ML speed combined with LLM intelligence |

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
- Security headers
- CORS protection
- Password hashing (bcrypt)

---

## Quick Links

- **Setup Guide**: See [SETUP.md](SETUP.md)
- **Deployment & Running**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **API Documentation**: http://localhost:5001/api/docs (when running)

---

## Version

- **Current**: v2.0.0
- **Last Updated**: January 2026

---

**Built with AI for Environmental Conservation**
