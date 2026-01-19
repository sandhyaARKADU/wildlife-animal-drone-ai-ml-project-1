# EcoScan Drone AI - Setup Guide

Complete first-time setup instructions for the EcoScan platform.

---

## Prerequisites

| Software | Version | Download |
|----------|---------|----------|
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| MySQL | 8.0+ | https://dev.mysql.com/downloads |
| Git | Latest | https://git-scm.com |

### Required API Keys

1. **Google Gemini API Key** (Required)
   - Get from: https://aistudio.google.com/app/apikey
   
2. **Google Maps API Key** (Optional)
   - Get from: https://console.cloud.google.com

---

## Step 1: Clone Repository

```bash
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project
```

---

## Step 2: Database Setup

### Install MySQL

**macOS:**
```bash
brew install mysql
brew services start mysql
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
```

**Windows:**
Download installer from https://dev.mysql.com/downloads/installer/

### Create Database

```bash
mysql -u root -p
```

```sql
CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ecoscan'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON ecoscan_db.* TO 'ecoscan'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Run Migrations

```bash
cd backend

# Run all migrations in order
mysql -u ecoscan -p ecoscan_db < database/init.sql
mysql -u ecoscan -p ecoscan_db < database/migrations/004_complete_schema.sql
mysql -u ecoscan -p ecoscan_db < database/migrations/007_add_batch_jobs.sql
```

---

## Step 3: Backend Setup

### Create Virtual Environment

```bash
cd backend
python -m venv venv

# Activate (macOS/Linux)
source venv/bin/activate

# Activate (Windows)
.\venv\Scripts\activate
```

### Install Dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Configure Environment

Create `backend/.env` file:

```env
# Application
APP_NAME=EcoScan Drone AI
VERSION=3.0.0
DEBUG=true
ENVIRONMENT=development

# Security (generate secure keys)
SECRET_KEY=your-secret-key-at-least-32-characters
JWT_SECRET_KEY=your-jwt-secret-at-least-32-characters
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60

# Database
DATABASE_URL=mysql+pymysql://ecoscan:your_password@localhost:3306/ecoscan_db

# AI Services (Required)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash-exp

# Google Maps (Optional)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Server
HOST=0.0.0.0
PORT=5001
```

**Generate secure keys:**
```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

---

## Step 4: Frontend Setup

### Install Dependencies

```bash
cd frontend
npm install
```

### Configure Environment (Optional)

Create `frontend/.env` if needed:

```env
VITE_API_URL=http://localhost:5001/api/v1
```

---

## Step 5: Verify Setup

### Start Backend

```bash
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload
```

Expected output:
```
INFO:     Uvicorn running on http://0.0.0.0:5001
INFO:     Application startup complete.
[OK] Database connected
[OK] Analysis Engine: Decision Engine + ML/LLM Orchestrator
[OK] Batch Processing: Available at /api/v1/batch
```

### Start Frontend (New Terminal)

```bash
cd frontend
npm run dev
```

Expected output:
```
VITE v5.x.x ready in xxx ms
Local: http://localhost:5173/
```

### Test Access

| URL | Purpose |
|-----|---------|
| http://localhost:5173 | Frontend Application |
| http://localhost:5001/api/docs | API Documentation (Swagger) |
| http://localhost:5001/health | Health Check |

---

## Step 6: Verify Smart Analysis Engine

Test the automatic analysis method selection:

```bash
# Upload an image - method will be auto-selected
curl -X POST http://localhost:5001/api/v1/analyze/image \
  -F "file=@test_image.jpg" \
  -F "mission_id=test-mission-001"
```

Response will include:
```json
{
  "success": true,
  "analysis_method": "hybrid",
  "decision_factors": {
    "complexity": 0.65,
    "scene_type": "nature",
    "estimated_objects": 5
  }
}
```

---

## Troubleshooting

### Database Connection Error

```
Error: Can't connect to MySQL server
```

**Solution:**
1. Check MySQL is running: `sudo systemctl status mysql`
2. Verify credentials in `.env` match database user
3. Test connection: `mysql -u ecoscan -p ecoscan_db`

### Gemini API Error

```
API key not valid
```

**Solution:**
1. Verify `GEMINI_API_KEY` in `.env` is correct
2. Check API key has proper permissions at https://aistudio.google.com

### Module Not Found Errors

```
ModuleNotFoundError: No module named 'xyz'
```

**Solution:**
1. Ensure virtual environment is activated
2. Run: `pip install -r requirements.txt`

### CORS Errors

```
Access-Control-Allow-Origin error
```

**Solution:**
Add frontend URL to `CORS_ORIGINS` in `.env`:
```env
CORS_ORIGINS=http://localhost:5173
```

### ML Models Not Loading

```
ModuleNotFoundError: ultralytics
```

**Solution:**
```bash
pip install ultralytics
```

### Decision Engine Errors

```
Required imaging libraries not available
```

**Solution:**
```bash
pip install numpy pillow opencv-python
```

---

## Backend Module Structure

After setup, the backend has the following module structure:

```
backend/app/
├── core/                    # Smart Analysis Engine
│   ├── decision_engine.py   # Analyzes images, selects method
│   ├── analysis_orchestrator.py  # Coordinates ML/LLM
│   └── exceptions.py
├── services/
│   ├── ml/                  # ML Services
│   │   ├── detector.py      # YOLO object detection
│   │   ├── scene_analyzer.py
│   │   └── model_manager.py
│   ├── llm/                 # LLM Services
│   │   └── gemini_service.py
│   ├── batch/               # Batch Processing
│   │   ├── processor.py
│   │   ├── poller.py
│   │   └── scheduler.py
│   └── assets/              # Asset Management
│       └── manager.py
└── api/                     # API Routes
    ├── analysis.py          # Unified /analyze endpoints
    ├── batch.py             # /batch endpoints
    └── reports.py           # /reports endpoints
```

---

## Next Steps

Once setup is complete, see [DEPLOYMENT.md](DEPLOYMENT.md) for:
- Running the application
- Production deployment
- AWS cloud deployment

---

**Setup Complete!**
