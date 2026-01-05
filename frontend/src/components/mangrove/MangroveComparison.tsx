/**
 * Mangrove Comparison Component
 * Compare mangrove health between two time periods for the same area
 */
import React, { useState, useEffect } from 'react';
import { mangroveService } from '../../services/mangroveService';
import type { MangroveDetection, Area, TimelineResponse } from '../../types/mangrove';

const MangroveComparison: React.FC = () => {
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [selectedDetections, setSelectedDetections] = useState<{
    detection1?: MangroveDetection;
    detection2?: MangroveDetection;
  }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAreas();
  }, []);

  const loadAreas = async () => {
    try {
      const response = await mangroveService.getAreas();
      setAreas(response.areas);
    } catch (error) {
      console.error('Failed to load areas:', error);
    }
  };

  const loadAreaTimeline = async (areaId: string) => {
    setLoading(true);
    try {
      const response = await mangroveService.getAreaTimeline(areaId);
      setTimeline(response);
      
      // Auto-select latest two detections for comparison
      if (response.timeline.length >= 2) {
        const latest = response.timeline[response.timeline.length - 1];
        const previous = response.timeline[response.timeline.length - 2];
        
        const [det1, det2] = await Promise.all([
          mangroveService.getDetection(previous.detection_id),
          mangroveService.getDetection(latest.detection_id)
        ]);
        
        setSelectedDetections({
          detection1: det1.detection,
          detection2: det2.detection
        });
      }
    } catch (error) {
      console.error('Failed to load timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAreaChange = (areaId: string) => {
    setSelectedArea(areaId);
    if (areaId) {
      loadAreaTimeline(areaId);
    } else {
      setTimeline(null);
      setSelectedDetections({});
    }
  };

  const calculateChange = (current: number, previous: number) => {
    const change = current - previous;
    const percent = previous > 0 ? (change / previous) * 100 : 0;
    return { change, percent };
  };

  const { detection1, detection2 } = selectedDetections;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <span className="text-4xl">🔄</span>
          Mangrove Health Comparison
        </h2>
        <p className="text-gray-400">Compare mangrove health between two time periods</p>
      </div>

      {/* Area Selection */}
      <div className="glass-panel rounded-xl p-6">
        <label className="block text-sm font-medium text-gray-400 mb-2">
          Select Monitoring Area
        </label>
        <select
          value={selectedArea}
          onChange={(e) => handleAreaChange(e.target.value)}
          className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-3 text-lg"
        >
          <option value="">Choose an area to compare...</option>
          {areas.map(area => (
            <option key={area.id} value={area.id}>
              {area.name} - {area.survey_count} surveys
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="glass-panel rounded-xl p-12 text-center">
          <div className="inline-block animate-spin h-12 w-12 border-4 border-emerald-500 border-t-transparent rounded-full mb-4"></div>
          <p className="text-gray-400">Loading timeline data...</p>
        </div>
      )}

      {/* Comparison View */}
      {detection1 && detection2 && !loading && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tree Count Change */}
            {(() => {
              const { change, percent } = calculateChange(detection2.tree_count, detection1.tree_count);
              return (
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Tree Count Change</div>
                  <div className={`text-3xl font-bold ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {change >= 0 ? '+' : ''}{change}
                  </div>
                  <div className={`text-sm ${percent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {percent >= 0 ? '+' : ''}{percent.toFixed(1)}%
                  </div>
                </div>
              );
            })()}

            {/* Health Score Change */}
            {(() => {
              const { change } = calculateChange(detection2.health_score, detection1.health_score);
              return (
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Health Score Change</div>
                  <div className={`text-3xl font-bold ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {change >= 0 ? '+' : ''}{change.toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-400">
                    {detection1.health_score.toFixed(1)} → {detection2.health_score.toFixed(1)}
                  </div>
                </div>
              );
            })()}

            {/* Disease Status */}
            <div className="glass-panel rounded-xl p-6">
              <div className="text-sm text-gray-400 mb-1">Disease Status</div>
              <div className="text-lg font-bold text-white">
                {detection2.diseases_detected.length > detection1.diseases_detected.length ? (
                  <span className="text-red-400">+{detection2.diseases_detected.length - detection1.diseases_detected.length} New</span>
                ) : detection2.diseases_detected.length < detection1.diseases_detected.length ? (
                  <span className="text-green-400">-{detection1.diseases_detected.length - detection2.diseases_detected.length} Resolved</span>
                ) : (
                  <span className="text-gray-400">No Change</span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {detection1.diseases_detected.length} → {detection2.diseases_detected.length} diseases
              </div>
            </div>
          </div>

          {/* Side-by-Side Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Previous Detection */}
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-blue-400">📅</span>
                Previous: {new Date(detection1.timestamp).toLocaleDateString()}
              </h3>
              
              <div className="space-y-3">
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <div className="text-xs text-gray-400">Health Score</div>
                  <div className="text-3xl font-bold text-white">{detection1.health_score.toFixed(1)}</div>
                  <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${
                    detection1.health_status === 'healthy' ? 'bg-green-600' :
                    detection1.health_status === 'stressed' ? 'bg-yellow-600' :
                    detection1.health_status === 'declining' ? 'bg-orange-600' : 'bg-red-600'
                  } text-white font-bold`}>
                    {detection1.health_status.toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Tree Count</div>
                    <div className="text-xl font-bold text-white">{detection1.tree_count}</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Canopy Density</div>
                    <div className="text-xl font-bold text-white">{detection1.canopy_density.toFixed(1)}%</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Defoliation</div>
                    <div className="text-xl font-bold text-white">{detection1.defoliation_percentage.toFixed(1)}%</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Diseases</div>
                    <div className="text-xl font-bold text-white">{detection1.diseases_detected.length}</div>
                  </div>
                </div>

                {detection1.diseases_detected.length > 0 && (
                  <div className="bg-red-900/20 border border-red-500 rounded-lg p-3">
                    <div className="text-xs text-red-400 font-bold mb-1">Diseases Detected:</div>
                    <ul className="list-disc list-inside text-sm text-red-200">
                      {detection1.diseases_detected.map((disease, idx) => (
                        <li key={idx}>{disease}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Current Detection */}
            <div className="glass-panel rounded-xl p-6 ring-2 ring-emerald-500">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-emerald-400">📅</span>
                Current: {new Date(detection2.timestamp).toLocaleDateString()}
              </h3>
              
              <div className="space-y-3">
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <div className="text-xs text-gray-400">Health Score</div>
                  <div className="text-3xl font-bold text-white">{detection2.health_score.toFixed(1)}</div>
                  <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${
                    detection2.health_status === 'healthy' ? 'bg-green-600' :
                    detection2.health_status === 'stressed' ? 'bg-yellow-600' :
                    detection2.health_status === 'declining' ? 'bg-orange-600' : 'bg-red-600'
                  } text-white font-bold`}>
                    {detection2.health_status.toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Tree Count</div>
                    <div className="text-xl font-bold text-white">{detection2.tree_count}</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Canopy Density</div>
                    <div className="text-xl font-bold text-white">{detection2.canopy_density.toFixed(1)}%</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Defoliation</div>
                    <div className="text-xl font-bold text-white">{detection2.defoliation_percentage.toFixed(1)}%</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Diseases</div>
                    <div className="text-xl font-bold text-white">{detection2.diseases_detected.length}</div>
                  </div>
                </div>

                {detection2.diseases_detected.length > 0 && (
                  <div className="bg-red-900/20 border border-red-500 rounded-lg p-3">
                    <div className="text-xs text-red-400 font-bold mb-1">Diseases Detected:</div>
                    <ul className="list-disc list-inside text-sm text-red-200">
                      {detection2.diseases_detected.map((disease, idx) => (
                        <li key={idx}>{disease}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Change Summary */}
          <div className="glass-panel rounded-xl p-6 bg-gradient-to-r from-emerald-900/20 to-cyan-900/20 border border-emerald-500/50">
            <h3 className="text-xl font-bold text-white mb-4">Change Summary</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Metrics Comparison */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-gray-400 uppercase">Key Metrics</h4>
                
                {[
                  { label: 'Tree Count', prev: detection1.tree_count, curr: detection2.tree_count, unit: '' },
                  { label: 'Health Score', prev: detection1.health_score, curr: detection2.health_score, unit: '' },
                  { label: 'Canopy Density', prev: detection1.canopy_density, curr: detection2.canopy_density, unit: '%' },
                  { label: 'Defoliation', prev: detection1.defoliation_percentage, curr: detection2.defoliation_percentage, unit: '%' },
                ].map(({ label, prev, curr, unit }) => {
                  const change = curr - prev;
                  const percent = prev > 0 ? (change / prev) * 100 : 0;
                  return (
                    <div key={label} className="bg-gray-800/50 rounded-lg p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400 text-sm">{label}</span>
                        <span className={`font-bold ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {change >= 0 ? '+' : ''}{change.toFixed(1)}{unit}
                          {prev > 0 && <span className="text-xs ml-1">({percent >= 0 ? '+' : ''}{percent.toFixed(1)}%)</span>}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {prev.toFixed(1)}{unit} → {curr.toFixed(1)}{unit}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Disease Changes */}
              <div>
                <h4 className="text-sm font-bold text-gray-400 uppercase mb-3">Disease Changes</h4>
                
                {/* New Diseases */}
                {(() => {
                  const newDiseases = detection2.diseases_detected.filter(
                    d => !detection1.diseases_detected.includes(d)
                  );
                  const resolved = detection1.diseases_detected.filter(
                    d => !detection2.diseases_detected.includes(d)
                  );
                  
                  return (
                    <>
                      {newDiseases.length > 0 && (
                        <div className="bg-red-900/20 border border-red-500 rounded-lg p-3 mb-3">
                          <div className="text-xs text-red-400 font-bold mb-1">
                            ⚠️ New Diseases ({newDiseases.length})
                          </div>
                          <ul className="list-disc list-inside text-sm text-red-200">
                            {newDiseases.map((disease, idx) => (
                              <li key={idx}>{disease}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {resolved.length > 0 && (
                        <div className="bg-green-900/20 border border-green-500 rounded-lg p-3 mb-3">
                          <div className="text-xs text-green-400 font-bold mb-1">
                            ✅ Resolved Diseases ({resolved.length})
                          </div>
                          <ul className="list-disc list-inside text-sm text-green-200">
                            {resolved.map((disease, idx) => (
                              <li key={idx}>{disease}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {newDiseases.length === 0 && resolved.length === 0 && (
                        <div className="bg-gray-800/50 rounded-lg p-4 text-center text-gray-400">
                          No disease changes detected
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Time Interval */}
                {(() => {
                  const days = Math.floor((new Date(detection2.timestamp).getTime() - new Date(detection1.timestamp).getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <div className="mt-3 p-3 bg-gray-800/50 rounded-lg text-sm text-gray-400">
                      <span className="font-medium">Time Interval:</span> {days} days
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Timeline Graph */}
          {timeline && timeline.timeline.length > 0 && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Health Trend Over Time</h3>
              <div className="space-y-2">
                {timeline.timeline.map((point, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="text-xs text-gray-500 w-32">
                      {new Date(point.timestamp).toLocaleDateString()}
                    </div>
                    <div className="flex-1 bg-gray-800 rounded-full h-8 relative">
                      <div
                        className={`h-full rounded-full transition-all ${
                          point.health_score >= 80 ? 'bg-green-500' :
                          point.health_score >= 60 ? 'bg-yellow-500' :
                          point.health_score >= 30 ? 'bg-orange-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${point.health_score}%` }}
                      >
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-white">
                          {point.health_score.toFixed(0)}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 w-16">
                      {point.tree_count} trees
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedArea && !loading && (
        <div className="glass-panel rounded-xl p-12 text-center text-gray-500">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-4 opacity-50">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
            <line x1="12" y1="22.08" x2="12" y2="12"></line>
          </svg>
          <p>Select a monitoring area to view comparisons</p>
        </div>
      )}
    </div>
  );
};

export default MangroveComparison;

