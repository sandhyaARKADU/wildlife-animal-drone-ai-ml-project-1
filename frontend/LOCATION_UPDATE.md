# 📍 Default Location Update

## ✅ Updated to Bandipur National Park

The Google Maps default location has been updated to **Bandipur National Park, Karnataka, India**.

### Coordinates:
- **Latitude:** 11.6571° N
- **Longitude:** 76.6260° E
- **Default Zoom:** 11 (shows the forest area nicely)

### Location Details:
- **Name:** Bandipur National Park
- **State:** Karnataka, India
- **Type:** Tiger Reserve & National Park
- **Famous For:** Wildlife conservation, tigers, elephants, and diverse fauna

---

## 🗺️ What Changed

### Before:
- Default center: Nairobi National Park, Kenya
- Coordinates: -1.2921° N, 36.8219° E

### After:
- Default center: Bandipur National Park, Karnataka, India
- Coordinates: 11.6571° N, 76.6260° E

---

## 🎯 Impact

When the map loads:
1. **Initial View:** Shows Bandipur National Park area
2. **Zoom Level:** 11 (good for viewing the forest region)
3. **Reset Button:** Returns to Bandipur when clicked
4. **Auto-fit:** Still works - centers on detections when wildlife is found

---

## 🧪 Testing

To verify the change:

1. **Start the app:**
   ```bash
   npm run dev
   ```

2. **Open the dashboard:**
   - Navigate to http://localhost:5173
   - Go to "Live Ops" tab

3. **Check the map:**
   - Should show Bandipur National Park area
   - You should see forest/terrain in Karnataka, India
   - Coordinates at bottom should show: ~11.6571°N, 76.6260°E

4. **Test reset:**
   - Pan/zoom the map
   - Click the reset button (🔄)
   - Map should return to Bandipur

---

## 📝 Technical Details

### File Modified:
- `frontend/src/components/GoogleLocationMap.tsx`

### Changes Made:
```typescript
// Before
const DEFAULT_CENTER = { lat: -1.2921, lng: 36.8219 }; // Nairobi
const DEFAULT_ZOOM = 12;

// After
const DEFAULT_CENTER = { lat: 11.6571, lng: 76.6260 }; // Bandipur
const DEFAULT_ZOOM = 11;
```

---

## 🌍 About Bandipur National Park

**Bandipur National Park** is one of India's most well-managed tiger reserves and is part of the Nilgiri Biosphere Reserve. It's home to:

- 🐅 Tigers
- 🐘 Elephants
- 🦌 Deer (spotted deer, sambar, barking deer)
- 🐒 Monkeys
- 🐻 Sloth bears
- 🦅 Various bird species

**Perfect for wildlife tracking!** 🦁

---

## 🔄 Future Customization

To change the default location again:

1. **Find coordinates:**
   - Use Google Maps to find your location
   - Right-click → "What's here?"
   - Copy latitude and longitude

2. **Update the code:**
   - Open `frontend/src/components/GoogleLocationMap.tsx`
   - Find `DEFAULT_CENTER` constant
   - Update with new coordinates

3. **Adjust zoom:**
   - Lower number = zoomed out (see more area)
   - Higher number = zoomed in (see less area)
   - Recommended: 10-13 for national parks

---

## ✅ Status

**Status:** ✅ Complete  
**Updated:** December 18, 2025  
**Default Location:** Bandipur National Park, Karnataka, India

---

**The map will now load showing Bandipur Forest by default!** 🗺️🌲

