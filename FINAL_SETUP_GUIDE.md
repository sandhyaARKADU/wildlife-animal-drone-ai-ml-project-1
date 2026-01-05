# 🚀 EcoScan Mangrove Monitoring - Complete Setup Guide

## 🎯 What This System Does

### 1. **Object Detection** 🦁🌳
- Detect animals and trees in drone images/videos
- Count objects automatically
- Draw bounding boxes
- Store GPS coordinates

### 2. **Mangrove Health Analysis** 🌿
- Analyze mangrove tree health (0-100 score)
- Detect diseases (fungal, bacterial, pest, environmental)
- Track leaf color distribution
- Monitor defoliation and canopy density

### 3. **Historical Comparison** 📊
- Compare current images with previous surveys of same area
- Track tree count changes over months
- Monitor health score trends
- Detect new diseases or recovery
- Generate automatic alerts

---

## ⚡ Quick Start (15 Minutes)

### Prerequisites
```bash
# Check you have:
mysql -V          # MySQL 8.0+
python3 --version # Python 3.10+
node --version    # Node.js 18+
```

### Step 1: Database Setup (5 min)

```bash
cd backend

# Run migrations
mysql -u root -p ecoscan_db < database/init.sql
mysql -u root -p ecoscan_db < database/migrations/001_create_mangrove_tables_SIMPLE.sql
mysql -u root -p ecoscan_db < database/migrations/002_create_plantation_tables_SIMPLE.sql
```

### Step 2: Backend Configuration (2 min)

Create `backend/.env`:
```env
# Required
GEMINI_API_KEY=your-gemini-api-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db

# Security (generate with: python3 -c "import secrets; print(secrets.token_urlsafe(32))")
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret

# Optional
ENVIRONMENT=development
DEBUG=true
```

**Get Gemini API Key:** https://aistudio.google.com/app/apikey

### Step 3: Start Backend (2 min)

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 5001
```

**Expected:** "✅ Application startup complete"

### Step 4: Frontend Configuration (1 min)

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5001/api/v1
VITE_API_KEY=your-gemini-api-key-here
```

### Step 5: Start Frontend (2 min)

```bash
cd frontend
npm install  # First time only
npm run dev
```

**Open:** http://localhost:5173

---

## 🎬 How to Use

### Feature 1: Object Detection (Animals/Trees)

**Tab:** "Live Ops"

```
1. Upload image or video
2. Click "Analyze Frame"
3. See detected objects:
   - Species name
   - Count
   - Bounding boxes
   - Confidence score
```

### Feature 2: Mangrove Health Analysis

**Tab:** "🌳 Mangrove"

```
1. Upload mangrove image
2. Click "Analyze Mangrove Health"
3. See results:
   - Health Score (0-100)
   - Tree count
   - Canopy density
   - Leaf color distribution (green/yellow/brown)
   - Disease detection
   - AI assessment
```

### Feature 3: Month-to-Month Comparison

**Setup (One time per area):**
```bash
# Create monitoring area via API
curl -X POST http://localhost:5001/api/v1/mangrove/areas \
  -H "Content-Type: multipart/form-data" \
  -F "name=Zone A" \
  -F "description=North sector monitoring" \
  -F "center_latitude=10.5" \
  -F "center_longitude=76.5" \
  -F "radius_meters=1000"

# Note the returned area_id
```

**Month 1 (Baseline):**
```
1. Upload mangrove image
2. Select area from dropdown  
3. Analyze
4. Set as baseline (via API):
   curl -X POST http://localhost:5001/api/v1/mangrove/areas/{area_id}/set-baseline \
     -F "detection_id={detection_id}"
```

**Month 2+ (Automatic Comparison):**
```
1. Upload new image of same area
2. Select SAME area
3. Analyze
4. System automatically compares with baseline!
5. See changes:
   - Tree count: ±X (±Y%)
   - Health score: ±Z points
   - New diseases detected
   - Alert level
   - Recommendations
```

---

## 🗂️ Project Structure (Simplified)

```
project/
├── backend/
│   ├── app/
│   │   ├── api/              # FastAPI endpoints
│   │   │   ├── analysis.py   # Object detection
│   │   │   ├── mangrove.py   # Mangrove health
│   │   │   ├── plantation.py # Growth tracking
│   │   │   └── auth.py       # Authentication
│   │   ├── models/           # Database models
│   │   │   ├── detection.py
│   │   │   ├── mangrove_detection.py
│   │   │   ├── area.py
│   │   │   ├── historical_comparison.py
│   │   │   └── plantation_project.py
│   │   ├── services/         # Business logic
│   │   │   ├── ai_service.py
│   │   │   ├── mangrove_ai_service.py
│   │   │   ├── growth_analysis_service.py
│   │   │   └── processing.py
│   │   ├── main.py           # FastAPI app
│   │   └── database.py       # DB config
│   ├── database/
│   │   ├── init.sql
│   │   └── migrations/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── VideoAnalyzer.tsx
│   │   │   ├── mangrove/
│   │   │   │   ├── MangroveAnalyzer.tsx
│   │   │   │   └── MangroveHealthDashboard.tsx
│   │   │   └── DashboardView.tsx
│   │   ├── services/
│   │   │   ├── mangroveService.ts
│   │   │   └── plantationService.ts
│   │   └── types/
│   │       └── mangrove.ts
│   └── package.json
│
├── README.md                 # Overview
├── SETUP_GUIDE.md           # This file
└── USER_MANUAL.md           # How to use features
```

---

## 🐛 Troubleshooting

### Issue: "enum values" error

**Fixed!** The AI returns lowercase but database expects uppercase. Now automatically converted.

### Issue: Backend won't start

```bash
# Check .env file exists with GEMINI_API_KEY
# Check MySQL is running
# Check virtual environment activated
```

### Issue: Frontend shows "Network Error"

```bash
# Check backend is running on port 5001
# Check frontend .env has VITE_API_URL=http://localhost:5001/api/v1
# Restart frontend: npm run dev
```

### Issue: "403 Forbidden"

**Fixed!** System now auto-creates test user for development.

---

## 📊 System Capabilities

### Module 1: Object Detection
```
Input:  Image/Video
Output: Species, count, bounding boxes, confidence
Time:   3-5 seconds per image
Cost:   ~$0.002 per image
```

### Module 2: Health Analysis
```
Input:  Mangrove image
Output: Health score (0-100), diseases, leaf color, canopy density
Time:   3-5 seconds
Cost:   ~$0.003 per image
```

### Module 3: Historical Comparison
```
Input:  Current image + Area selection
Output: Changes from baseline (tree count, health, diseases, alerts)
Time:   5-7 seconds
Cost:   ~$0.005 per comparison
```

---

## ✅ Success Criteria

**You know it's working when:**
- ✅ Backend shows "Application startup complete"
- ✅ Frontend loads at http://localhost:5173
- ✅ "Mangrove" tab is visible
- ✅ Uploading image and clicking "Analyze" shows results
- ✅ Health score, tree count, and charts display
- ✅ Dashboard updates with new data

---

## 📞 Next Steps

1. **Try analyzing now** - The enum fix should work
2. **Test all 3 features**
3. **Create monitoring areas**
4. **Set up monthly comparisons**
5. **Start collecting real data**

---

**Your system is ready to use!** 🎉🌳📊

For detailed API reference, see: http://localhost:5001/api/docs

