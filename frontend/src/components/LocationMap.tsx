import React, { useState, useMemo, useEffect } from 'react';
import type { WildlifeDetection } from '../types';

interface LocationMapProps {
  detections: WildlifeDetection[];
}

// Simple map component using static map tiles and markers
const LocationMap: React.FC<LocationMapProps> = ({ detections }) => {
  const [zoom, setZoom] = useState(12);
  const [center, setCenter] = useState({ lat: -1.2921, lng: 36.8219 }); // Nairobi National Park default
  const [selectedDetection, setSelectedDetection] = useState<WildlifeDetection | null>(null);

  // Calculate species summary
  const speciesSummary = useMemo(() => {
    const summary: Record<string, number> = {};
    detections.forEach(d => {
      summary[d.species] = (summary[d.species] || 0) + (d.count || 1);
    });
    return Object.entries(summary).sort(([, a], [, b]) => b - a);
  }, [detections]);

  // Convert detection coordinates to lat/lng (mock conversion for now)
  const detectionsWithGeo = useMemo(() => {
    return detections.map(d => ({
      ...d,
      lat: center.lat + (d.coordinates.y / 10000), // Mock conversion
      lng: center.lng + (d.coordinates.x / 10000),
    }));
  }, [detections, center]);

  // Auto-fit bounds when new detections arrive
  useEffect(() => {
    if (detectionsWithGeo.length > 0) {
      const lats = detectionsWithGeo.map(d => d.lat);
      const lngs = detectionsWithGeo.map(d => d.lng);
      const avgLat = lats.reduce((a, b) => a + b, 0) / lats.length;
      const avgLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;
      setCenter({ lat: avgLat, lng: avgLng });
    }
  }, [detectionsWithGeo.length]);

  const handleZoomIn = () => setZoom(Math.min(18, zoom + 1));
  const handleZoomOut = () => setZoom(Math.max(8, zoom - 1));
  const handleReset = () => {
    setZoom(12);
    setCenter({ lat: -1.2921, lng: 36.8219 });
  };

  // Generate static map URL (using OpenStreetMap)
  const mapUrl = `https://tile.openstreetmap.org/${zoom}/${Math.floor((center.lng + 180) / 360 * Math.pow(2, zoom))}/${Math.floor((1 - Math.log(Math.tan(center.lat * Math.PI / 180) + 1 / Math.cos(center.lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom))}.png`;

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

      {/* Map Container */}
      <div className="flex-1 relative bg-gray-900 rounded-lg overflow-hidden border border-gray-800 group">
        {/* Placeholder Map Background (OpenStreetMap style) */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 to-blue-900/20">
          {/* Grid overlay for map-like appearance */}
          <div className="absolute inset-0 opacity-10">
            {Array.from({ length: 10 }).map((_, i) => (
              <React.Fragment key={i}>
                <div className="absolute w-full h-px bg-gray-500" style={{ top: `${i * 10}%` }} />
                <div className="absolute h-full w-px bg-gray-500" style={{ left: `${i * 10}%` }} />
              </React.Fragment>
            ))}
          </div>
          
          {/* Map attribution */}
          <div className="absolute bottom-2 left-2 text-[9px] text-gray-500 bg-black/50 px-2 py-1 rounded z-10">
            Map data © OpenStreetMap contributors
          </div>
        </div>

        {/* Detection Markers */}
        {detectionsWithGeo.map((d, index) => {
          // Calculate position on the map (relative to center)
          const xPercent = 50 + ((d.lng - center.lng) * 100 * zoom);
          const yPercent = 50 + ((center.lat - d.lat) * 100 * zoom);

          return (
            <div
              key={d.id}
              className="absolute group/marker cursor-pointer z-20 transition-transform hover:scale-125"
              style={{
                top: `${yPercent}%`,
                left: `${xPercent}%`,
                transform: 'translate(-50%, -100%)',
              }}
              onClick={() => setSelectedDetection(d)}
              onMouseEnter={() => setSelectedDetection(d)}
            >
              {/* Marker Pin */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-bounce"
                style={{ animationDuration: `${1 + index * 0.1}s` }}
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="currentColor"></path>
                <circle cx="12" cy="10" r="3" fill="white"></circle>
              </svg>

              {/* Pulse Effect */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-8 bg-red-500 rounded-full animate-ping opacity-30"></div>
            </div>
          );
        })}

        {/* Empty State */}
        {detections.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-30">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <p className="text-sm">No detections yet</p>
          </div>
        )}
      </div>

      {/* Zoom Controls */}
      <div className="absolute bottom-4 left-4 z-30 flex flex-col gap-1 bg-black/60 p-1.5 rounded-lg backdrop-blur-sm border border-gray-700">
        <button
          onClick={handleZoomIn}
          className="p-2 hover:bg-white/10 rounded transition-colors text-white"
          title="Zoom In"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
        <div className="text-center text-xs text-white font-mono py-1">{zoom}x</div>
        <button
          onClick={handleZoomOut}
          className="p-2 hover:bg-white/10 rounded transition-colors text-white"
          title="Zoom Out"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </div>

      {/* Info Popup for Selected Detection */}
      {selectedDetection && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 max-w-xs">
          <div className="bg-gray-900 border-2 border-emerald-500 rounded-xl p-4 shadow-2xl shadow-emerald-500/20">
            <div className="flex justify-between items-start mb-3">
              <h4 className="font-bold text-white text-lg">{selectedDetection.species}</h4>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDetection(null);
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            {selectedDetection.thumbnail && (
              <img
                src={selectedDetection.thumbnail}
                alt={selectedDetection.species}
                className="w-full h-32 object-cover rounded-lg mb-3"
              />
            )}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Count:</span>
                <span className="text-white font-semibold">{selectedDetection.count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Confidence:</span>
                <span className="text-emerald-400 font-semibold">{Math.round(selectedDetection.confidence * 100)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Behavior:</span>
                <span className="text-white font-semibold">{selectedDetection.behavior}</span>
              </div>
              <div className="pt-2 border-t border-gray-700">
                <span className="text-gray-400 text-xs">
                  {new Date(selectedDetection.timestamp).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Coordinates Display */}
      <div className="absolute bottom-2 right-2 text-[10px] text-emerald-600/50 font-mono bg-black/50 px-2 py-1 rounded">
        {center.lat.toFixed(4)}°N, {center.lng.toFixed(4)}°E
      </div>
    </div>
  );
};

export default LocationMap;

