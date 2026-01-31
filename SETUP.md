# VisionAI Platform - Setup Guide

Complete first-time setup instructions for the VisionAI Platform (formerly EcoScan Drone AI).

> **Quick Start**: For copy-paste commands to get running fast, see [QUICKSTART.md](QUICKSTART.md)

---

## Prerequisites

| Software | Version | Download |
|----------|---------|----------|
| Python | 3.9+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| Docker | 20+ | https://docker.com |
| Git | Latest | https://git-scm.com |

### Required API Keys

| Service | Required | Purpose | Get From |
|---------|----------|---------|----------|
| **Google Gemini** | Yes | Primary LLM for analysis | https://aistudio.google.com/app/apikey |
| **OpenAI** | No | Fallback LLM | https://platform.openai.com/api-keys |
| **Anthropic** | No | Fallback LLM | https://console.anthropic.com/ |
| **Stripe** | No | Billing (Enterprise) | https://dashboard.stripe.com/apikeys |

---

## Choose Your Setup Method

| Method | Best For | Time | Complexity |
|--------|----------|------|------------|
| **A. Docker Local** | Quick start, testing | 5 min | Easy |
| **B. Manual Setup** | Development, debugging | 15 min | Medium |
| **C. Docker Full Stack** | Production-like testing | 10 min | Easy |

---

## Method A: Docker Local (Recommended for Quick Start)

Uses Docker for MySQL and Redis, runs backend/frontend locally for hot-reload.

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project
```

### Step 2: Start Infrastructure

```bash
# Start MySQL (port 3307) + Redis (port 6379)
docker-compose -f docker-compose.local.yml up -d

# Wait 30 seconds for MySQL to initialize
sleep 30

# Verify services are running
docker ps
```

**Services started:**
| Service | Port | Purpose |
|---------|------|---------|
| MySQL | 3307 | Database |
| Redis | 6379 | Caching |
| Adminer | 8080 | Database UI |
| Redis Insight | 5540 | Redis UI |

### Step 3: Setup Backend

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create environment file
cp env.example .env
```

### Step 4: Configure Environment

Edit `backend/.env`:

```env
# Application
APP_NAME=VisionAI Platform
VERSION=4.0.0
DEBUG=true
ENVIRONMENT=development

# Security (generate with: python -c "import secrets; print(secrets.token_urlsafe(32))")
SECRET_KEY=your-dev-secret-key-minimum-32-characters-long
JWT_SECRET_KEY=your-jwt-secret-key-minimum-32-characters-long
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60

# Database (port 3307 for docker-compose.local.yml)
DATABASE_URL=mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db

# Redis
REDIS_URL=redis://localhost:6379/0

# LLM - Primary (Required)
GEMINI_API_KEY=your-gemini-api-key-here
GEMINI_MODEL=gemini-2.0-flash-exp

# LLM - Fallbacks (Optional)
LLM_PRIMARY_PROVIDER=gemini
LLM_ENABLE_FALLBACK=true
# OPENAI_API_KEY=your-openai-api-key
# ANTHROPIC_API_KEY=your-anthropic-api-key

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Server
HOST=0.0.0.0
PORT=5001
```

### Step 5: Initialize Database

```bash
# Run migrations
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/init.sql
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/migrations/004_complete_schema.sql
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/migrations/007_add_batch_jobs.sql
```

**Alternative: Use Adminer UI**
1. Open http://localhost:8080
2. Server: `mysql`, Username: `ecoscan`, Password: `ecoscan_password`, Database: `ecoscan_db`
3. Click "Import" and upload the SQL files

### Step 6: Start Backend

```bash
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:5001
[OK] Rate limiting enabled
[OK] Request logging middleware enabled
[OK] Structured logging enabled
INFO:     Application startup complete.
```

### Step 7: Setup Frontend (New Terminal)

```bash
cd wildlife-animal-drone-ai-ml-project/frontend

# Install dependencies
npm install

# Create environment file
echo "VITE_API_URL=http://localhost:5001/api/v1" > .env

# Start development server
npm run dev
```

**Expected output:**
```
VITE v5.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
```

### Step 8: Verify Installation

| URL | Purpose | Expected |
|-----|---------|----------|
| http://localhost:5173 | Frontend App | React app loads |
| http://localhost:5001/health | Health Check | `{"status": "healthy"}` |
| http://localhost:5001/api/docs | API Docs | Swagger UI |
| http://localhost:8080 | Database UI | Adminer login |

---

## Method B: Manual Setup (Without Docker)

For development where you want full control over all services.

### Step 1: Install MySQL Locally

**macOS:**
```bash
brew install mysql
brew services start mysql
mysql_secure_installation
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo mysql_secure_installation
```

**Windows:**
Download from https://dev.mysql.com/downloads/installer/

### Step 2: Create Database

```bash
mysql -u root -p
```

```sql
CREATE DATABASE visionai_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'visionai'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON visionai_db.* TO 'visionai'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Step 3: Install Redis (Optional)

**macOS:**
```bash
brew install redis
brew services start redis
```

**Ubuntu/Debian:**
```bash
sudo apt install redis-server
sudo systemctl start redis
```

### Step 4: Setup Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp env.example .env
```

Edit `.env`:
```env
DATABASE_URL=mysql+pymysql://visionai:your_secure_password@localhost:3306/visionai_db
REDIS_URL=redis://localhost:6379/0
GEMINI_API_KEY=your-gemini-api-key
# ... other settings
```

### Step 5: Run Migrations

```bash
mysql -u visionai -p visionai_db < database/init.sql
mysql -u visionai -p visionai_db < database/migrations/004_complete_schema.sql
mysql -u visionai -p visionai_db < database/migrations/007_add_batch_jobs.sql
```

### Step 6: Start Services

```bash
# Terminal 1: Backend
cd backend && source venv/bin/activate
python -m uvicorn app.main:app --port 5001 --reload

# Terminal 2: Frontend
cd frontend && npm install && npm run dev
```

---

## Method C: Docker Full Stack

Run everything in Docker containers.

### Step 1: Configure Environment

```bash
cd wildlife-animal-drone-ai-ml-project

# Create .env for docker-compose
cat > .env << 'EOF'
GEMINI_API_KEY=your-gemini-api-key-here
SECRET_KEY=your-secret-key-minimum-32-characters-long
JWT_SECRET_KEY=your-jwt-secret-minimum-32-characters-long
EOF
```

### Step 2: Build and Start

```bash
# Build images
docker-compose build

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f api
```

### Step 3: Initialize Database

```bash
# Wait 30 seconds for MySQL
sleep 30

# Run migrations
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/init.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/004_complete_schema.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql
```

### Step 4: Access Application

| URL | Purpose |
|-----|---------|
| http://localhost:80 | Frontend |
| http://localhost:5001 | Backend API |
| http://localhost:5001/api/docs | API Docs |

---

## Verify Smart Analysis Engine

Test the automatic analysis method selection:

```bash
# Check available methods
curl http://localhost:5001/api/v1/analyze/methods

# Test image analysis (auto method selection)
curl -X POST http://localhost:5001/api/v1/analyze/image \
  -F "file=@test_image.jpg" \
  -F "mission_id=test-mission-001"
```

**Expected response:**
```json
{
  "success": true,
  "analysis_method": "hybrid",
  "decision_factors": {
    "complexity": 0.65,
    "scene_type": "nature",
    "estimated_objects": 5
  },
  "detections": [...]
}
```

---

## Backend Module Structure (v4.0)

```
backend/app/
├── core/                        # Smart Analysis Engine
│   ├── decision_engine.py       # Analyzes images, selects method
│   ├── analysis_orchestrator.py # Coordinates ML/LLM
│   └── exceptions.py
├── services/
│   ├── ml/                      # ML Services
│   │   ├── detector.py          # YOLO object detection
│   │   ├── scene_analyzer.py
│   │   └── model_manager.py
│   ├── llm/                     # LLM Services
│   │   ├── gemini_service.py    # Primary LLM
│   │   └── multi_provider.py    # Fallback support
│   ├── analytics/               # Analytics Services
│   │   └── people_counter.py    # People tracking, heatmaps
│   ├── security/                # Security Services
│   │   └── activity_detector.py # Zone monitoring, intrusion
│   ├── billing/                 # Billing Services
│   │   └── stripe_service.py    # Stripe integration
│   ├── enterprise/              # Enterprise Services
│   │   └── audit_logger.py      # Audit trail
│   ├── batch/                   # Batch Processing
│   │   ├── processor.py
│   │   └── poller.py
│   └── storage/                 # Cloud Storage
│       ├── s3.py, gcs.py, azure.py
│       └── google_drive.py
├── models/
│   ├── __init__.py              # User, Mission, Detection
│   └── organization.py          # Multi-tenancy models
├── observability/               # Monitoring
│   ├── sentry.py                # Error tracking
│   └── logging.py
└── api/                         # API Routes
    ├── analysis.py              # /analyze endpoints
    ├── organizations.py         # Multi-tenancy
    ├── privacy.py               # GDPR/CCPA
    ├── batch.py                 # Batch processing
    └── reports.py               # Analytics
```

---

## Troubleshooting

### Docker Issues

| Problem | Solution |
|---------|----------|
| MySQL not starting | Wait 30s after `docker-compose up`, check logs: `docker logs ecoscan-mysql` |
| Port already in use | `docker-compose down`, then `lsof -i :PORT` to find process |
| Container keeps restarting | Check logs: `docker-compose logs service-name` |

### Backend Issues

| Problem | Solution |
|---------|----------|
| ModuleNotFoundError | Activate venv: `source venv/bin/activate`, then `pip install -r requirements.txt` |
| Database connection error | Check DATABASE_URL in .env, verify MySQL is running, check port (3307 for Docker) |
| Gemini API error | Verify GEMINI_API_KEY is correct in .env |
| CORS error | Add frontend URL to CORS_ORIGINS in .env |

### Frontend Issues

| Problem | Solution |
|---------|----------|
| npm install fails | Delete `node_modules` and `package-lock.json`, run `npm install` again |
| API connection error | Check VITE_API_URL in .env, verify backend is running |
| Build errors | Run `npm run build -- --debug` for details |

### Quick Fixes

```bash
# Reset everything
docker-compose -f docker-compose.local.yml down -v
docker-compose -f docker-compose.local.yml up -d

# Reinstall Python dependencies
cd backend && pip install -r requirements.txt --force-reinstall

# Reinstall Node dependencies
cd frontend && rm -rf node_modules package-lock.json && npm install

# Check what's using a port
lsof -i :5001
```

---

## Next Steps

| Task | Documentation |
|------|---------------|
| Run the application | [QUICKSTART.md](QUICKSTART.md) |
| Deploy to cloud | [DEPLOYMENT.md](DEPLOYMENT.md) |
| API reference | [docs/API_GUIDE.md](docs/API_GUIDE.md) |
| On-premise deployment | [docs/ON_PREMISE_DEPLOYMENT.md](docs/ON_PREMISE_DEPLOYMENT.md) |

---

## Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | - | MySQL connection string |
| `GEMINI_API_KEY` | Yes | - | Google Gemini API key |
| `SECRET_KEY` | Yes | - | App secret (min 32 chars in prod) |
| `JWT_SECRET_KEY` | Yes | - | JWT signing key (min 32 chars in prod) |
| `ENVIRONMENT` | No | development | development, production, testing |
| `DEBUG` | No | true | Enable debug mode |
| `CORS_ORIGINS` | No | * | Allowed origins (comma-separated) |
| `REDIS_URL` | No | - | Redis connection string |
| `OPENAI_API_KEY` | No | - | OpenAI fallback |
| `ANTHROPIC_API_KEY` | No | - | Anthropic fallback |
| `SENTRY_DSN` | No | - | Sentry error tracking |
| `STRIPE_SECRET_KEY` | No | - | Stripe billing |

---

**Setup Complete!**
