# How to Run EcoScan Backend (FastAPI)

## 🎯 **New Structure**

The application has been reorganized to follow FastAPI best practices:

```
backend/
├── app/
│   ├── main.py          ⭐ Main FastAPI application entry point
│   ├── database.py       Database configuration
│   ├── __init__.py       Package initialization
│   ├── models/           Database models
│   ├── api/              API routes
│   └── services/         Business logic
├── config.py             Application settings
├── requirements.txt      Python dependencies
└── .env                  Environment variables
```

**Key Change:** Everything is now in `app/main.py` instead of `run.py`

---

## 🚀 **How to Run**

### **Method 1: Using Uvicorn Directly (Recommended)**

This is the standard FastAPI way:

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

**Explanation:**
- `app.main:app` - Module path to FastAPI app instance
- `--reload` - Auto-reload on code changes (development only)
- `--host 0.0.0.0` - Listen on all interfaces
- `--port 5000` - Port number

### **Method 2: Using Python Directly**

The `app/main.py` file includes a `__main__` block for convenience:

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
python -m app.main
```

### **Method 3: Using the Module**

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
python app/main.py
```

---

## 📋 **Complete Setup & Run Commands**

### **First Time Setup**

```bash
# 1. Navigate to backend directory
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend

# 2. Create/activate virtual environment
python3 -m venv venv
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Create .env file
cp env.example .env
nano .env  # Edit with your settings

# 5. Ensure MySQL database exists
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 6. Initialize database tables
mysql -u ecoscan -p ecoscan_db < database/init.sql

# 7. Run the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

### **Daily Development**

```bash
# Navigate and activate
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate

# Run server
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

---

## 🛠️ **Uvicorn Command Options**

### **Development Mode (with auto-reload)**

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

### **Production Mode**

```bash
uvicorn app.main:app --host 0.0.0.0 --port 5000 --workers 4
```

### **With Custom Log Level**

```bash
uvicorn app.main:app --reload --log-level debug
```

### **With Access Logs**

```bash
uvicorn app.main:app --reload --access-log
```

### **Binding to Specific Interface**

```bash
# Local only
uvicorn app.main:app --reload --host 127.0.0.1 --port 5000

# All interfaces
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

---

## 🔧 **Using Gunicorn for Production**

For production deployments, use Gunicorn with Uvicorn workers:

```bash
# Install gunicorn
pip install gunicorn

# Run with Gunicorn
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:5000 \
  --access-logfile - \
  --error-logfile -
```

---

## 📝 **Environment Variables**

Make sure your `.env` file has these minimum settings:

```env
# Application
ENVIRONMENT=development
DEBUG=true

# Security
SECRET_KEY=your-generated-secret-key
JWT_SECRET_KEY=your-generated-jwt-secret-key

# Database
DATABASE_URL=mysql+pymysql://ecoscan:password@localhost:3306/ecoscan_db

# AI Services
GEMINI_API_KEY=your-gemini-api-key

# Server
HOST=0.0.0.0
PORT=5000
```

**Generate secret keys:**

```bash
python3 -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(32))"
python3 -c "import secrets; print('JWT_SECRET_KEY=' + secrets.token_urlsafe(32))"
```

---

## ✅ **Verification**

After starting the server, verify it's working:

### **1. Check Server Started**

You should see output like:

```
INFO:     Uvicorn running on http://0.0.0.0:5000 (Press CTRL+C to quit)
INFO:     Started reloader process [12345] using StatReload
INFO:     Started server process [12346]
INFO:     Waiting for application startup.
🚀 Starting EcoScan Drone AI Backend...
✅ Database connected: localhost:3306/ecoscan_db
✅ Upload folders created: uploads, thumbnails
INFO:     Application startup complete.
```

### **2. Test Health Endpoint**

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "ecoscan-api",
  "version": "2.0.0",
  "environment": "development"
}
```

### **3. Open API Documentation**

Open your browser to:
- **Interactive Docs:** http://localhost:5000/api/docs
- **Alternative Docs:** http://localhost:5000/api/redoc
- **Root:** http://localhost:5000/

---

## 🐛 **Troubleshooting**

### **Error: "No module named 'app'"**

```bash
# Make sure you're in the backend directory
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend

# And venv is activated
source venv/bin/activate

# Then run
uvicorn app.main:app --reload
```

### **Error: "Port 5000 already in use"**

```bash
# Find process using port 5000
lsof -i :5000

# Kill it
kill -9 PID

# Or use a different port
uvicorn app.main:app --reload --port 5001
```

### **Error: "Can't connect to MySQL"**

```bash
# Check MySQL is running
mysql -u root -p -e "SELECT 1;"

# Verify DATABASE_URL in .env
cat .env | grep DATABASE_URL

# Test connection
python3 -c "from sqlalchemy import create_engine; from config import settings; engine = create_engine(settings.sync_database_url); print('Connected!' if engine.connect() else 'Failed')"
```

### **Error: Import errors**

```bash
# Reinstall dependencies
pip install -r requirements.txt

# Verify key packages
pip list | grep -E "fastapi|uvicorn|sqlalchemy"
```

---

## 📊 **Performance Tuning**

### **Development (Single Worker)**

```bash
uvicorn app.main:app --reload
```

### **Production (Multiple Workers)**

```bash
# Gunicorn with 4 workers
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:5000
```

### **With Unix Socket (Nginx)**

```bash
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind unix:/tmp/ecoscan.sock
```

---

## 🔄 **Hot Reload (Development)**

With `--reload`, Uvicorn will automatically restart when code changes:

```bash
uvicorn app.main:app --reload
```

**What triggers reload:**
- ✅ Changes to `.py` files
- ✅ Changes to imported modules
- ❌ Changes to `.env` (requires manual restart)
- ❌ Changes to database schema

---

## 📝 **Logs**

### **Viewing Logs**

Logs are printed to console by default. To save to file:

```bash
uvicorn app.main:app --reload 2>&1 | tee logs/app.log
```

### **Log Levels**

```bash
# Debug (verbose)
uvicorn app.main:app --reload --log-level debug

# Info (default)
uvicorn app.main:app --reload --log-level info

# Warning (minimal)
uvicorn app.main:app --reload --log-level warning
```

---

## 🎯 **Quick Reference**

| Task | Command |
|------|---------|
| **Start Dev Server** | `uvicorn app.main:app --reload` |
| **Start on Custom Port** | `uvicorn app.main:app --reload --port 5001` |
| **Start Production** | `gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker` |
| **View Logs** | Logs print to console |
| **Stop Server** | Press `Ctrl+C` |
| **Test Health** | `curl http://localhost:5000/health` |
| **View API Docs** | Open http://localhost:5000/api/docs |

---

## 📚 **Additional Resources**

- **Uvicorn Docs:** https://www.uvicorn.org/
- **FastAPI Deployment:** https://fastapi.tiangolo.com/deployment/
- **Gunicorn Docs:** https://docs.gunicorn.org/

---

## ✨ **What Changed from run.py**

| Old (run.py) | New (app/main.py) |
|--------------|-------------------|
| `python run.py` | `uvicorn app.main:app --reload` |
| Factory pattern | Direct app instance |
| Root level file | Inside app package |
| Less conventional | FastAPI standard |

**Benefits:**
- ✅ Follows FastAPI conventions
- ✅ Better IDE support
- ✅ Easier deployment
- ✅ More flexible configuration
- ✅ Industry standard structure

---

**Ready to run!** 🚀

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

Then open: **http://localhost:5000/api/docs**

