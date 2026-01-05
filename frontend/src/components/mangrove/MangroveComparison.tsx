/**
 * Mangrove Comparison Component
 * Compare mangrove health between two time periods or two uploaded images
 */
import React, { useState, useEffect, useRef } from 'react';
import { mangroveService } from '../../services/mangroveService';
import type { ComparisonResult } from '../../services/mangroveService';
import type { MangroveDetection, Area, TimelineResponse } from '../../types/mangrove';

type ComparisonMode = 'upload' | 'historical';

const MangroveComparison: React.FC = () => {
  // Mode state
  const [mode, setMode] = useState<ComparisonMode>('upload');
  
  // Historical comparison state
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [selectedDetections, setSelectedDetections] = useState<{
    detection1?: MangroveDetection;
    detection2?: MangroveDetection;
  }>({});
  
  // Upload comparison state
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [preview1, setPreview1] = useState<string>('');
  const [preview2, setPreview2] = useState<string>('');
  const [label1, setLabel1] = useState('Before');
  const [label2, setLabel2] = useState('After');
  const [analysisMode, setAnalysisMode] = useState<'llm' | 'ml'>('llm');
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);
  
  // Common state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  const fileInput1Ref = useRef<HTMLInputElement>(null);
  const fileInput2Ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === 'historical') {
      loadAreas();
    }
  }, [mode]);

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

  const handleFileSelect = (fileNum: 1 | 2, file: File | null) => {
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (fileNum === 1) {
        setFile1(file);
        setPreview1(result);
      } else {
        setFile2(file);
        setPreview2(result);
      }
    };
    reader.readAsDataURL(file);
    
    // Clear previous result when new files are selected
    setComparisonResult(null);
    setError('');
  };

  const handleCompareImages = async () => {
    if (!file1 || !file2) {
      setError('Please select both images to compare');
      return;
    }
    
    setLoading(true);
    setError('');
    setComparisonResult(null);
    
    try {
      const response = await mangroveService.compareImages(
        file1,
        file2,
        label1,
        label2,
        analysisMode
      );
      
      setComparisonResult(response.comparison);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compare images');
    } finally {
      setLoading(false);
    }
  };

  const handleClearComparison = () => {
    setFile1(null);
    setFile2(null);
    setPreview1('');
    setPreview2('');
    setComparisonResult(null);
    setError('');
  };

  const calculateChange = (current: number, previous: number) => {
    const change = current - previous;
    const percent = previous > 0 ? (change / previous) * 100 : 0;
    return { change, percent };
  };

  const getHealthStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'healthy': return 'bg-green-600';
      case 'stressed': return 'bg-yellow-600';
      case 'declining': return 'bg-orange-600';
      case 'dead': return 'bg-red-600';
      default: return 'bg-gray-600';
    }
  };

  const getAlertColor = (level: string) => {
    switch (level) {
      case 'critical': return 'border-red-500 bg-red-900/30';
      case 'warning': return 'border-orange-500 bg-orange-900/30';
      case 'info': return 'border-blue-500 bg-blue-900/30';
      default: return 'border-gray-500 bg-gray-900/30';
    }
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
        <p className="text-gray-400">Compare mangrove health between two images or time periods</p>
        
        {/* Mode Selector */}
        <div className="flex gap-4 mt-4">
          <button
            onClick={() => setMode('upload')}
            className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${
              mode === 'upload' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Upload & Compare
          </button>
          <button
            onClick={() => setMode('historical')}
            className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${
              mode === 'historical' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            Historical Data
          </button>
        </div>
      </div>

      {/* Upload Mode */}
      {mode === 'upload' && (
        <>
          {/* Settings Panel */}
          <div className="glass-panel rounded-xl p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Analysis Mode</label>
                <select
                  value={analysisMode}
                  onChange={(e) => setAnalysisMode(e.target.value as 'llm' | 'ml')}
                  className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2"
                >
                  <option value="llm">🤖 AI (Gemini Vision)</option>
                  <option value="ml">🧠 ML Models</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Image 1 Label</label>
                <input
                  type="text"
                  value={label1}
                  onChange={(e) => setLabel1(e.target.value)}
                  className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="Before"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Image 2 Label</label>
                <input
                  type="text"
                  value={label2}
                  onChange={(e) => setLabel2(e.target.value)}
                  className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="After"
                />
              </div>
            </div>
          </div>

          {/* Image Upload Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Image 1 Upload */}
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-blue-400">📅</span>
                {label1} Image
              </h3>
              
              <input
                ref={fileInput1Ref}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileSelect(1, e.target.files?.[0] || null)}
                className="hidden"
              />
              
              {!preview1 ? (
                <div
                  onClick={() => fileInput1Ref.current?.click()}
                  className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-500 transition-colors h-64 flex flex-col items-center justify-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-500 mb-4">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <p className="text-gray-400">Click to upload {label1.toLowerCase()} image</p>
                  <p className="text-gray-500 text-sm mt-2">Supports JPG, PNG</p>
                </div>
              ) : (
                <div className="relative h-64">
                  <img
                    src={preview1}
                    alt={label1}
                    className="w-full h-full object-contain rounded-lg bg-gray-900"
                  />
                  <button
                    onClick={() => { setFile1(null); setPreview1(''); setComparisonResult(null); }}
                    className="absolute top-2 right-2 p-2 bg-red-600 rounded-full hover:bg-red-700 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"/>
                      <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Image 2 Upload */}
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-emerald-400">📅</span>
                {label2} Image
              </h3>
              
              <input
                ref={fileInput2Ref}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileSelect(2, e.target.files?.[0] || null)}
                className="hidden"
              />
              
              {!preview2 ? (
                <div
                  onClick={() => fileInput2Ref.current?.click()}
                  className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-500 transition-colors h-64 flex flex-col items-center justify-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-500 mb-4">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <p className="text-gray-400">Click to upload {label2.toLowerCase()} image</p>
                  <p className="text-gray-500 text-sm mt-2">Supports JPG, PNG</p>
                </div>
              ) : (
                <div className="relative h-64">
                  <img
                    src={preview2}
                    alt={label2}
                    className="w-full h-full object-contain rounded-lg bg-gray-900"
                  />
                  <button
                    onClick={() => { setFile2(null); setPreview2(''); setComparisonResult(null); }}
                    className="absolute top-2 right-2 p-2 bg-red-600 rounded-full hover:bg-red-700 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"/>
                      <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4">
            <button
              onClick={handleCompareImages}
              disabled={!file1 || !file2 || loading}
              className={`px-8 py-3 rounded-lg font-bold text-lg transition-all flex items-center gap-2 ${
                file1 && file2 && !loading
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              {loading ? (
                <>
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                    <line x1="12" y1="22.08" x2="12" y2="12"/>
                  </svg>
                  Compare Images
                </>
              )}
            </button>
            
            {(file1 || file2 || comparisonResult) && (
              <button
                onClick={handleClearComparison}
                className="px-8 py-3 rounded-lg font-bold text-lg bg-gray-700 hover:bg-gray-600 text-white transition-all flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="1 4 1 10 7 10"/>
                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                </svg>
                Clear
              </button>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <div className="glass-panel rounded-xl p-4 border border-red-500 bg-red-900/20">
              <p className="text-red-400 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                {error}
              </p>
            </div>
          )}

          {/* Comparison Results */}
          {comparisonResult && (
            <div className="space-y-6">
              {/* Alert Banner */}
              {comparisonResult.alert.level !== 'none' && (
                <div className={`glass-panel rounded-xl p-4 border-2 ${getAlertColor(comparisonResult.alert.level)}`}>
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-full ${
                      comparisonResult.alert.level === 'critical' ? 'bg-red-600' :
                      comparisonResult.alert.level === 'warning' ? 'bg-orange-600' : 'bg-blue-600'
                    }`}>
                      {comparisonResult.alert.level === 'critical' ? '⚠️' :
                       comparisonResult.alert.level === 'warning' ? '⚡' : 'ℹ️'}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-lg capitalize">{comparisonResult.alert.level} Alert</h4>
                      <ul className="text-gray-300 mt-1 space-y-1">
                        {comparisonResult.alert.messages.map((msg, idx) => (
                          <li key={idx}>• {msg}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Tree Count Change */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Tree Count Change</div>
                  <div className={`text-3xl font-bold ${comparisonResult.changes.tree_count_change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {comparisonResult.changes.tree_count_change >= 0 ? '+' : ''}{comparisonResult.changes.tree_count_change}
                  </div>
                  <div className={`text-sm ${comparisonResult.changes.tree_count_change_percent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {comparisonResult.changes.tree_count_change_percent >= 0 ? '+' : ''}{comparisonResult.changes.tree_count_change_percent.toFixed(1)}%
                  </div>
                </div>

                {/* Health Score Change */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Health Score Change</div>
                  <div className={`text-3xl font-bold ${comparisonResult.changes.health_score_change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {comparisonResult.changes.health_score_change >= 0 ? '+' : ''}{comparisonResult.changes.health_score_change.toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-400">
                    {comparisonResult.image1.health_score.toFixed(1)} → {comparisonResult.image2.health_score.toFixed(1)}
                  </div>
                </div>

                {/* Health Trend */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Health Trend</div>
                  <div className={`text-2xl font-bold capitalize ${
                    comparisonResult.changes.health_trend === 'improving' ? 'text-green-400' :
                    comparisonResult.changes.health_trend === 'declining' ? 'text-red-400' : 'text-yellow-400'
                  }`}>
                    {comparisonResult.changes.health_trend === 'improving' ? '📈' :
                     comparisonResult.changes.health_trend === 'declining' ? '📉' : '➡️'} {comparisonResult.changes.health_trend}
                  </div>
                </div>

                {/* Disease Status */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="text-sm text-gray-400 mb-1">Disease Changes</div>
                  {comparisonResult.changes.new_diseases.length > 0 ? (
                    <div className="text-red-400 font-bold">+{comparisonResult.changes.new_diseases.length} New</div>
                  ) : comparisonResult.changes.resolved_diseases.length > 0 ? (
                    <div className="text-green-400 font-bold">-{comparisonResult.changes.resolved_diseases.length} Resolved</div>
                  ) : (
                    <div className="text-gray-400">No Change</div>
                  )}
                  <div className="text-xs text-gray-500 mt-1">
                    {comparisonResult.image1.diseases_detected.length} → {comparisonResult.image2.diseases_detected.length} diseases
                  </div>
                </div>
              </div>

              {/* Side-by-Side Detailed Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Image 1 Results */}
                <div className="glass-panel rounded-xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span className="text-blue-400">📅</span>
                    {comparisonResult.image1.label}
                    <span className="text-sm font-normal text-gray-500">({comparisonResult.image1.filename})</span>
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <div className="text-xs text-gray-400">Health Score</div>
                      <div className="text-3xl font-bold text-white">{comparisonResult.image1.health_score.toFixed(1)}</div>
                      <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${getHealthStatusColor(comparisonResult.image1.health_status)} text-white font-bold`}>
                        {comparisonResult.image1.health_status.toUpperCase()}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Tree Count</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image1.tree_count}</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Canopy Density</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image1.canopy_density.toFixed(1)}%</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Defoliation</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image1.defoliation_percentage.toFixed(1)}%</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Diseases</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image1.diseases_detected.length}</div>
                      </div>
                    </div>

                    {comparisonResult.image1.diseases_detected.length > 0 && (
                      <div className="bg-red-900/20 border border-red-500 rounded-lg p-3">
                        <div className="text-xs text-red-400 font-bold mb-1">Diseases Detected:</div>
                        <ul className="list-disc list-inside text-sm text-red-200">
                          {comparisonResult.image1.diseases_detected.map((disease, idx) => (
                            <li key={idx}>{disease}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* Image 2 Results */}
                <div className="glass-panel rounded-xl p-6 ring-2 ring-emerald-500">
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span className="text-emerald-400">📅</span>
                    {comparisonResult.image2.label}
                    <span className="text-sm font-normal text-gray-500">({comparisonResult.image2.filename})</span>
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <div className="text-xs text-gray-400">Health Score</div>
                      <div className="text-3xl font-bold text-white">{comparisonResult.image2.health_score.toFixed(1)}</div>
                      <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${getHealthStatusColor(comparisonResult.image2.health_status)} text-white font-bold`}>
                        {comparisonResult.image2.health_status.toUpperCase()}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Tree Count</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image2.tree_count}</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Canopy Density</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image2.canopy_density.toFixed(1)}%</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Defoliation</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image2.defoliation_percentage.toFixed(1)}%</div>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <div className="text-xs text-gray-400">Diseases</div>
                        <div className="text-xl font-bold text-white">{comparisonResult.image2.diseases_detected.length}</div>
                      </div>
                    </div>

                    {comparisonResult.image2.diseases_detected.length > 0 && (
                      <div className="bg-red-900/20 border border-red-500 rounded-lg p-3">
                        <div className="text-xs text-red-400 font-bold mb-1">Diseases Detected:</div>
                        <ul className="list-disc list-inside text-sm text-red-200">
                          {comparisonResult.image2.diseases_detected.map((disease, idx) => (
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
                
                <p className="text-gray-300 mb-4">{comparisonResult.summary}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Metrics Comparison */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-gray-400 uppercase">Key Metrics</h4>
                    
                    {[
                      { label: 'Tree Count', prev: comparisonResult.image1.tree_count, curr: comparisonResult.image2.tree_count, unit: '' },
                      { label: 'Health Score', prev: comparisonResult.image1.health_score, curr: comparisonResult.image2.health_score, unit: '' },
                      { label: 'Canopy Density', prev: comparisonResult.image1.canopy_density, curr: comparisonResult.image2.canopy_density, unit: '%' },
                      { label: 'Defoliation', prev: comparisonResult.image1.defoliation_percentage, curr: comparisonResult.image2.defoliation_percentage, unit: '%' },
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
                    
                    {comparisonResult.changes.new_diseases.length > 0 && (
                      <div className="bg-red-900/20 border border-red-500 rounded-lg p-3 mb-3">
                        <div className="text-xs text-red-400 font-bold mb-1">
                          ⚠️ New Diseases ({comparisonResult.changes.new_diseases.length})
                        </div>
                        <ul className="list-disc list-inside text-sm text-red-200">
                          {comparisonResult.changes.new_diseases.map((disease, idx) => (
                            <li key={idx}>{disease}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {comparisonResult.changes.resolved_diseases.length > 0 && (
                      <div className="bg-green-900/20 border border-green-500 rounded-lg p-3 mb-3">
                        <div className="text-xs text-green-400 font-bold mb-1">
                          ✅ Resolved Diseases ({comparisonResult.changes.resolved_diseases.length})
                        </div>
                        <ul className="list-disc list-inside text-sm text-green-200">
                          {comparisonResult.changes.resolved_diseases.map((disease, idx) => (
                            <li key={idx}>{disease}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {comparisonResult.changes.persistent_diseases.length > 0 && (
                      <div className="bg-yellow-900/20 border border-yellow-500 rounded-lg p-3 mb-3">
                        <div className="text-xs text-yellow-400 font-bold mb-1">
                          🔄 Persistent Diseases ({comparisonResult.changes.persistent_diseases.length})
                        </div>
                        <ul className="list-disc list-inside text-sm text-yellow-200">
                          {comparisonResult.changes.persistent_diseases.map((disease, idx) => (
                            <li key={idx}>{disease}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {comparisonResult.changes.new_diseases.length === 0 && 
                     comparisonResult.changes.resolved_diseases.length === 0 &&
                     comparisonResult.changes.persistent_diseases.length === 0 && (
                      <div className="bg-gray-800/50 rounded-lg p-4 text-center text-gray-400">
                        No diseases detected in either image
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Historical Mode */}
      {mode === 'historical' && (
        <>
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

          {/* Historical Comparison View */}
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
                      <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${getHealthStatusColor(detection1.health_status)} text-white font-bold`}>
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
                      <div className={`text-sm px-2 py-1 rounded inline-block mt-1 ${getHealthStatusColor(detection2.health_status)} text-white font-bold`}>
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
              <p>Select a monitoring area to view historical comparisons</p>
              <p className="text-sm text-gray-600 mt-2">Or use "Upload & Compare" mode to compare two images directly</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MangroveComparison;
