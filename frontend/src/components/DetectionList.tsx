import React from 'react';
import type { WildlifeDetection } from '../types';

interface DetectionListProps {
  detections: WildlifeDetection[];
}

const DetectionList: React.FC<DetectionListProps> = ({ detections }) => {
  return (
    <div className="glass-panel rounded-xl p-4 h-full flex flex-col overflow-hidden">
      <h3 className="text-lg font-semibold text-emerald-400 mb-3 flex items-center gap-2 flex-shrink-0">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        Recent Logs
        {detections.length > 0 && (
          <span className="ml-auto text-xs bg-emerald-900/30 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800">
            {detections.length}
          </span>
        )}
      </h3>
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5 scrollbar-thin">
        {detections.length === 0 ? (
          <div className="text-gray-500 text-sm text-center italic mt-10">No detections logged yet.</div>
        ) : (
          detections.slice().reverse().map((d) => (
            <div key={d.id} className="bg-gray-800/60 p-2.5 rounded-lg border border-gray-700 hover:border-emerald-500/50 transition-colors flex gap-2.5 flex-shrink-0">
              {d.thumbnail && (
                <div className="w-14 h-14 rounded overflow-hidden bg-gray-900 flex-shrink-0 border border-gray-700">
                  <img src={d.thumbnail} alt={d.species} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-sm text-white truncate">{d.species}</h4>
                  <span className="text-[10px] text-emerald-400 font-mono bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-800 whitespace-nowrap">
                    {Math.round(d.confidence * 100)}%
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="bg-gray-700 px-1.5 py-0.5 rounded text-gray-300">×{d.count}</span>
                    <span className="truncate opacity-75">{d.behavior}</span>
                </div>
                <div className="text-[10px] text-gray-500 mt-0.5 truncate">
                    {new Date(d.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default DetectionList;