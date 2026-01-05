# 🔑 Setup Gemini API Key - Required!

## ⚠️ **Current Issue**

Your backend is running but the analysis is failing because the **Gemini API key is missing or invalid**.

---

## 🚀 Quick Fix (5 Minutes)

### Step 1: Get Gemini API Key

1. Go to: **https://makersuite.google.com/app/apikey**
   - Or: **https://aistudio.google.com/app/apikey**

2. Click **"Create API Key"**

3. Select your Google Cloud project (or create new)

4. **Copy the API key** (starts with `AIza...`)

### Step 2: Add to Backend .env File

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend

# Create or edit .env file
nano .env
```

**Add this line** (replace with your actual key):
```env
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

**Full .env file should look like:**
```env
# Application
ENVIRONMENT=development
DEBUG=true

# Security (generate your own!)
SECRET_KEY=your-secret-key-here
JWT_SECRET_KEY=your-jwt-secret-here

# Database
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/ecoscan_db

# AI - IMPORTANT!
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# Optional
GOOGLE_MAPS_API_KEY=your-maps-key-here
UPLOAD_FOLDER=uploads
THUMBNAIL_FOLDER=thumbnails
```

**Save and exit** (Ctrl+X, then Y, then Enter in nano)

### Step 3: Restart Backend

The backend should auto-reload, but to be sure:

```bash
# In backend terminal, press Ctrl+C to stop
# Then restart:
uvicorn app.main:app --reload --host 0.0.0.0 --port 5001
```

---

## ✅ **Test Again**

1. **Refresh browser**: http://localhost:5173
2. **Click "🌳 Mangrove" tab**
3. **Click "Analyze Mangrove Health"**
4. **Should work now!** 🎉

---

## 🔍 Verify API Key is Loaded

Check backend startup logs for:

```
✅ Database connected: localhost:3306/ecoscan_db
✅ Upload folders created: uploads, thumbnails
✅ Environment: development
✅ Debug mode: True
```

And when you click analyze, you should NOT see "ROLLBACK" in the logs.

---

## 💡 Alternative: Use Frontend Gemini (Temporary)

If you want to test immediately without backend Gemini:

The existing `VideoAnalyzer` component in "Live Ops" tab uses **frontend Gemini** which works differently. You can test general detection there while setting up backend Gemini for mangrove analysis.

---

## 📞 Still Having Issues?

**Check logs for specific error:**
```bash
# Look at backend terminal for error message after clicking "Analyze"
# It should show the specific Gemini API error
```

**Common errors:**
- `"API_KEY not found"` → Add GEMINI_API_KEY to .env
- `"Invalid API key"` → Double-check the key
- `"Quota exceeded"` → Check your Google Cloud billing

---

**Add the Gemini API key to your .env file and restart the backend!** 🔑

