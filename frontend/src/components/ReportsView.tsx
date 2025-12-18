import React, { useState, useMemo } from 'react';
import type { WildlifeDetection } from '../types';

interface ReportsViewProps {
  detections: WildlifeDetection[];
  onClearHistory: () => void;
}

const ReportsView: React.FC<ReportsViewProps> = ({ detections, onClearHistory }) => {
  const [speciesFilter, setSpeciesFilter] = useState<string>('All');
  const [minConfidence, setMinConfidence] = useState<number>(0);

  // Extract unique species for filter dropdown
  const speciesList = useMemo(() => {
    const species = new Set(detections.map(d => d.species));
    return ['All', ...Array.from(species)];
  }, [detections]);

  // Filter detections
  const filteredDetections = useMemo(() => {
    return detections.filter(d => {
      const matchesSpecies = speciesFilter === 'All' || d.species === speciesFilter;
      const matchesConfidence = d.confidence >= minConfidence;
      return matchesSpecies && matchesConfidence;
    }).reverse(); // Newest first
  }, [detections, speciesFilter, minConfidence]);

  // Export to CSV
  const handleExport = () => {
    const headers = ['Timestamp', 'ID', 'Species', 'Count', 'Confidence', 'Behavior', 'Description'];
    const rows = filteredDetections.map(d => [
      new Date(d.timestamp).toISOString(),
      d.id,
      d.species,
      d.count,
      d.confidence.toFixed(2),
      `"${d.behavior}"`, // Quote to handle commas
      `"${d.description}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `wildlife_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="glass-panel rounded-xl p-4 md:p-6 h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center mb-4 md:mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            Mission Reports
          </h2>
          <p className="text-gray-400 text-sm mt-1">Review analysis logs, captured imagery, and export data.</p>
        </div>
        
        <div className="flex gap-2">
            <button 
                onClick={handleExport}
                className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                Export CSV
            </button>
            <button 
                onClick={onClearHistory}
                className="bg-red-900/50 hover:bg-red-800/80 text-red-200 border border-red-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
                Clear History
            </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex-shrink-0 bg-gray-800/50 p-3 md:p-4 rounded-lg border border-gray-700 mb-4 md:mb-6 flex flex-wrap gap-3 md:gap-4 items-end">
        <div>
            <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider">Species Filter</label>
            <select 
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
                className="bg-gray-900 border border-gray-700 text-white text-sm rounded-md focus:ring-emerald-500 focus:border-emerald-500 block w-48 p-2.5 cursor-pointer"
            >
                {speciesList.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
        </div>
        <div>
            <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider">Min Confidence: {Math.round(minConfidence * 100)}%</label>
            <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                className="w-48 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
        </div>
        <div className="ml-auto text-sm text-gray-400">
            Showing <span className="text-white font-bold">{filteredDetections.length}</span> records
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-1 scrollbar-thin">
        {filteredDetections.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <p>No records found matching criteria.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredDetections.map(d => (
                    <div key={d.id} className="bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden flex flex-col hover:border-emerald-500/30 transition-colors">
                        {/* Image Preview */}
                        <div className="relative h-48 bg-black w-full overflow-hidden group">
                           {d.thumbnail ? (
                               <>
                               <img src={d.thumbnail} alt={d.species} className="w-full h-full object-contain" />
                               {/* Overlay Bounding Boxes on Hover (Simplified) */}
                               {d.boundingBoxes && d.boundingBoxes.map((box, idx) => (
                                   <div 
                                     key={idx}
                                     className="absolute border border-red-500 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                                     style={{
                                         top: `${box.ymin * 100}%`,
                                         left: `${box.xmin * 100}%`,
                                         height: `${(box.ymax - box.ymin) * 100}%`,
                                         width: `${(box.xmax - box.xmin) * 100}%`
                                     }}
                                   />
                               ))}
                               </>
                           ) : (
                               <div className="w-full h-full flex items-center justify-center text-gray-700">No Image</div>
                           )}
                           <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded text-xs font-mono text-emerald-400 border border-emerald-900">
                               {Math.round(d.confidence * 100)}% CONF
                           </div>
                        </div>

                        {/* Content */}
                        <div className="p-4 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg text-white">{d.species}</h3>
                                <span className="text-sm bg-gray-800 px-2 py-0.5 rounded text-gray-300">Cnt: {d.count}</span>
                            </div>
                            <p className="text-sm text-gray-400 mb-3 line-clamp-2 italic">"{d.description}"</p>
                            
                            <div className="mt-auto pt-3 border-t border-gray-800 flex justify-between items-center text-xs text-gray-500">
                                <span>{new Date(d.timestamp).toLocaleString()}</span>
                                <span className="uppercase">{d.behavior}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default ReportsView;