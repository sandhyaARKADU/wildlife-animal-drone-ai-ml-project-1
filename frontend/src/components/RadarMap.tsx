import React, { useMemo } from 'react';
import type { WildlifeDetection } from '../types';

interface RadarMapProps {
  detections: WildlifeDetection[];
}

const RadarMap: React.FC<RadarMapProps> = ({ detections }) => {
  // Calculate total count per species for the HUD
  const speciesSummary = useMemo(() => {
    const summary: Record<string, number> = {};
    detections.forEach(d => {
      summary[d.species] = (summary[d.species] || 0) + (d.count || 1);
    });
    // Sort by count descending
    return Object.entries(summary).sort(([, a], [, b]) => b - a);
  }, [detections]);

  return (
    <div className="glass-panel rounded-xl p-4 flex flex-col h-full relative overflow-hidden">
      <h3 className="text-lg font-semibold text-emerald-400 mb-4 z-10 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><line x1="12" y1="2" x2="12" y2="22"></line><circle cx="12" cy="12" r="3"></circle></svg>
        Tactical Radar
      </h3>
      
      {/* HUD: Species Counter Overlay */}
      {speciesSummary.length > 0 && (
        <div className="absolute top-4 right-4 z-20 max-w-[140px] pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm border border-emerald-500/30 rounded p-2 shadow-lg">
            <h4 className="text-[9px] text-emerald-500/80 uppercase tracking-widest mb-1 border-b border-emerald-900/50 pb-1">Targets</h4>
            <div className="space-y-1 max-h-[120px] overflow-y-auto scrollbar-none">
              {speciesSummary.map(([species, count]) => (
                 <div key={species} className="flex justify-between items-center text-[10px] leading-tight">
                    <span className="text-gray-300 truncate mr-2">{species}</span>
                    <span className="font-mono text-emerald-400 font-bold">{count}</span>
                 </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 relative flex items-center justify-center">
        {/* Radar Circles */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
          <div className="w-[80%] h-[80%] rounded-full border border-emerald-500"></div>
          <div className="w-[60%] h-[60%] rounded-full border border-emerald-500 absolute"></div>
          <div className="w-[40%] h-[40%] rounded-full border border-emerald-500 absolute"></div>
          <div className="w-[20%] h-[20%] rounded-full border border-emerald-500 absolute"></div>
          <div className="w-full h-[1px] bg-emerald-500 absolute top-1/2 left-0"></div>
          <div className="h-full w-[1px] bg-emerald-500 absolute left-1/2 top-0"></div>
        </div>

        {/* Scanning Effect */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-emerald-500/10 to-transparent w-full h-full animate-spin-slow pointer-events-none" style={{ animationDuration: '4s' }}></div>

        {/* Drone Icon */}
        <div className="relative z-10 text-emerald-500">
           <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="animate-pulse"><path d="M12 2L2 7l10 5 10-5-10-5zm0 9l2-5-2 5zm0 0l-2-5 2 5z"></path><path d="M2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>
        </div>

        {/* Detections */}
        {detections.map((d) => (
          <div
            key={d.id}
            className="absolute w-3 h-3 bg-red-500 rounded-full shadow-[0_0_10px_rgba(239,68,68,0.8)] cursor-pointer hover:scale-150 transition-transform group"
            style={{
              top: `${50 - (d.coordinates.y / 2)}%`,
              left: `${50 + (d.coordinates.x / 2)}%`,
            }}
          >
             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/80 text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity border border-gray-700 z-50 pointer-events-none">
                {d.species} ({d.count})
             </div>
          </div>
        ))}
      </div>
      
      <div className="absolute bottom-2 right-2 text-xs text-emerald-600/50 font-mono">
        RNG: 500m
      </div>
    </div>
  );
};

export default RadarMap;