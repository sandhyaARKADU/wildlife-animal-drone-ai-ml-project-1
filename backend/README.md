# EcoScan Drone AI - Backend Service

Python/FastAPI REST API backend for wildlife detection and tracking.

## Features

- **Multi-provider Storage Integration**: AWS S3, Google Drive, Azure Blob, Local filesystem
- **AI Wildlife Detection**: Google Gemini Vision API integration
- **Google Maps Integration**: Real-time animal location tracking and heatmaps
- **MySQL Database**: Persistent storage for missions, detections, and locations
- **JWT Authentication**: Secure API access with role-based permissions
- **RESTful API**: Complete CRUD operations for all resources

## Project Structure

```
backend/
├── app/
│   ├── main.py               # ⭐ FastAPI application entry point
│   ├── database.py           # ⭐ Database configuration
│   ├── __init__.py           # Package initialization
│   ├── api/                  # API route handlers (FastAPI routers)
│   │   ├── __init__.py
│   │   ├── auth.py           # Authentication routes
│   │   ├── missions.py       # Mission CRUD routes
│   │   ├── detections.py     # Detection routes
│   │   ├── storage.py        # Cloud storage routes
│   │   ├── locations.py      # Google Maps routes
│   │   └── analysis.py       # AI analysis routes
│   ├── models/               # SQLAlchemy 2.0 models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── mission.py
│   │   ├── detection.py
│   │   ├── location.py
│   │   ├── storage_config.py
│   │   └── media.py
│   ├── services/             # Business logic
│   │   ├── ai_service.py        # Gemini AI integration
│   │   ├── geomap_service.py    # Google Maps integration
│   │   ├── mission_service.py   # Mission orchestration
│   │   └── storage/             # Multi-provider storage
│   └── auth_utils.py         # JWT & authentication utilities
├── config.py                 # Pydantic settings
├── requirements.txt          # Python dependencies
├── start.sh                  # ⭐ Quick start script
├── HOW_TO_RUN.md             # ⭐ Comprehensive run guide
└── env.example               # Environment variables template
```

## Setup Instructions

### 1. Prerequisites

- Python 3.11+
- MySQL 8.0+
- Google Cloud account with:
  - Gemini API enabled
  - Maps API enabled (optional)

### 2. Create Virtual Environment

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment

```bash
cp env.example .env
# Edit .env with your configuration
```

Required environment variables:
- `DATABASE_URL` - MySQL connection string
- `GEMINI_API_KEY` - Google Gemini API key
- `SECRET_KEY` - Flask secret key
- `JWT_SECRET_KEY` - JWT signing key

Optional:
- `GOOGLE_MAPS_API_KEY` - For reverse geocoding
- AWS/Google Drive/Azure credentials for storage integration

### 5. Create MySQL Database

```sql
CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ecoscan'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON ecoscan_db.* TO 'ecoscan'@'localhost';
FLUSH PRIVILEGES;
```

### 6. Initialize Database

```bash
flask db init
flask db migrate -m "Initial migration"
flask db upgrade
```

### 7. Run Development Server

**Option 1: Using the startup script (easiest)**
```bash
chmod +x start.sh
./start.sh
```

**Option 2: Using Uvicorn directly (recommended)**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

**Option 3: Using Python module**
```bash
python -m app.main
```

Server will start at: `http://localhost:5000`  
API Docs: `http://localhost:5000/api/docs`

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login and get token |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Get current user |

### Missions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/missions` | List missions |
| POST | `/api/v1/missions` | Create mission |
| GET | `/api/v1/missions/{id}` | Get mission |
| PUT | `/api/v1/missions/{id}` | Update mission |
| DELETE | `/api/v1/missions/{id}` | Delete mission |
| GET | `/api/v1/missions/{id}/statistics` | Get statistics |
| GET | `/api/v1/missions/{id}/export` | Export detections |

### Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/analyze/image` | Analyze image |
| POST | `/api/v1/analyze/video` | Analyze video |
| POST | `/api/v1/analyze/batch` | Batch analysis |
| POST | `/api/v1/analyze/preview` | Preview without saving |

### Detections
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/detections` | List detections |
| GET | `/api/v1/detections/{id}` | Get detection |
| PUT | `/api/v1/detections/{id}` | Update detection |
| DELETE | `/api/v1/detections/{id}` | Delete detection |
| GET | `/api/v1/detections/species` | List unique species |
| GET | `/api/v1/detections/summary` | Get summary stats |

### Storage
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/storage/providers` | List providers |
| GET | `/api/v1/storage/configs` | List configurations |
| POST | `/api/v1/storage/configs` | Add configuration |
| GET | `/api/v1/storage/{id}/list` | List files |
| POST | `/api/v1/storage/{id}/import` | Import files |

### Locations (Google Maps)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/locations` | Get locations (GeoJSON) |
| GET | `/api/v1/locations/heatmap` | Get heatmap data |
| GET | `/api/v1/locations/tracking/{species}` | Get tracking path |
| GET | `/api/v1/locations/distribution` | Get species distribution |
| GET | `/api/v1/locations/clusters` | Get clustered locations |
| POST | `/api/v1/locations/reverse-geocode` | Reverse geocode |

## Storage Provider Configuration

### AWS S3
```json
{
  "provider": "s3",
  "name": "My S3 Bucket",
  "config": {
    "access_key_id": "AKIA...",
    "secret_access_key": "...",
    "bucket": "my-bucket",
    "region": "us-east-1"
  }
}
```

### Google Drive
```json
{
  "provider": "gdrive",
  "name": "My Drive Folder",
  "config": {
    "client_id": "xxx.apps.googleusercontent.com",
    "client_secret": "...",
    "refresh_token": "...",
    "folder_id": "folder_id_here"
  }
}
```

### Azure Blob
```json
{
  "provider": "azure",
  "name": "My Azure Container",
  "config": {
    "account_name": "mystorageaccount",
    "account_key": "...",
    "container": "wildlife-footage"
  }
}
```

## Testing

```bash
# Run tests
pytest

# With coverage
pytest --cov=app --cov-report=html
```

## Production Deployment

1. Set `FLASK_ENV=production`
2. Use Gunicorn: `gunicorn -w 4 -b 0.0.0.0:5000 run:app`
3. Configure reverse proxy (nginx)
4. Set up SSL/TLS
5. Use secret manager for credentials

