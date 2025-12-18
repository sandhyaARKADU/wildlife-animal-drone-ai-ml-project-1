# Google Maps Integration Guide

## 📍 Overview

This project now uses the official [Google Maps Platform](https://developers.google.com/maps/documentation) with the [@vis.gl/react-google-maps](https://visgl.github.io/react-google-maps/) library, following [Google's official React integration guide](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js).

---

## 🚀 What's Integrated

### Features Implemented:

✅ **Real Google Maps** - Satellite, roadmap, terrain views  
✅ **Advanced Markers** - Custom red pins for wildlife detections  
✅ **Info Windows** - Click markers to see detection details  
✅ **Interactive Controls** - Zoom, pan, drag to explore  
✅ **Auto-centering** - Map automatically fits all detection markers  
✅ **Species Summary** - Live counter overlay showing detected animals  
✅ **Responsive Design** - Works on desktop, tablet, and mobile  

---

## 📦 Installation

### Step 1: Install Dependencies

```bash
cd frontend
npm install
```

This will install the new dependency:
- `@vis.gl/react-google-maps` v1.3.5

### Step 2: Set up API Key

Create a `.env` file in the `frontend` directory:

```env
VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```

See `ENV_SETUP.md` for detailed instructions on getting your API key.

### Step 3: Run the Application

```bash
npm run dev
```

---

## 🗺️ Component Architecture

### File Structure:

```
frontend/src/components/
├── GoogleLocationMap.tsx     (NEW - Real Google Maps integration)
├── LocationMap.tsx           (OLD - Mock map, can be removed)
├── RadarMap.tsx             (DEPRECATED - Tactical radar)
└── DashboardView.tsx        (UPDATED - Uses GoogleLocationMap)
```

### Component Hierarchy:

```
App
└── DashboardView
    └── GoogleLocationMap
        └── APIProvider (from @vis.gl/react-google-maps)
            └── Map
                ├── AdvancedMarker (for each detection)
                └── InfoWindow (for selected detection)
```

---

## 🎨 Features Breakdown

### 1. Map Component

Uses Google's official `Map` component with customizations:

```tsx
<Map
  mapId="ecoscan-wildlife-map"
  defaultCenter={{ lat: -1.2921, lng: 36.8219 }}
  defaultZoom={12}
  gestureHandling="greedy"
  zoomControl={true}
/>
```

**Key Properties:**
- `mapId`: Required for advanced features (styled maps, 3D, etc.)
- `gestureHandling="greedy"`: Allows zoom/pan without Ctrl/Cmd key
- Built-in zoom controls enabled
- Street view and map type controls hidden for cleaner UI

### 2. Advanced Markers

Each wildlife detection gets a custom marker:

```tsx
<AdvancedMarker
  position={{ lat, lng }}
  onClick={() => handleMarkerClick(detection)}
>
  <Pin
    background="#ef4444"      // Red color
    borderColor="#991b1b"      // Dark red border
    glyphColor="#ffffff"       // White center
    scale={1.2}                // Slightly larger
  />
</AdvancedMarker>
```

**Marker Features:**
- Animated entrance
- Click to select
- Hover effects
- Custom styling with Pin component

### 3. Info Windows

Click a marker to see detection details:

```tsx
<InfoWindow
  position={{ lat, lng }}
  onCloseClick={() => setSelectedDetection(null)}
  headerContent={<h4>{species}</h4>}
>
  <DetectionDetails detection={selectedDetection} />
</InfoWindow>
```

**Shows:**
- Species name
- Thumbnail image
- Count, confidence, behavior
- Timestamp

### 4. Auto-fit Bounds

Map automatically centers on all detections:

```tsx
const mapBounds = useMemo(() => {
  if (detectionsWithGeo.length === 0) return null;
  
  const lats = detectionsWithGeo.map(d => d.lat);
  const lngs = detectionsWithGeo.map(d => d.lng);
  
  return {
    center: {
      lat: lats.reduce((a, b) => a + b, 0) / lats.length,
      lng: lngs.reduce((a, b) => a + b, 0) / lngs.length,
    },
    zoom: 13,
  };
}, [detectionsWithGeo]);
```

---

## 🔧 Technical Implementation

### API Provider Setup

Following [Google's documentation](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js#3), we wrap the map in an `APIProvider`:

```tsx
<APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
  <Map {...mapProps}>
    {/* Markers and InfoWindows */}
  </Map>
</APIProvider>
```

### Coordinate Conversion

Currently using mock GPS coordinates:

```tsx
const detectionsWithGeo = detections.map(d => ({
  ...d,
  lat: DEFAULT_CENTER.lat + (d.coordinates.y / 10000),
  lng: DEFAULT_CENTER.lng + (d.coordinates.x / 10000),
}));
```

**For Production:**
Replace with real GPS coordinates from drone telemetry data.

### State Management

```tsx
const [selectedDetection, setSelectedDetection] = useState<WildlifeDetection | null>(null);
const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);
```

React state handles:
- Selected marker (for InfoWindow)
- Map center (for programmatic panning)
- Zoom level (for user control)

---

## 🎯 User Interactions

### Supported Gestures:

| Action | Effect |
|--------|--------|
| **Click marker** | Shows info window with detection details |
| **Drag map** | Pan to explore area |
| **Scroll wheel** | Zoom in/out |
| **Pinch (mobile)** | Zoom in/out |
| **Double-click** | Zoom in |
| **Two-finger drag (mobile)** | Tilt map (3D) |
| **Reset button** | Return to default/auto-fit view |

### Event Handlers:

```tsx
// Marker click
const handleMarkerClick = useCallback((detection) => {
  setSelectedDetection(detection);
  setMapCenter({ lat: detection.lat, lng: detection.lng });
}, []);

// Reset view
const handleReset = () => {
  setMapCenter(mapBounds?.center || DEFAULT_CENTER);
  setMapZoom(mapBounds?.zoom || DEFAULT_ZOOM);
  setSelectedDetection(null);
};
```

---

## 🎨 Customization Options

### Change Map Style

Create a custom Map ID in [Google Cloud Console](https://console.cloud.google.com/google/maps-apis/studio/maps) and update:

```tsx
<Map mapId="your-custom-map-id" />
```

### Customize Markers

Modify the `Pin` component properties:

```tsx
<Pin
  background="#10b981"      // Green
  borderColor="#047857"
  glyphColor="#ffffff"
  scale={1.5}               // Larger
/>
```

Or use custom SVG/HTML:

```tsx
<AdvancedMarker position={position}>
  <div className="custom-marker">
    <img src="/custom-icon.svg" />
  </div>
</AdvancedMarker>
```

### Add Circle Radius

Following [Google's drawing guide](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js#9):

```tsx
import { Circle } from '@vis.gl/react-google-maps';

<Circle
  center={markerPosition}
  radius={800}  // meters
  strokeColor="#0c4cb3"
  fillColor="#3b82f6"
  fillOpacity={0.3}
/>
```

---

## 🚨 Error Handling

### API Key Missing

Shows user-friendly error message with instructions:

```tsx
if (!apiKey) {
  return (
    <div className="error-state">
      <h4>Google Maps API Key Missing</h4>
      <p>Add VITE_GOOGLE_MAPS_API_KEY to .env file</p>
      <a href="https://console.cloud.google.com/google/maps-apis">
        Get API Key
      </a>
    </div>
  );
}
```

### No Detections

Shows placeholder when no wildlife detected:

```tsx
{detections.length === 0 && (
  <div className="empty-state">
    <svg>...</svg>
    <p>No detections yet</p>
  </div>
)}
```

---

## 📊 Performance Optimizations

### 1. Memoized Calculations

```tsx
const detectionsWithGeo = useMemo(() => {
  // Expensive coordinate conversion
}, [detections]);

const speciesSummary = useMemo(() => {
  // Count aggregation
}, [detections]);
```

### 2. Callback Optimization

```tsx
const handleMarkerClick = useCallback((detection) => {
  // Prevents re-creation on every render
}, []);
```

### 3. Conditional Rendering

Only render InfoWindow when marker is selected:

```tsx
{selectedDetection && (
  <InfoWindow ... />
)}
```

---

## 🌍 Production Considerations

### 1. Real GPS Coordinates

Replace mock coordinates with drone telemetry:

```tsx
const detectionsWithGeo = detections.map(d => ({
  ...d,
  lat: d.gps?.latitude || DEFAULT_CENTER.lat,
  lng: d.gps?.longitude || DEFAULT_CENTER.lng,
}));
```

### 2. API Key Security

- Use HTTP referrer restrictions
- Enable billing (removes watermark)
- Monitor usage in Cloud Console
- Set up budget alerts

### 3. Optimize Map Loading

```tsx
<Map
  defaultZoom={12}
  reuseMaps={true}        // Reuse map instances
  disableDefaultUI={true}  // Remove unnecessary controls
/>
```

### 4. Cluster Markers (for many detections)

```bash
npm install @googlemaps/markerclusterer
```

```tsx
import { MarkerClusterer } from '@googlemaps/markerclusterer';
// Group nearby markers for better performance
```

---

## 📚 Additional Resources

### Official Documentation:
- [Google Maps Platform for React](https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js)
- [@vis.gl/react-google-maps Docs](https://visgl.github.io/react-google-maps/)
- [Maps JavaScript API Reference](https://developers.google.com/maps/documentation/javascript/reference)
- [Advanced Markers Guide](https://developers.google.com/maps/documentation/javascript/advanced-markers)

### Code Examples:
- [Official React Samples](https://github.com/visgl/react-google-maps/tree/main/examples)
- [Google Maps Platform Samples](https://github.com/googlemaps/js-samples)

### Getting Help:
- [Stack Overflow - google-maps tag](https://stackoverflow.com/questions/tagged/google-maps)
- [GitHub Issues](https://github.com/visgl/react-google-maps/issues)
- [Google Maps Platform Discord](https://discord.gg/google-maps-platform)

---

## ✅ Testing Checklist

- [ ] API key is set in `.env`
- [ ] Map loads without errors
- [ ] Markers appear for each detection
- [ ] Clicking marker shows info window
- [ ] Info window displays correct data
- [ ] Map auto-centers on detections
- [ ] Reset button works
- [ ] Species summary updates correctly
- [ ] Zoom controls work
- [ ] No console errors
- [ ] Responsive on mobile

---

**Last Updated:** December 18, 2025  
**Google Maps API Version:** Latest  
**React Google Maps Library:** @vis.gl/react-google-maps v1.3.5

