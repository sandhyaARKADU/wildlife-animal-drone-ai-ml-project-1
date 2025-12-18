# Project Context — Wildlife Animal Drone AI/ML Project

**Last Updated**: 2025-12-17  
**Purpose**: This file serves as a comprehensive context reference for future LLM conversations about this project.

---

## Project Overview

**EcoScan Drone AI** is a full-stack application for AI-assisted wildlife detection from drone imagery/video. The system provides:
- **Frontend**: React/TypeScript web application
- **Backend**: Python/Flask REST API
- **Database**: MySQL for persistent storage
- **AI**: Google Gemini Vision for wildlife detection
- **Storage**: Multi-provider cloud storage integration (S3, Google Drive, Azure)
- **Maps**: Google Maps for animal location visualization

### Current Status
- ✅ **POC Phase Complete**: Core frontend functionality
- ✅ **Backend Service Created**: Flask API with all endpoints
- ✅ **Storage Integration**: S3, Google Drive, Azure Blob support
- ✅ **Google Maps Integration**: Location tracking and heatmaps
- ✅ **System Design**: HLD, LLD, and interactive flows documented

---

## Technology Stack

### Frontend
- **React 19.2.0** with TypeScript
- **Vite 7.2.4** (build tool and dev server)
- **TypeScript 5.9.3** with strict type checking
- **Tailwind CSS v4.1.18** for styling
- **Recharts 3.5.1** for analytics charts
- **Google Maps JavaScript API** for map visualization

### Backend
- **Python 3.11+**
- **Flask 3.1.0** (web framework)
- **Flask-SQLAlchemy 3.1.1** (ORM)
- **Flask-JWT-Extended 4.7.1** (authentication)
- **Flask-CORS 5.0.0** (cross-origin support)
- **Flask-Migrate 4.0.7** (database migrations)

### Database
- **MySQL 8.0+** with PyMySQL driver

### AI/ML
- **google-genai 1.0.0** (Gemini API client)
- **OpenCV 4.10.0** (video frame extraction)
- **Pillow 11.1.0** (image processing)

### Cloud Storage
- **boto3 1.35.0** (AWS S3)
- **google-api-python-client 2.150.0** (Google Drive)
- **azure-storage-blob 12.23.1** (Azure Blob)

### Maps
- **googlemaps 4.10.0** (Python client for geocoding)
- **Google Maps JavaScript API** (frontend)

---

## Project Structure

```
wildlife-animal-drone-ai-ml-project/
├── backend/                        # Python Flask Backend
│   ├── app/
│   │   ├── __init__.py            # Flask app factory
│   │   ├── api/                   # API route blueprints
│   │   │   ├── __init__.py        # Blueprint registration
│   │   │   ├── auth.py            # Authentication routes
│   │   │   ├── missions.py        # Mission CRUD routes
│   │   │   ├── detections.py      # Detection routes
│   │   │   ├── storage.py         # Cloud storage routes
│   │   │   ├── locations.py       # Google Maps routes
│   │   │   └── analysis.py        # AI analysis routes
│   │   ├── models/                # SQLAlchemy models
│   │   │   ├── user.py
│   │   │   ├── mission.py
│   │   │   ├── detection.py
│   │   │   ├── location.py
│   │   │   └── storage_config.py
│   │   └── services/              # Business logic
│   │       ├── storage_service.py # Multi-provider storage
│   │       ├── ai_service.py      # Gemini AI integration
│   │       ├── geomap_service.py  # Google Maps integration
│   │       └── mission_service.py # Mission orchestration
│   ├── database/
│   │   └── init.sql               # Database initialization
│   ├── config.py                  # Configuration classes
│   ├── requirements.txt           # Python dependencies
│   ├── run.py                     # Application entry point
│   └── env.example                # Environment template
│
├── src/                           # React Frontend
│   ├── App.tsx                    # Main application component
│   ├── main.tsx                   # React entry point
│   ├── index.css                  # Global styles + Tailwind
│   ├── types.ts                   # TypeScript definitions
│   ├── components/
│   │   ├── DashboardView.tsx      # Live operations dashboard
│   │   ├── VideoAnalyzer.tsx      # Media upload & analysis
│   │   ├── DetectionList.tsx      # Recent detections list
│   │   ├── RadarMap.tsx           # Radar-style visualization
│   │   ├── StatsPanel.tsx         # Population statistics
│   │   ├── AnalyticsView.tsx      # Analytics dashboard
│   │   └── ReportsView.tsx        # Mission reports & export
│   └── services/
│       ├── geminiService.ts       # Direct Gemini API (POC)
│       └── apiService.ts          # Backend API client
│
├── docs/                          # Documentation
│   ├── SYSTEM_DESIGN.md           # HLD, LLD, architecture
│   ├── INTERACTIVE_FLOW.md        # User journey flows
│   ├── CUSTOMER_POC_APPROVAL_PACK.md
│   ├── ARCHITECTURE_AND_SCALING.md
│   ├── ROADMAP_AND_FUTURE_PLAN.md
│   └── screenshots/               # Demo screenshots
│
├── PROJECT_CONTEXT.md             # This file
├── PROJECT_MEMORY.md              # Decisions and learnings
├── package.json                   # Frontend dependencies
├── vite.config.ts                 # Vite configuration
├── postcss.config.js              # PostCSS (Tailwind v4)
└── tsconfig.json                  # TypeScript config
```

---

## Architecture Overview

### System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         ECOSCAN DRONE AI                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────────┐         ┌─────────────────┐                       │
│  │   React Frontend │◄───────│   Flask Backend │                       │
│  │   (Vite + TS)    │  REST  │   (Python)      │                       │
│  └─────────────────┘   API   └────────┬────────┘                       │
│                                       │                                 │
│                          ┌────────────┼────────────┐                   │
│                          │            │            │                    │
│                          ▼            ▼            ▼                    │
│                    ┌──────────┐ ┌──────────┐ ┌──────────┐              │
│                    │  MySQL   │ │ Gemini   │ │  Cloud   │              │
│                    │ Database │ │   AI     │ │ Storage  │              │
│                    └──────────┘ └──────────┘ └──────────┘              │
│                                                    │                    │
│                                      ┌─────────────┼─────────────┐     │
│                                      │             │             │      │
│                                      ▼             ▼             ▼      │
│                                  ┌───────┐   ┌─────────┐   ┌───────┐  │
│                                  │  S3   │   │ GDrive  │   │ Azure │  │
│                                  └───────┘   └─────────┘   └───────┘  │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    Google Maps Integration                       │   │
│  │  • Location markers  • Heatmaps  • Species tracking  • Clusters │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Media Ingestion**
   - Direct upload via frontend
   - Import from S3/Google Drive/Azure
   - GPS extraction from EXIF metadata

2. **AI Processing**
   - Frame extraction (for videos)
   - Gemini Vision API analysis
   - Structured JSON response with bounding boxes

3. **Data Storage**
   - Detections saved to MySQL
   - Thumbnails to local/cloud storage
   - Locations with coordinates for mapping

4. **Visualization**
   - Real-time detection list
   - Google Maps with markers/heatmaps
   - Analytics charts
   - Export to JSON/CSV/GeoJSON

---

## Backend API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register user |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/refresh` | Refresh token |
| GET | `/api/v1/auth/me` | Get current user |

### Missions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/missions` | List missions |
| POST | `/api/v1/missions` | Create mission |
| GET | `/api/v1/missions/{id}` | Get mission |
| PUT | `/api/v1/missions/{id}` | Update mission |
| DELETE | `/api/v1/missions/{id}` | Delete mission |
| GET | `/api/v1/missions/{id}/export` | Export data |

### Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/analyze/image` | Analyze image |
| POST | `/api/v1/analyze/video` | Analyze video |
| POST | `/api/v1/analyze/batch` | Batch analysis |
| POST | `/api/v1/analyze/preview` | Preview only |

### Detections
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/detections` | List with filters |
| GET | `/api/v1/detections/{id}` | Get detection |
| PUT | `/api/v1/detections/{id}` | Update |
| DELETE | `/api/v1/detections/{id}` | Delete |
| GET | `/api/v1/detections/summary` | Statistics |

### Storage
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/storage/configs` | List configs |
| POST | `/api/v1/storage/configs` | Add config |
| GET | `/api/v1/storage/{id}/list` | List files |
| POST | `/api/v1/storage/{id}/import` | Import files |

### Locations (Google Maps)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/locations` | GeoJSON data |
| GET | `/api/v1/locations/heatmap` | Heatmap data |
| GET | `/api/v1/locations/tracking/{species}` | Tracking path |
| GET | `/api/v1/locations/clusters` | Clustered markers |

---

## Database Schema

### Core Tables

- **users**: Authentication and user profiles
- **missions**: Analysis sessions grouping detections
- **detections**: Wildlife detection records
- **bounding_boxes**: Detection regions in images
- **locations**: GPS coordinates for Google Maps
- **storage_configs**: Cloud storage configurations

### Key Relationships

```
users 1:N missions
missions 1:N detections
detections 1:N bounding_boxes
detections 1:1 locations
users 1:N storage_configs
```

---

## Key Services

### StorageService
Multi-provider abstraction for cloud storage:
- `S3StorageService` - AWS S3
- `GoogleDriveStorageService` - Google Drive
- `AzureBlobStorageService` - Azure Blob
- `LocalStorageService` - Local filesystem
- `StorageFactory` - Provider instantiation

### AIService
Gemini Vision integration:
- `analyze_image()` - Single image analysis
- `analyze_video()` - Video frame extraction + analysis
- `extract_frames()` - OpenCV frame extraction
- `extract_gps_from_image()` - EXIF GPS parsing
- `create_thumbnail()` - Thumbnail generation

### GeoMapService
Google Maps integration:
- `add_location()` - Store coordinates
- `get_locations_geojson()` - GeoJSON export
- `get_heatmap_data()` - Heatmap visualization
- `get_tracking_path()` - Species movement tracking
- `cluster_locations()` - Marker clustering
- `reverse_geocode()` - Address lookup

### MissionService
Mission orchestration:
- `create_mission()` - Initialize mission
- `process_uploaded_file()` - Full analysis pipeline
- `import_from_storage()` - Cloud import + analysis
- `get_mission_statistics()` - Summary stats
- `export_detections()` - JSON/CSV/GeoJSON export

---

## Configuration

### Frontend Environment (`.env`)
```env
VITE_API_KEY=your-gemini-api-key
VITE_API_URL=http://localhost:5000/api/v1
VITE_GOOGLE_MAPS_KEY=your-maps-key
```

### Backend Environment (`.env`)
```env
# Flask
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret

# Database
DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/ecoscan_db

# AI
GEMINI_API_KEY=your-gemini-key

# Google Maps
GOOGLE_MAPS_API_KEY=your-maps-key

# Storage (optional)
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
S3_BUCKET=your-bucket
```

---

## Build & Run Commands

### Frontend
```bash
npm install          # Install dependencies
npm run dev          # Development server (port 5173)
npm run build        # Production build
npm run preview      # Preview production build
```

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run.py        # Development server (port 5000)
```

### Database
```bash
mysql -u root -p < backend/database/init.sql
```

---

## Documentation Files

| File | Description |
|------|-------------|
| `docs/SYSTEM_DESIGN.md` | HLD, LLD, architecture diagrams |
| `docs/INTERACTIVE_FLOW.md` | User journey flows |
| `docs/CUSTOMER_POC_APPROVAL_PACK.md` | Customer-facing POC proposal |
| `docs/ARCHITECTURE_AND_SCALING.md` | Scaling and production plan |
| `docs/ROADMAP_AND_FUTURE_PLAN.md` | Product roadmap |
| `backend/README.md` | Backend setup and API docs |

---

## Important Notes

1. **Type-only imports**: Use `import type` for TypeScript types
2. **Tailwind v4**: CSS-based config, use `@import "tailwindcss";`
3. **CORS**: Backend allows frontend origins via Flask-CORS
4. **JWT Auth**: All backend routes (except auth) require Bearer token
5. **User preference**: User prefers to run commands manually

---

## Next Steps (From Roadmap)

- **Phase 1 Pilot**: Customer data integration, accuracy validation
- **Phase 2 Production**: Secure deployment, RBAC, audit logging
- **Phase 3 Scale**: Job queues, real-time streaming, enterprise SSO
