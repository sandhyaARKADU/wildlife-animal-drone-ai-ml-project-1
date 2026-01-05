# 🚀 Setup & Run Guide

## ⚡ Quick Commands

### Database (One Time)
```bash
cd backend
mysql -u root -p ecoscan_db < database/init.sql
mysql -u root -p ecoscan_db < database/migrations/001_create_mangrove_tables_SIMPLE.sql
mysql -u root -p ecoscan_db < database/migrations/002_create_plantation_tables_SIMPLE.sql
```

### Backend (.env Required!)
```bash
cd backend

# Create .env:
GEMINI_API_KEY=your-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=your-secret
JWT_SECRET_KEY=your-jwt-secret

# Run:
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 5001
```

### Frontend
```bash
cd frontend

# Create .env:
echo "VITE_API_URL=http://localhost:5001/api/v1" > .env

# Run:
npm install
npm run dev
```

### Open Browser
```
http://localhost:5173
```

---

## 🎯 Test It Works

1. Click "🌳 Mangrove" tab
2. Upload mangrove/tree image
3. Click "Analyze Mangrove Health"
4. See results!

---

## 🔑 Get Gemini API Key

1. Go to: https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy key (starts with AIza...)
4. Add to `backend/.env`

---

That's it! See `README.md` for features and usage.
