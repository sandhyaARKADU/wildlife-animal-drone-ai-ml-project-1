# 🗺️ Google Maps Integration - Setup Guide

## ✨ What's New

Your EcoScan Wildlife Tracker now uses **real Google Maps** instead of a mock map! This provides:

- 🌍 Real satellite and roadmap imagery
- 📍 Interactive markers for wildlife detections
- 🔍 Zoom controls and gesture support
- ℹ️ Click markers to see detection details
- 📊 Auto-centering on all detections
- 📱 Fully responsive (desktop/mobile)

---

## 🚀 Quick Setup (5 minutes)

### Step 1: Install Dependencies

```bash
cd frontend
npm install
```

This installs the new `@vis.gl/react-google-maps` library.

### Step 2: Get Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/google/maps-apis)
2. Create a project (or select existing)
3. Enable **Maps JavaScript API**
4. Create an API key
5. Copy the key

**Detailed instructions:** See `frontend/ENV_SETUP.md`

### Step 3: Create `.env` File

In the `frontend` directory, create a `.env` file:

```bash
cd frontend
nano .env
```

Add your API keys:

```env
# Google Gemini AI (existing)
VITE_GEMINI_API_KEY=your_gemini_key_here

# Google Maps (NEW!)
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key_here
```

Save and exit (Ctrl+X, then Y, then Enter).

### Step 4: Run the App

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

---

## ✅ Verify It's Working

### You Should See:

1. **On Page Load:**
   - Real Google Maps renders in the right panel
   - Map shows default location (Nairobi National Park)
   - "Powered by Google Maps" text at bottom

2. **After Detecting Wildlife:**
   - Red pin markers appear on map
   - Species summary shows in top-right
   - Map auto-centers to show all markers

3. **When Clicking a Marker:**
   - Info window pops up
   - Shows detection details (species, count, confidence)
   - Thumbnail image displays

### If You See This Instead:

❌ **"Google Maps API Key Missing" error**
- Fix: Check your `.env` file has `VITE_GOOGLE_MAPS_API_KEY`
- Fix: Restart dev server: `npm run dev`

❌ **"For development purposes only" watermark**
- This is normal for free tier
- To remove: Enable billing in Google Cloud Console

❌ **Map doesn't load / blank screen**
- Fix: Check browser console for errors
- Fix: Verify API key is valid
- Fix: Make sure Maps JavaScript API is enabled

---

## 📋 What Changed

### Files Created:
- ✅ `frontend/src/components/GoogleLocationMap.tsx` - Real Google Maps component
- ✅ `frontend/ENV_SETUP.md` - API key setup guide
- ✅ `frontend/GOOGLE_MAPS_INTEGRATION.md` - Technical documentation

### Files Updated:
- ✅ `frontend/package.json` - Added @vis.gl/react-google-maps dependency
- ✅ `frontend/src/components/DashboardView.tsx` - Uses GoogleLocationMap

### Files Deprecated (can be deleted):
- ⚠️ `frontend/src/components/LocationMap.tsx` - Old mock map
- ⚠️ `frontend/src/components/RadarMap.tsx` - Old radar view

---

## 🎮 How to Use

### 1. Upload & Analyze Media

- Click "Local" or "Cloud" to import video/images
- Click "Spot Animals" to run AI detection
- Wait for analysis to complete

### 2. View on Map

- Red markers automatically appear on map
- Map zooms to fit all detections
- Hover over markers to see species name

### 3. Explore Detection Details

- Click any red marker
- Info window shows:
  - Species name
  - Detection thumbnail
  - Count, confidence, behavior
  - Timestamp

### 4. Navigate the Map

- **Drag** to pan around
- **Scroll** to zoom in/out
- **Double-click** to zoom in quickly
- **Reset button** (top-right) to return to default view

---

## 💰 Cost Information

### Google Maps JavaScript API Pricing:

- **Free Tier:** $200/month credit (~28,000 map loads)
- **After Free Tier:** $7 per 1,000 map loads
- **For This App:** ~1 map load per user session
- **Typical Usage:** Free tier is plenty for development/testing

**More Info:** https://cloud.google.com/maps-platform/pricing

### Free Tier Should Cover:

✅ Development and testing  
✅ Small-scale production (< 28,000 users/month)  
✅ Demo and proof-of-concept  
✅ Academic/research projects  

### When You'll Need Billing:

❌ High-traffic production deployment  
❌ Commercial applications  
❌ To remove "For development purposes only" watermark  

---

## 🔒 Security Best Practices

### ✅ DO:

1. **Restrict API Key by HTTP Referrer**
   - Go to Cloud Console → Credentials → Edit API Key
   - Add: `http://localhost:*` (dev)
   - Add: `https://yourdomain.com/*` (production)

2. **Restrict API Key to Maps JavaScript API**
   - Under "API restrictions"
   - Select "Restrict key"
   - Choose "Maps JavaScript API"

3. **Monitor Usage**
   - Check: https://console.cloud.google.com/apis/dashboard
   - Set up budget alerts

4. **Keep `.env` in `.gitignore`**
   - Already configured ✅
   - Never commit API keys to Git

### ❌ DON'T:

- Never share API keys publicly
- Don't commit `.env` to GitHub
- Don't use production keys in development
- Don't skip HTTP referrer restrictions

---

## 🐛 Troubleshooting

### Problem: "This API key is not authorized"

**Solution:**
1. Go to Cloud Console → Credentials
2. Edit your API key
3. Under "Application restrictions" → "HTTP referrers"
4. Add: `http://localhost:*`
5. Save and wait 5 minutes

### Problem: Map is slow/laggy

**Solution:**
1. Check your internet connection
2. Reduce number of markers (use clustering for 100+ markers)
3. Lower default zoom level
4. Disable animations

### Problem: Markers not showing

**Solution:**
1. Check detections array has data
2. Verify coordinate conversion is correct
3. Check browser console for errors
4. Make sure markers aren't outside map bounds

### Problem: InfoWindow won't close

**Solution:**
1. Click the X button in InfoWindow
2. Or click another marker
3. Or click the map background

---

## 🎨 Customization

### Change Default Location:

Edit `frontend/src/components/GoogleLocationMap.tsx`:

```tsx
const DEFAULT_CENTER = { 
  lat: YOUR_LATITUDE, 
  lng: YOUR_LONGITUDE 
};
```

### Change Marker Color:

```tsx
<Pin
  background="#10b981"  // Change to green
  borderColor="#047857"
  glyphColor="#ffffff"
  scale={1.5}           // Make larger
/>
```

### Add Custom Map Style:

1. Create styled map at: https://console.cloud.google.com/google/maps-apis/studio/maps
2. Copy Map ID
3. Update component:

```tsx
<Map mapId="your-custom-map-id" />
```

---

## 📚 Learn More

### Documentation:

- **This Project:**
  - `frontend/ENV_SETUP.md` - API key setup
  - `frontend/GOOGLE_MAPS_INTEGRATION.md` - Technical details
  - `frontend/QUICK_START.md` - Feature testing guide

- **Google Official:**
  - [React Integration Guide](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js)
  - [@vis.gl/react-google-maps Docs](https://visgl.github.io/react-google-maps/)
  - [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript)

---

## 🎯 Next Steps

Once you have Google Maps working:

1. ✅ Test with real drone GPS coordinates
2. ✅ Add marker clustering for large datasets
3. ✅ Implement drawing tools (circles, polygons)
4. ✅ Add heatmap layer for detection density
5. ✅ Export map as image/PDF
6. ✅ Add custom map styles
7. ✅ Implement geofencing

---

## 🤝 Need Help?

**Quick Help:**
- Check `frontend/ENV_SETUP.md` for API key issues
- Check browser console for error messages
- Check Google Cloud Console for API status

**Community Support:**
- [Stack Overflow - google-maps](https://stackoverflow.com/questions/tagged/google-maps)
- [GitHub Issues](https://github.com/visgl/react-google-maps/issues)
- [Google Maps Discord](https://discord.gg/google-maps-platform)

**Google Support:**
- [Contact Sales](https://cloud.google.com/maps-platform/contact-sales)
- [Customer Care](https://cloud.google.com/maps-platform/support)

---

## ✨ Summary

**What You Need:**
1. Install dependencies: `npm install`
2. Get Google Maps API key
3. Add to `.env` file: `VITE_GOOGLE_MAPS_API_KEY=your_key`
4. Run: `npm run dev`

**What You Get:**
- Real Google Maps with satellite imagery
- Interactive markers for wildlife detections
- Professional-grade mapping features
- Production-ready implementation

**Ready to Go!** 🚀

---

**Last Updated:** December 18, 2025  
**Status:** ✅ Production Ready

