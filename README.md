# 🌳 EcoScan - Mangrove Monitoring & Object Detection System

AI-powered analysis system for **mangrove forest health monitoring** and **object detection** from drone imagery.

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![React 19](https://img.shields.io/badge/react-19-blue.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green.svg)](https://fastapi.tiangolo.com/)

---

## 🎯 Core Features

### 1. **Object Detection** 🔍
Detect animals, trees, and other objects in drone footage:
- Upload images or videos
- Automatic object detection and counting
- Bounding box visualization
- Confidence scoring
- AI-generated descriptions

### 2. **Mangrove Health Analysis** 🌳
Monitor mangrove forest health over time:
- Health score (0-100)
- Disease detection (fungal, bacterial, pest, environmental)
- Canopy density measurement
- Leaf color analysis (green/yellow/brown %)
- Defoliation tracking
- Environmental observations

### 3. **Historical Comparison** 📊
Track changes over time for specific geographic areas:
- Month-over-month comparison
- Tree count change tracking
- Health trend analysis
- Disease progression monitoring
- Automatic alert generation
- Timeline visualization

---

## ⚡ Quick Start

### Prerequisites
- MySQL 8.0+
- Python 3.10+
- Node.js 18+
- [Google Gemini API key](https://aistudio.google.com/app/apikey)

### 1. Database Setup

```bash
cd backend
mysql -u root -p ecoscan_db < database/init.sql
mysql -u root -p ecoscan_db < database/migrations/001_create_mangrove_tables_SIMPLE.sql
mysql -u root -p ecoscan_db < database/migrations/002_create_plantation_tables_SIMPLE.sql
```

### 2. Backend Setup

```bash
cd backend

# Create .env file
cat > .env << 'EOF'
GEMINI_API_KEY=your-gemini-api-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
ENVIRONMENT=development
DEBUG=true
EOF

# Install and run
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 5001
```

### 3. Frontend Setup

```bash
cd frontend

# Create .env file
echo "VITE_API_URL=http://localhost:5001/api/v1" > .env

# Install and run
npm install
npm run dev
```

### 4. Open Browser

```
http://localhost:5173
```

---

## 🎬 Usage

### Object Detection

1. Click **"🔍 Object Detection"** tab
2. Upload image or video
3. Click **"Detect Objects"**
4. View results:
   - Species detected
   - Object count
   - Confidence score
   - AI description

### Mangrove Health Analysis

1. Click **"🌳 Mangrove Health"** tab
2. Upload mangrove image
3. Click **"Analyze Mangrove Health"**
4. View results:
   - Health Score (0-100)
   - Tree count
   - Canopy density
   - Leaf color distribution
   - Disease detection
   - AI assessment

### Month-to-Month Comparison

**Setup (one time per area):**
```bash
# Create monitoring area
curl -X POST http://localhost:5001/api/v1/mangrove/areas \
  -F "name=North Zone" \
  -F "center_latitude=10.5" \
  -F "center_longitude=76.5" \
  -F "radius_meters=1000"

# Set baseline (after first analysis)
curl -X POST http://localhost:5001/api/v1/mangrove/areas/{area_id}/set-baseline \
  -F "detection_id={detection_id}"
```

**Monthly Analysis:**
1. Upload new image
2. Select area from dropdown
3. Analyze
4. System automatically compares with baseline
5. View changes and alerts

---

## 🏗️ System Architecture

```
┌─────────────────────────────────┐
│  Frontend (React + TypeScript)  │
│  • ObjectDetector               │
│  • MangroveAnalyzer             │
│  • MangroveHealthDashboard      │
└─────────────────────────────────┘
              ↓ REST API
┌─────────────────────────────────┐
│  Backend (FastAPI + Python)     │
│  • /api/v1/analyze/*            │
│  • /api/v1/mangrove/*           │
│  • /api/v1/plantation/*         │
└─────────────────────────────────┐
              ↓
┌─────────────────────────────────┐
│  Google Gemini Vision AI        │
│  • Object detection             │
│  • Health assessment            │
│  • Disease identification       │
└─────────────────────────────────┘
              ↓
┌─────────────────────────────────┐
│  Database (MySQL)               │
│  • detections                   │
│  • mangrove_detections          │
│  • areas                        │
│  • historical_comparisons       │
└─────────────────────────────────┘
```

### Tech Stack
- **Backend**: FastAPI, SQLAlchemy, Google Gemini Vision
- **Frontend**: React 19, TypeScript, Tailwind CSS, Recharts
- **Database**: MySQL 8+
- **AI**: Google Gemini 2.0 Flash

---

## 📁 Project Structure

```
├── backend/
│   ├── app/
│   │   ├── api/                 # FastAPI endpoints
│   │   │   ├── analysis.py     # Object detection
│   │   │   ├── mangrove.py     # Mangrove health
│   │   │   ├── plantation.py   # Growth tracking
│   │   │   └── auth.py         # Authentication
│   │   ├── models/              # Database models
│   │   ├── services/            # AI & business logic
│   │   └── main.py             # App entry point
│   └── database/               # SQL migrations
│
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ObjectDetector.tsx
│       │   └── mangrove/
│       │       ├── MangroveAnalyzer.tsx
│       │       └── MangroveHealthDashboard.tsx
│       ├── services/
│       │   ├── mangroveService.ts
│       │   └── plantationService.ts
│       └── types/
│           └── mangrove.ts
│
└── README.md (this file)
```

---

## 📊 API Endpoints

### Object Detection
```
POST /api/v1/analyze/image  - Detect objects in image
POST /api/v1/analyze/video  - Analyze video frames
POST /api/v1/analyze/batch  - Batch process multiple images
```

### Mangrove Analysis
```
POST /api/v1/mangrove/analyze/image          - Analyze health
POST /api/v1/mangrove/analyze/video          - Analyze video
GET  /api/v1/mangrove/detections             - List detections
GET  /api/v1/mangrove/health/summary         - Health statistics
GET  /api/v1/mangrove/areas/{id}/timeline    - Historical timeline
POST /api/v1/mangrove/areas/{id}/set-baseline - Set baseline
```

### Plantation Tracking
```
POST /api/v1/plantation/projects              - Create project
POST /api/v1/plantation/analyze-growth        - Track growth
GET  /api/v1/plantation/projects/{id}/timeline - View timeline
GET  /api/v1/plantation/projects/{id}/report   - Generate report
```

**Full API Documentation:** http://localhost:5001/api/docs

---

## 🔑 Configuration

### Backend (.env)
```env
GEMINI_API_KEY=your-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=generate-random-key
JWT_SECRET_KEY=generate-random-key
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5001/api/v1
```

---

## 🐛 Troubleshooting

### Backend won't start
- Check MySQL is running: `mysql -V`
- Verify `.env` file has `GEMINI_API_KEY`
- Check database exists: `mysql -u root -p -e "SHOW DATABASES;"`

### Frontend errors
- Run `npm install` in frontend directory
- Check `.env` file has `VITE_API_URL`
- Verify backend is running on port 5001

### Analysis fails
- Verify Gemini API key is valid
- Check backend logs for specific error
- Ensure image/video is clear quality

---

## 💰 Costs

- **Development**: Free (localhost)
- **Gemini API**: ~$0.002-0.003 per image
- **Monthly (1000 images)**: ~$2-3

---

## 📖 Documentation

- **Setup Guide**: `SETUP.md`
- **Detailed Guide**: `FINAL_SETUP_GUIDE.md`
- **API Docs**: http://localhost:5001/api/docs (when running)

---

## ✅ System Status

**Current Version: 1.0**  
**Status: Production Ready**

Features:
- ✅ Object detection (animals, trees)
- ✅ Mangrove health analysis
- ✅ Historical comparison
- ✅ Growth tracking
- ✅ Alert system

---

**Built for conservation and environmental monitoring** 🌍🌳📊
