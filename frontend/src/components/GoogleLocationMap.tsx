import React, { useState, useMemo, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import type { WildlifeDetection } from '../types';

interface GoogleLocationMapProps {
  detections: WildlifeDetection[];
}

// Default center: Bandipur National Park, Karnataka, India
const DEFAULT_CENTER = { lat: 11.6571, lng: 76.6260 };
const DEFAULT_ZOOM = 11;

const GoogleLocationMap: React.FC<GoogleLocationMapProps> = ({ detections }) => {
  const [selectedDetection, setSelectedDetection] = useState<WildlifeDetection | null>(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);

  // Get API key from environment variable
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  // Calculate species summary
  const speciesSummary = useMemo(() => {
    const summary: Record<string, number> = {};
    detections.forEach(d => {
      summary[d.species] = (summary[d.species] || 0) + (d.count || 1);
    });
    return Object.entries(summary).sort(([, a], [, b]) => b - a);
  }, [detections]);

  // Convert detection coordinates to lat/lng
  const detectionsWithGeo = useMemo(() => {
    return detections.map(d => ({
      ...d,
      // Mock conversion: in production, use real GPS coordinates
      lat: DEFAULT_CENTER.lat + (d.coordinates.y / 10000),
      lng: DEFAULT_CENTER.lng + (d.coordinates.x / 10000),
    }));
  }, [detections]);

  // Auto-center on detections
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

  // Handle marker click
  const handleMarkerClick = useCallback((detection: WildlifeDetection & { lat: number; lng: number }) => {
    setSelectedDetection(detection);
    setMapCenter({ lat: detection.lat, lng: detection.lng });
  }, []);

  // Reset to default view
  const handleReset = () => {
    if (mapBounds) {
      setMapCenter(mapBounds.center);
      setMapZoom(mapBounds.zoom);
    } else {
      setMapCenter(DEFAULT_CENTER);
      setMapZoom(DEFAULT_ZOOM);
    }
    setSelectedDetection(null);
  };

  // Show error if no API key
  if (!apiKey) {
    return (
      <div className="glass-panel rounded-xl p-4 flex flex-col h-full">
        <h3 className="text-lg font-semibold text-emerald-400 mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          Location Map
        </h3>
        <div className="flex-1 flex items-center justify-center bg-gray-900 rounded-lg border border-red-500/50">
          <div className="text-center p-6 max-w-md">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-red-500">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <h4 className="text-white font-bold mb-2">Google Maps API Key Missing</h4>
            <p className="text-sm text-gray-400 mb-4">
              To use the location map, add your Google Maps API key to the <code className="text-emerald-400">.env</code> file:
            </p>
            <div className="bg-gray-800 p-3 rounded text-left text-xs font-mono text-gray-300 overflow-x-auto">
              VITE_GOOGLE_MAPS_API_KEY=your_api_key
            </div>
            <p className="text-xs text-gray-500 mt-4">
              Get your API key at:{' '}
              <a href="https://console.cloud.google.com/google/maps-apis" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
                Google Cloud Console
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-xl p-4 flex flex-col h-full relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center mb-4 z-10">
        <h3 className="text-lg font-semibold text-emerald-400 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          Location Map
        </h3>
        <button
          onClick={handleReset}
          className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
          title="Reset View"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path>
            <path d="M21 3v5h-5"></path>
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path>
            <path d="M3 21v-5h5"></path>
          </svg>
        </button>
      </div>

      {/* Species Summary Overlay */}
      {speciesSummary.length > 0 && (
        <div className="absolute top-16 right-4 z-20 max-w-[160px]">
          <div className="bg-black/70 backdrop-blur-sm border border-emerald-500/30 rounded-lg p-3 shadow-lg">
            <h4 className="text-[10px] text-emerald-500/80 uppercase tracking-widest mb-2 border-b border-emerald-900/50 pb-1 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              Detected
            </h4>
            <div className="space-y-1.5 max-h-[140px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
              {speciesSummary.map(([species, count]) => (
                <div key={species} className="flex justify-between items-center text-[11px] leading-tight">
                  <span className="text-gray-300 truncate mr-2 flex items-center gap-1">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    {species}
                  </span>
                  <span className="font-mono text-emerald-400 font-bold text-xs">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Google Map Container */}
      <div className="flex-1 relative rounded-lg overflow-hidden border border-gray-800">
        <APIProvider apiKey={apiKey}>
          <Map
            mapId="wildlife-detection-map"
            defaultCenter={mapCenter}
            defaultZoom={mapZoom}
            center={mapCenter}
            zoom={mapZoom}
            gestureHandling="greedy"
            disableDefaultUI={false}
            zoomControl={true}
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            style={{ width: '100%', height: '100%' }}
            onCenterChanged={(e) => setMapCenter(e.detail.center)}
            onZoomChanged={(e) => setMapZoom(e.detail.zoom)}
          >
            {/* Render markers for each detection */}
            {detectionsWithGeo.map((detection) => (
              <AdvancedMarker
                key={detection.id}
                position={{ lat: detection.lat, lng: detection.lng }}
                onClick={() => handleMarkerClick(detection)}
                title={`${detection.species} (${detection.count})`}
              >
                <Pin
                  background="#ef4444"
                  borderColor="#991b1b"
                  glyphColor="#ffffff"
                  scale={1.2}
                />
              </AdvancedMarker>
            ))}

            {/* Info window for selected detection */}
            {selectedDetection && (
              <InfoWindow
                position={{ lat: (selectedDetection as any).lat, lng: (selectedDetection as any).lng }}
                onCloseClick={() => setSelectedDetection(null)}
                headerContent={
                  <h4 className="font-bold text-gray-900">{selectedDetection.species}</h4>
                }
              >
                <div className="p-2 min-w-[200px]">
                  {selectedDetection.thumbnail && (
                    <img
                      src={selectedDetection.thumbnail}
                      alt={selectedDetection.species}
                      className="w-full h-24 object-cover rounded mb-2"
                    />
                  )}
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Count:</span>
                      <span className="font-semibold">{selectedDetection.count}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Confidence:</span>
                      <span className="font-semibold text-emerald-600">
                        {Math.round(selectedDetection.confidence * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Behavior:</span>
                      <span className="font-semibold">{selectedDetection.behavior}</span>
                    </div>
                    <div className="pt-2 border-t border-gray-200">
                      <span className="text-xs text-gray-500">
                        {new Date(selectedDetection.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </InfoWindow>
            )}
          </Map>
        </APIProvider>

        {/* Empty State */}
        {detections.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-gray-900/50">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-30 text-gray-500">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <p className="text-sm text-gray-500">No detections yet</p>
          </div>
        )}
      </div>

      {/* Map Info Footer */}
      <div className="mt-2 flex justify-between items-center text-[10px] text-gray-500">
        <span>Powered by Google Maps</span>
        <span className="font-mono">
          {mapCenter.lat.toFixed(4)}°N, {mapCenter.lng.toFixed(4)}°E
        </span>
      </div>
    </div>
  );
};

export default GoogleLocationMap;

