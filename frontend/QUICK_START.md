# 🚀 Quick Start - Testing New Features

## Step-by-Step Testing Guide

### 1️⃣ Start the Application

```bash
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/frontend
npm run dev
```

The app will open at `http://localhost:5173` (or similar port shown in terminal)

---

### 2️⃣ Test Cloud Import Feature

#### What You'll See:
In the **Media Feed** panel, you'll now see **TWO buttons** instead of one:

```
┌─────────────────────────────────────────────┐
│  📹 Media Feed            VIDEO | IMAGES    │
│                                             │
│  [Local]  [Cloud] ← NEW!                   │
└─────────────────────────────────────────────┘
```

#### How to Test:

**Option A: Test with Google Drive**
1. Click the **"Cloud"** button (blue gradient)
2. Modal opens with 3 provider options
3. Select **"Google Drive"** (should be selected by default)
4. Paste a public Google Drive video link
5. Click **"Import VIDEO"**
6. Video should load in the player

**Option B: Test with S3**
1. Click the **"Cloud"** button
2. Select **"Amazon S3"**
3. Paste an S3 URL (e.g., `https://bucket.s3.region.amazonaws.com/video.mp4`)
4. Click **"Import VIDEO"**

**Option C: Test with Azure**
1. Click the **"Cloud"** button
2. Select **"Azure Blob"**
3. Paste an Azure blob URL
4. Click **"Import VIDEO"**

---

### 3️⃣ Test Interactive Map

#### What You'll See:
The right side panel now shows **"Location Map"** instead of "Tactical Radar":

```
┌─────────────────────────────────────┐
│  📍 Location Map              🔄    │
│                                     │
│  ┌─────────────────────────────┐   │
│  │                             │   │
│  │    🔴 ← Red markers         │   │
│  │    🔴    appear here        │   │
│  │         for detections      │   │
│  │                             │   │
│  └─────────────────────────────┘   │
│                                     │
│  [+]  Zoom controls                 │
│  [12x]                              │
│  [-]                                │
└─────────────────────────────────────┘
```

#### How to Test:

1. **Upload media** (local or cloud)
2. Click **"Spot Animals"** or **"Analyze Frame"**
3. Wait for AI analysis to complete
4. **Look at the map** - red markers should appear!
5. **Click a marker** - popup shows detection details
6. **Try zoom controls**:
   - Click **"+"** to zoom in
   - Click **"-"** to zoom out
   - Click **🔄** to reset view
7. **Check species summary** in top-right corner of map

---

### 4️⃣ Visual Checklist

After starting the app, you should see:

✅ **Media Feed Panel:**
- [ ] Two buttons: "Local" (gray) and "Cloud" (blue)
- [ ] Settings gear icon
- [ ] Mode toggle (VIDEO | IMAGES)

✅ **Cloud Import Modal** (when "Cloud" clicked):
- [ ] Three provider cards: Google Drive, Amazon S3, Azure Blob
- [ ] URL input field
- [ ] Quick tips section
- [ ] Cancel and Import buttons

✅ **Location Map Panel:**
- [ ] Map title says "Location Map" (not "Tactical Radar")
- [ ] Zoom controls on bottom-left
- [ ] Reset button on top-right
- [ ] Species summary box (appears after detections)
- [ ] Coordinates display at bottom-right

✅ **After Analysis:**
- [ ] Red animated markers on map
- [ ] Pulse effects around markers
- [ ] Click marker shows popup with:
  - Species name
  - Thumbnail image
  - Count, confidence, behavior
  - Timestamp

---

### 5️⃣ Expected Behavior

#### Cloud Import:
```
Click "Cloud" 
  → Modal Opens
  → Select Provider
  → Paste URL
  → Click Import
  → Media Loads
  → Ready to Analyze
```

#### Map Interaction:
```
Analyze Media
  → Red Markers Appear
  → Click Marker
  → Popup Shows Details
  → Use Zoom Controls
  → Explore Map
```

---

### 6️⃣ Troubleshooting

**Problem**: "Cloud" button not showing
- **Check**: Make sure you're running the updated code
- **Solution**: Refresh the browser (Ctrl+R or Cmd+R)

**Problem**: Cloud import fails
- **Check**: Is the URL public/accessible?
- **Solution**: Try a different URL or use local upload

**Problem**: Map is empty
- **Check**: Have you run analysis on any media?
- **Solution**: Upload and analyze media first

**Problem**: Markers not showing
- **Check**: Did analysis complete successfully?
- **Solution**: Check browser console for errors

---

### 7️⃣ Demo Workflow

Here's a complete demo workflow:

1. **Start App**: `npm run dev`
2. **Click "Cloud"** button
3. **Select "Google Drive"**
4. **Paste a test video URL**
5. **Click "Import VIDEO"**
6. **Wait for video to load**
7. **Click "Analyze Frame"**
8. **Wait for AI analysis** (~5-10 seconds)
9. **See results**:
   - Detection list updates
   - Red marker appears on map
   - Stats panel shows counts
10. **Click the red marker**
11. **See detection details popup**
12. **Try zoom controls**
13. **Check species summary**

---

### 8️⃣ Screenshots Reference

#### Media Feed - Before:
```
[Upload Video] ← Single button
```

#### Media Feed - After:
```
[Local] [Cloud] ← Two buttons
          ↑
       Blue gradient
```

#### Map - Before:
```
Tactical Radar
  • Circular grid
  • Abstract coordinates
  • Scan line animation
```

#### Map - After:
```
Location Map
  • Real geography
  • Red pin markers
  • Zoom controls
  • Interactive popups
```

---

### 9️⃣ Test Data

If you need test data:

**Sample Public S3 URL** (example format):
```
https://commoncrawl.s3.amazonaws.com/sample.mp4
```

**Sample Google Drive URL** (example format):
```
https://drive.google.com/file/d/1a2b3c4d5e6f7g8h9i0j/view
```

---

### 🔟 Success Criteria

You know it's working when:

✅ Cloud button opens a modal  
✅ Modal shows 3 cloud providers  
✅ Can paste URLs and import  
✅ Map shows "Location Map" title  
✅ Red markers appear after analysis  
✅ Can click markers to see details  
✅ Zoom controls work  
✅ Species summary shows up  
✅ No console errors  

---

## 🎉 You're Done!

If all the above works, the new features are successfully integrated!

**Need Help?**
- Check `FEATURES_GUIDE.md` for detailed documentation
- Check `FRONTEND_UPDATES.md` for technical details
- Check browser console for error messages

---

**Last Updated**: December 18, 2025  
**Status**: Ready to Test ✅

