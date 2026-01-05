# 🌳 EcoScan - Mangrove Monitoring & Wildlife Detection System

AI-powered drone image analysis for **mangrove forest health monitoring** and **wildlife detection**.

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![React 19](https://img.shields.io/badge/react-19-blue.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green.svg)](https://fastapi.tiangolo.com/)

---

## 🎯 What It Does

### 1. **Object Detection** 🦁🌳
- Detect animals and trees in drone footage
- Automatic counting and bounding boxes
- Works with images and videos

### 2. **Mangrove Health Analysis** 🌿
- Analyze tree health (0-100 score)
- Detect diseases (fungal, bacterial, pest, environmental)
- Track canopy density and leaf color
- Monitor defoliation percentage

### 3. **Historical Comparison** 📊
- Compare current state with previous surveys
- Track changes over months/years
- Automatic alert generation
- Month-over-month trend analysis

---

## ⚡ Quick Start (10 Minutes)

### Prerequisites
- MySQL 8.0+
- Python 3.10+
- Node.js 18+
- Google Gemini API key ([Get it here](https://aistudio.google.com/app/apikey))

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
GEMINI_API_KEY=your-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=change-me
JWT_SECRET_KEY=change-me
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

**Click "🌳 Mangrove" tab → Upload image → Click "Analyze"!**

---

## 📊 Features

### Object Detection
- Upload images/videos
- Auto-detect animals and trees
- View bounding boxes
- See confidence scores
- Store results in database

### Mangrove Health
- Health score (0-100)
- Disease detection
- Leaf color analysis (green/yellow/brown %)
- Canopy density measurement
- Environmental observations

### Historical Tracking
- Create monitoring areas
- Set baseline surveys
- Automatic month-to-month comparison
- Change detection (tree count, health, diseases)
- Alert generation (critical/warning/info)
- Timeline visualization

---

## 🏗️ Architecture

```
Frontend (React + TypeScript)
    ↓ REST API
Backend (FastAPI + Python)
    ↓ Google Gemini Vision API
AI Analysis Results
    ↓
Database (MySQL)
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
│   │   ├── api/              # FastAPI endpoints
│   │   ├── models/           # Database models
│   │   ├── services/         # Business logic & AI
│   │   └── main.py          # App entry point
│   ├── database/            # SQL migrations
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API clients
│   │   └── types/           # TypeScript types
│   └── package.json
│
└── README.md (this file)
```

---

## 🎬 Usage Examples

### Example 1: Detect Wildlife

```
1. Go to "Live Ops" tab
2. Upload drone video
3. Click "Auto-Track"
4. See detected animals with bounding boxes
```

### Example 2: Analyze Mangrove Health

```
1. Go to "Mangrove" tab
2. Upload mangrove image
3. Click "Analyze Mangrove Health"
4. See:
   - Health Score: 88/100
   - Tree Count: 500
   - Canopy Density: 95%
   - Diseases: None detected
   - AI Assessment: "Forest in good health..."
```

### Example 3: Month-to-Month Comparison

```
January:
1. Upload image → Analyze → Get Health: 85
2. Set as baseline for area

February (same area):
1. Upload image → Select area → Analyze
2. See automatic comparison:
   - Health: 83 (-2, Stable)
   - Trees: 455 (+5, +1.1%)
   - Alert: Info
   - Trend: Stable
```

---

## 📊 API Endpoints

### Object Detection
```
POST /api/v1/analyze/image  - Detect objects in image
POST /api/v1/analyze/video  - Analyze video frames
```

### Mangrove Analysis
```
POST /api/v1/mangrove/analyze/image          - Analyze health
GET  /api/v1/mangrove/detections             - List results
GET  /api/v1/mangrove/health/summary         - Health stats
GET  /api/v1/mangrove/areas/{id}/timeline    - Historical data
```

### Plantation Tracking
```
POST /api/v1/plantation/projects              - Create project
POST /api/v1/plantation/analyze-growth        - Track growth
GET  /api/v1/plantation/projects/{id}/timeline - Growth timeline
```

**Full API Docs:** http://localhost:5001/api/docs

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check MySQL running
mysql -V

# Check .env file exists with GEMINI_API_KEY
cat backend/.env

# Check virtual environment
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
```

### Frontend won't start
```bash
# Install dependencies
cd frontend
npm install

# Check .env file
cat .env

# Restart
npm run dev
```

### Analysis fails
- **Check Gemini API key** in `backend/.env`
- **Check backend logs** for specific error
- **Verify image is clear** mangrove/wildlife photo

### Database errors
```bash
# Verify tables exist
mysql -u root -p ecoscan_db -e "SHOW TABLES;"

# Should show 14 tables
```

---

## 💰 Costs

- **Gemini API**: ~$0.002-0.003 per image
- **Monthly (1000 images)**: ~$2-3
- **Hosting**: Free (localhost) or $10-50/month (cloud)

---

## 📞 Support

- **API Documentation**: http://localhost:5001/api/docs
- **Setup Guide**: See `FINAL_SETUP_GUIDE.md`
- **Issues**: Check backend terminal logs

---

## 🚀 Current Status

✅ **Both Modules Working**
- Object detection (animals, trees)
- Mangrove health analysis  
- Historical comparison
- Growth tracking

✅ **Production Ready**
- FastAPI backend
- React frontend
- MySQL database
- Google Gemini AI

---

**Built for conservation organizations, wildlife researchers, and environmental monitoring.**

🌳 Monitor mangrove forests • 📊 Track health over time • 🔍 Detect changes early
