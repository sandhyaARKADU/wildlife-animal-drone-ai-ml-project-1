# 🚀 Installation & Setup - Step by Step

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Google account (for API keys)

---

## Installation Steps

### 1️⃣ Install Dependencies

```bash
cd frontend
npm install
```

**What this installs:**
- `@vis.gl/react-google-maps` - Official Google Maps for React
- All existing dependencies

**Expected output:**
```
added 1 package, and audited 500 packages in 15s
```

---

### 2️⃣ Get Your API Keys

#### A. Google Gemini AI API Key (for wildlife detection)

1. Visit: https://aistudio.google.com/app/apikey
2. Sign in with Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIzaSy...`)

#### B. Google Maps API Key (for location map)

1. Visit: https://console.cloud.google.com/google/maps-apis
2. Create a new project or select existing
3. Click "Enable APIs and Services"
4. Search for "Maps JavaScript API"
5. Click "Enable"
6. Go to "Credentials" → "Create Credentials" → "API Key"
7. Copy the key (starts with `AIzaSy...`)

**⏱️ Time:** ~5 minutes

---

### 3️⃣ Create Environment File

In the `frontend` directory:

```bash
# Create .env file
touch .env

# Open in editor
nano .env
```

**Add this content:**

```env
# Google Gemini AI API Key
VITE_GEMINI_API_KEY=AIzaSy_your_gemini_key_here

# Google Maps API Key  
VITE_GOOGLE_MAPS_API_KEY=AIzaSy_your_maps_key_here
```

**Replace** the placeholder values with your actual API keys.

**Save and exit:**
- Press `Ctrl + X`
- Press `Y` to confirm
- Press `Enter` to save

---

### 4️⃣ Secure Your API Keys (Recommended)

#### For Google Maps API Key:

1. Go to: https://console.cloud.google.com/apis/credentials
2. Click the pencil icon next to your API key
3. Under "Application restrictions":
   - Select "HTTP referrers (web sites)"
   - Click "Add an item"
   - Add: `http://localhost:*`
   - Add: `http://127.0.0.1:*`
4. Under "API restrictions":
   - Select "Restrict key"
   - Check "Maps JavaScript API"
5. Click "Save"

**⏱️ Time:** ~2 minutes

---

### 5️⃣ Start the Development Server

```bash
npm run dev
```

**Expected output:**

```
  VITE v7.2.4  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

---

### 6️⃣ Open in Browser

1. Open your browser
2. Go to: http://localhost:5173
3. You should see the EcoScan dashboard

---

## ✅ Verification Checklist

### Check #1: Map Loads
- [ ] Right panel shows "Location Map" header
- [ ] Google Maps renders (not error message)
- [ ] You can see map tiles/satellite imagery
- [ ] "Powered by Google Maps" text at bottom

### Check #2: Upload Works
- [ ] "Local" and "Cloud" buttons visible
- [ ] Can click to upload media
- [ ] Video/image displays in player

### Check #3: AI Detection Works
- [ ] "Spot Animals" button clickable
- [ ] Analysis runs (loading indicator)
- [ ] Results appear in detection list

### Check #4: Map Markers Work
- [ ] Red markers appear on map after detection
- [ ] Can click markers
- [ ] Info window shows detection details
- [ ] Species summary updates

---

## 🐛 Common Issues & Fixes

### Issue 1: "Google Maps API Key Missing"

**Symptoms:**
- Error message in map panel
- No map renders

**Fix:**
```bash
# Check .env file exists
ls -la frontend/.env

# Check contents
cat frontend/.env

# Make sure it has:
VITE_GOOGLE_MAPS_API_KEY=AIzaSy...

# Restart server
# Press Ctrl+C to stop
npm run dev
```

---

### Issue 2: "Module not found: @vis.gl/react-google-maps"

**Symptoms:**
- Error in terminal
- App won't start

**Fix:**
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

### Issue 3: "This API key is not authorized"

**Symptoms:**
- Map shows error
- Console shows 403 error

**Fix:**
1. Go to: https://console.cloud.google.com/apis/credentials
2. Edit your API key
3. Add `http://localhost:*` to HTTP referrers
4. Wait 5 minutes for changes to propagate
5. Refresh browser

---

### Issue 4: Port 5173 Already in Use

**Symptoms:**
```
Error: Port 5173 is already in use
```

**Fix:**
```bash
# Option 1: Kill existing process
lsof -ti:5173 | xargs kill -9

# Option 2: Use different port
npm run dev -- --port 5174
```

---

### Issue 5: "For development purposes only" on map

**Symptoms:**
- Watermark on map
- Map works but has overlay

**This is normal!**
- Free tier has this watermark
- To remove: Enable billing in Google Cloud Console
- Not required for development/testing

---

## 📊 What Each File Does

```
frontend/
├── .env                          ← Your API keys (NEVER commit!)
├── .env.example                  ← Template for .env
├── package.json                  ← Dependencies (updated)
├── src/
│   ├── components/
│   │   ├── GoogleLocationMap.tsx ← NEW: Real Google Maps
│   │   ├── CloudImporter.tsx     ← NEW: Cloud import modal
│   │   ├── VideoAnalyzer.tsx     ← UPDATED: Cloud support
│   │   └── DashboardView.tsx     ← UPDATED: Uses Google Maps
│   └── ...
├── ENV_SETUP.md                  ← Detailed API key guide
├── GOOGLE_MAPS_INTEGRATION.md    ← Technical documentation
└── INSTALLATION_STEPS.md         ← This file
```

---

## 🎯 Quick Commands Reference

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Check for updates
npm outdated

# Update dependencies
npm update
```

---

## 🔄 If You Need to Start Over

```bash
# 1. Clean everything
rm -rf node_modules package-lock.json .env

# 2. Reinstall
npm install

# 3. Recreate .env
nano .env
# (Add your API keys)

# 4. Start fresh
npm run dev
```

---

## 📞 Getting Help

### Self-Help Resources:
1. Check `frontend/ENV_SETUP.md` for API key issues
2. Check browser console (F12) for errors
3. Check terminal output for error messages
4. Check Google Cloud Console for API status

### Community Support:
- [Stack Overflow](https://stackoverflow.com/questions/tagged/google-maps)
- [GitHub Issues](https://github.com/visgl/react-google-maps/issues)
- [Google Maps Discord](https://discord.gg/google-maps-platform)

### Documentation:
- [Google Maps React Guide](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js)
- [@vis.gl/react-google-maps Docs](https://visgl.github.io/react-google-maps/)
- [Vite Documentation](https://vitejs.dev/)

---

## ✨ Success!

If you can:
- ✅ See Google Maps rendering
- ✅ Upload and analyze media
- ✅ See red markers on map
- ✅ Click markers for details

**You're all set!** 🎉

---

**Next Steps:**
- Try uploading drone footage
- Test cloud import feature
- Explore the interactive map
- Check out the analytics view

**Happy wildlife tracking!** 🦁🐘🦒

---

**Last Updated:** December 18, 2025  
**Estimated Setup Time:** 10-15 minutes

