# ⚡ Quick Start Guide - FastAPI Backend

**Ready to run in 5 minutes!**

---

## 🚀 Steps to Run the Application

### **1. Activate Virtual Environment**

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
```

### **2. Install/Update Dependencies**

```bash
pip install -r requirements.txt
```

### **3. Create/Update .env File**

```bash
cp env.example .env
nano .env  # Edit with your settings
```

**Minimum required settings:**
```env
DATABASE_URL=mysql+pymysql://ecoscan:password@localhost:3306/ecoscan_db
GEMINI_API_KEY=your-gemini-api-key
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
JWT_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
```

### **4. Ensure MySQL Database Exists**

```bash
# If not created yet:
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u ecoscan -p ecoscan_db < database/init.sql
```

### **5. Run the Server**

```bash
python run.py
```

**Expected output:**
```
╔══════════════════════════════════════════════════════════════╗
║          EcoScan Drone AI - Backend API Server               ║
║                    Powered by FastAPI                        ║
╠══════════════════════════════════════════════════════════════╣
║  Server running at: http://0.0.0.0:5000                      ║
║  API Base URL: http://localhost:5000/api/v1                  ║
║  API Docs: http://localhost:5000/api/docs                    ║
╚══════════════════════════════════════════════════════════════╝
```

### **6. Test the API**

**Option A: Using Browser**
- Open: http://localhost:5000/api/docs
- Try the endpoints interactively!

**Option B: Using curl**
```bash
# Health check
curl http://localhost:5000/health

# Register user
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test"}'
```

---

## 🎯 What's Different from Flask?

### Key Changes:
1. ✅ **FastAPI** instead of Flask
2. ✅ **Uvicorn** instead of Flask dev server
3. ✅ **SQLAlchemy 2.0** (no Flask-SQLAlchemy)
4. ✅ **python-jose** for JWT (not Flask-JWT-Extended)
5. ✅ **Auto API docs** at `/api/docs`

### Benefits:
- 🚀 **3x faster** performance
- 📚 **Auto-generated** API documentation
- ✅ **Type safety** with Pydantic
- 🔄 **Async support** built-in

---

## 📖 Documentation

- **Full Setup Guide**: [FASTAPI_SETUP.md](./FASTAPI_SETUP.md)
- **Migration Details**: [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md)
- **API Docs** (when running): http://localhost:5000/api/docs

---

## 🐛 Common Issues

**Issue: Can't install dependencies**
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**Issue: Database connection error**
```bash
# Check MySQL is running and credentials in .env are correct
mysql -u ecoscan -p ecoscan_db
```

**Issue: Port 5000 in use**
```bash
# Change port in .env
echo "PORT=5001" >> .env
```

---

## ✅ What's Working Now

- ✅ User Registration
- ✅ User Login
- ✅ JWT Authentication
- ✅ Token Refresh
- ✅ User Profile (Get/Update)
- ✅ Auto API Documentation
- ⏳ Other endpoints (stubs, to be completed)

---

## 🎉 You're Ready!

The backend is now running with FastAPI. Enjoy the improved performance and auto-generated documentation!

For detailed instructions, see: **[FASTAPI_SETUP.md](./FASTAPI_SETUP.md)**

