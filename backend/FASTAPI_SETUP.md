# EcoScan Drone AI - FastAPI Backend Setup Guide

**Version**: 2.0.0  
**Framework**: FastAPI (migrated from Flask)  
**Last Updated**: December 2025

---

## 🎯 What Changed - Flask to FastAPI Migration

### Major Changes
- ✅ **Framework**: Flask → FastAPI
- ✅ **ASGI Server**: Werkzeug → Uvicorn
- ✅ **ORM**: Flask-SQLAlchemy → SQLAlchemy 2.0 (native)
- ✅ **Authentication**: Flask-JWT-Extended → python-jose
- ✅ **Password Hashing**: Werkzeug → passlib[bcrypt]
- ✅ **Validation**: Manual → Pydantic models
- ✅ **API Docs**: Manual → Auto-generated (Swagger/ReDoc)
- ✅ **CORS**: Flask-CORS → FastAPI middleware

### Benefits of FastAPI
- 🚀 **Better Performance**: 2-3x faster than Flask
- 📚 **Auto API Docs**: Interactive documentation at `/api/docs`
- ✅ **Type Safety**: Full type checking with Pydantic
- 🔄 **Async Support**: Built-in async/await support
- 🎨 **Modern Python**: Uses Python 3.10+ features
- 📖 **Better DX**: Superior developer experience

---

## 📋 Prerequisites

Before you begin, ensure you have:
- ✅ Python 3.11 or higher
- ✅ MySQL 8.0 or higher
- ✅ Git installed
- ✅ Google Gemini API Key ([Get it here](https://ai.google.dev/))
- ✅ Google Maps API Key (optional)

---

## 🚀 Step-by-Step Setup Instructions

### **Step 1: Navigate to Backend Directory**

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
```

### **Step 2: Create or Activate Virtual Environment**

```bash
# If venv doesn't exist or you want a fresh start
python3 -m venv venv

# Activate the virtual environment
source venv/bin/activate

# You should see (venv) prefix in your terminal
```

### **Step 3: Install Updated Dependencies**

```bash
# Upgrade pip first
pip install --upgrade pip

# Install all FastAPI dependencies
pip install -r requirements.txt

# This will install:
# - FastAPI and Uvicorn
# - SQLAlchemy 2.0
# - python-jose for JWT
# - passlib for password hashing
# - All other dependencies
```

**Verify Installation:**
```bash
python -c "import fastapi; print(f'FastAPI: {fastapi.__version__}')"
python -c "import uvicorn; print(f'Uvicorn: {uvicorn.__version__}')"
python -c "import sqlalchemy; print(f'SQLAlchemy: {sqlalchemy.__version__}')"
```

### **Step 4: Set Up MySQL Database**

If you haven't already created the database:

```bash
# Connect to MySQL
mysql -u root -p
```

Then run these SQL commands:

```sql
-- Create the database
CREATE DATABASE IF NOT EXISTS ecoscan_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Create user (recommended)
CREATE USER IF NOT EXISTS 'ecoscan'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON ecoscan_db.* TO 'ecoscan'@'localhost';
FLUSH PRIVILEGES;

-- Verify
SHOW DATABASES LIKE 'ecoscan%';
EXIT;
```

**Initialize tables** (if not already done):

```bash
mysql -u ecoscan -p ecoscan_db < database/init.sql
```

### **Step 5: Configure Environment Variables**

Create a `.env` file in the backend directory:

```bash
# Copy the example
cp env.example .env

# Edit the file
nano .env  # or your preferred editor
```

**Required Configuration:**

```env
# Application
APP_NAME="EcoScan Drone AI"
VERSION="2.0.0"
ENVIRONMENT=development
DEBUG=true

# Security - CHANGE THESE!
SECRET_KEY=your-random-secret-key-min-32-chars
JWT_SECRET_KEY=your-jwt-secret-key-min-32-chars
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# Database - UPDATE with your credentials
DATABASE_URL=mysql+pymysql://ecoscan:your_secure_password@localhost:3306/ecoscan_db

# Google Gemini AI (REQUIRED)
GEMINI_API_KEY=your-actual-gemini-api-key-here
GEMINI_MODEL=gemini-2.0-flash-exp

# Google Maps (Optional)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# CORS - Frontend URLs
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Upload Configuration
MAX_CONTENT_LENGTH=104857600
UPLOAD_FOLDER=uploads
THUMBNAIL_FOLDER=thumbnails

# Server
HOST=0.0.0.0
PORT=5000
WORKERS=4
```

**Generate Secure Keys:**

```bash
# Generate SECRET_KEY
python3 -c "import secrets; print(secrets.token_urlsafe(32))"

# Generate JWT_SECRET_KEY
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### **Step 6: Verify Database Connection**

```bash
python3 -c "
from config import settings
from sqlalchemy import create_engine

print(f'🔍 Testing connection to: {settings.sync_database_url.split(\"@\")[1]}')

try:
    engine = create_engine(settings.sync_database_url)
    with engine.connect() as conn:
        result = conn.execute('SELECT VERSION()')
        version = result.fetchone()[0]
        print(f'✅ Database connected successfully!')
        print(f'📊 MySQL Version: {version}')
except Exception as e:
    print(f'❌ Database connection failed: {e}')
"
```

### **Step 7: Start the FastAPI Server**

```bash
# Make sure venv is activated and you're in backend directory
python run.py
```

You should see:

```
╔══════════════════════════════════════════════════════════════╗
║          EcoScan Drone AI - Backend API Server               ║
║                    Powered by FastAPI                        ║
╠══════════════════════════════════════════════════════════════╣
║  Server running at: http://0.0.0.0:5000                      ║
║  API Base URL: http://localhost:5000/api/v1                  ║
║  API Docs: http://localhost:5000/api/docs                    ║
║  Health Check: http://localhost:5000/health                  ║
║  Environment: development                                     ║
║  Debug/Reload: True                                          ║
╚══════════════════════════════════════════════════════════════╝

INFO:     Will watch for changes in these directories: [...]
INFO:     Uvicorn running on http://0.0.0.0:5000 (Press CTRL+C to quit)
INFO:     Started reloader process [12345] using StatReload
INFO:     Started server process [12346]
INFO:     Waiting for application startup.
🚀 Starting EcoScan Drone AI Backend...
✅ Database connected: localhost:3306/ecoscan_db
✅ Upload folders created: uploads, thumbnails
INFO:     Application startup complete.
```

**🎉 Server is now running!**

---

## 📖 Testing the API

### **1. Interactive API Documentation**

Open your browser and visit:

**Swagger UI (Interactive):**
- URL: http://localhost:5000/api/docs
- Features: Try out endpoints directly in browser
- Built-in authentication support

**ReDoc (Alternative):**
- URL: http://localhost:5000/api/redoc
- Features: Clean, readable documentation

### **2. Health Check**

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

### **3. Register a User**

```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "name": "Test User"
  }'
```

Expected response:
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid-here",
    "email": "test@example.com",
    "name": "Test User",
    "role": "viewer",
    "is_active": true,
    "created_at": "2025-12-18T..."
  },
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer"
}
```

### **4. Login**

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

Save the `access_token` from the response.

### **5. Access Protected Endpoint**

```bash
# Replace YOUR_TOKEN with the access_token from login
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### **6. Using the Interactive Docs**

1. Go to http://localhost:5000/api/docs
2. Click on **POST /api/v1/auth/login**
3. Click **"Try it out"**
4. Enter your credentials
5. Click **"Execute"**
6. Copy the `access_token` from the response
7. Click the **"Authorize"** button at the top
8. Enter: `Bearer YOUR_TOKEN` (include the word "Bearer")
9. Now you can test all protected endpoints!

---

## 🔧 Development Workflow

### **Running in Development Mode**

```bash
cd backend
source venv/bin/activate
python run.py
```

- Auto-reload enabled (code changes trigger restart)
- Debug mode enabled
- Detailed logging
- CORS configured for localhost

### **Running in Production Mode**

```bash
# Update .env
ENVIRONMENT=production
DEBUG=false

# Run with Gunicorn (better for production)
pip install gunicorn

gunicorn -w 4 -k uvicorn.workers.UvicornWorker app:create_app() \
  --bind 0.0.0.0:5000 \
  --access-logfile - \
  --error-logfile -
```

Or use Uvicorn directly:

```bash
uvicorn app:create_app --factory \
  --host 0.0.0.0 \
  --port 5000 \
  --workers 4 \
  --no-reload
```

### **Viewing Logs**

Logs appear in the terminal where you ran `python run.py`.

For production, redirect to files:
```bash
python run.py > logs/app.log 2>&1 &
```

---

## 🧪 Testing

### **Run Tests**

```bash
# Install test dependencies (if not already)
pip install pytest pytest-asyncio httpx

# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# View coverage report
open htmlcov/index.html  # macOS
```

### **Test Specific Module**

```bash
pytest tests/test_auth.py -v
```

---

## 📚 API Endpoints Quick Reference

### **Authentication**
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token
- `GET /api/v1/auth/me` - Get current user
- `PUT /api/v1/auth/me` - Update profile

### **Missions** (Stub - To Be Implemented)
- `GET /api/v1/missions` - List missions
- `POST /api/v1/missions` - Create mission
- `GET /api/v1/missions/{id}` - Get mission

### **Detections** (Stub - To Be Implemented)
- `GET /api/v1/detections` - List detections
- `GET /api/v1/detections/{id}` - Get detection

### **Analysis** (Stub - To Be Implemented)
- `POST /api/v1/analyze/image` - Analyze image
- `POST /api/v1/analyze/video` - Analyze video

### **Storage** (Stub - To Be Implemented)
- `GET /api/v1/storage/configs` - List configs
- `POST /api/v1/storage/configs` - Add config

### **Locations** (Stub - To Be Implemented)
- `GET /api/v1/locations` - Get GeoJSON
- `GET /api/v1/locations/heatmap` - Heatmap data

---

## 🐛 Troubleshooting

### **Issue: ModuleNotFoundError for fastapi**

```bash
# Ensure venv is activated
source venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt
```

### **Issue: Database Connection Error**

```bash
# Check MySQL is running
sudo systemctl status mysql  # Linux
brew services list | grep mysql  # macOS

# Test connection manually
mysql -u ecoscan -p ecoscan_db

# Verify DATABASE_URL in .env
cat .env | grep DATABASE_URL
```

### **Issue: Port 5000 Already in Use**

```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 PID

# Or change port in .env
PORT=5001
```

### **Issue: CORS Errors from Frontend**

```bash
# Check CORS_ORIGINS in .env includes your frontend URL
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

### **Issue: JWT Token Invalid**

- Ensure `JWT_SECRET_KEY` is set in `.env`
- Token may have expired (default: 60 minutes)
- Use `/auth/refresh` to get a new token

### **Issue: Pydantic Validation Errors**

- Check request body matches expected schema
- View detailed error in API docs: http://localhost:5000/api/docs
- FastAPI provides detailed validation error messages

---

## 📊 Database Management

### **View All Users**

```bash
mysql -u ecoscan -p ecoscan_db -e "SELECT id, email, name, role, is_active FROM users;"
```

### **Reset Database**

```bash
mysql -u ecoscan -p -e "DROP DATABASE IF EXISTS ecoscan_db; CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u ecoscan -p ecoscan_db < database/init.sql
```

### **Backup Database**

```bash
mysqldump -u ecoscan -p ecoscan_db > backup_$(date +%Y%m%d).sql
```

---

## 🎯 Next Steps

### **Phase 1: Complete Migration**
1. ✅ Core authentication working
2. ⏳ Migrate remaining routes (missions, detections, etc.)
3. ⏳ Update service layer for FastAPI
4. ⏳ Add comprehensive tests

### **Phase 2: Enhancements**
- Add WebSocket support for real-time updates
- Implement background tasks with Celery
- Add Redis caching
- Implement rate limiting
- Add API versioning

### **Phase 3: Frontend Integration**
- Update frontend to use new endpoints
- Test with Swagger UI
- Update authentication flow
- Add error handling

---

## 📖 Additional Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **SQLAlchemy 2.0 Docs**: https://docs.sqlalchemy.org/
- **Uvicorn Docs**: https://www.uvicorn.org/
- **Pydantic Docs**: https://docs.pydantic.dev/

---

## 🆘 Getting Help

If you encounter issues:
1. Check the troubleshooting section above
2. Review server logs in terminal
3. Use interactive API docs: http://localhost:5000/api/docs
4. Check database connection
5. Verify environment variables in `.env`

---

## 📝 Notes

- **Authentication routes are fully migrated** ✅
- **Other routes are stubs** - They return placeholder responses
- **Database models updated** for SQLAlchemy 2.0
- **Auto-reload enabled** in development - changes trigger restart
- **Interactive API docs** available at `/api/docs`

---

**Happy Coding! 🚀**

