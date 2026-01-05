/**
 * Mangrove Analyzer Component
 * Upload and analyze mangrove images/videos for health assessment
 * Fixed layout consistent with ObjectDetector
 */
import React, { useRef, useState } from 'react';
import { mangroveService } from '../../services/mangroveService';
import type { MangroveDetection, Area } from '../../types/mangrove';

interface MangroveAnalyzerProps {
  missionId: string;
  areas?: Area[];
  onDetection?: (detection: MangroveDetection) => void;
}

const MangroveAnalyzer: React.FC<MangroveAnalyzerProps> = ({ 
  missionId, 
  areas = [],
  onDetection 
}) => {
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [analysisMode, setAnalysisMode] = useState<'llm' | 'ml'>('llm');
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [latestDetection, setLatestDetection] = useState<MangroveDetection | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Settings
  const [minConfidence, setMinConfidence] = useState(0.4);
  const [sensitivity, setSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
  const [showSettings, setShowSettings] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setLatestDetection(null);
    setError(null);
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setLatestDetection(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      if (mode === 'IMAGE') {
        const response = await mangroveService.analyzeImage(
          selectedFile,
          missionId,
          selectedArea || undefined,
          minConfidence,
          sensitivity,
          analysisMode
        );
        
        setLatestDetection(response.detection);
        
        if (onDetection) {
          onDetection(response.detection);
        }
        
      } else {
        const response = await mangroveService.analyzeVideo(
          selectedFile,
          missionId,
          selectedArea || undefined,
          2.0,
          minConfidence
        );
        
        if (response.detections && response.detections.length > 0) {
          setLatestDetection(response.detections[0]);
          
          if (onDetection) {
            response.detections.forEach(det => onDetection(det));
          }
        }
      }
      
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Analysis failed');
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Panel */}
      <div className="glass-panel rounded-xl p-5">
        {/* Header with Mode Toggle */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="text-2xl">🌳</span>
            Mangrove Analyzer
          </h3>
          <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
            <button
              onClick={() => setMode('IMAGE')}
              className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${
                mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              IMAGE
            </button>
            <button
              onClick={() => setMode('VIDEO')}
              className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${
                mode === 'VIDEO' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              VIDEO
            </button>
          </div>
        </div>

        {/* Analysis Mode Toggle */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-300 mb-2">
            Analysis Engine
          </label>
          <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
            <button
              onClick={() => setAnalysisMode('llm')}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-bold transition-all ${
                analysisMode === 'llm' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Uses Google Gemini LLM for detailed health analysis"
            >
              🤖 LLM Service
            </button>
            <button
              onClick={() => setAnalysisMode('ml')}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-bold transition-all ${
                analysisMode === 'ml' 
                  ? 'bg-purple-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Uses ML classification models for fast health assessment"
            >
              🧠 ML Models
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {analysisMode === 'llm' 
              ? 'Google Gemini: Comprehensive health analysis' 
              : 'ResNet50: Fast health classification'}
          </p>
        </div>

        {/* Area Selection */}
        {areas.length > 0 && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Monitoring Area (optional)
            </label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value="">Select area for comparison...</option>
              {areas.map(area => (
                <option key={area.id} value={area.id}>
                  {area.name} - {area.survey_count} surveys
                </option>
              ))}
            </select>
          </div>
        )}

        {/* File Upload Button */}
        <input
          ref={fileInputRef}
          type="file"
          accept={mode === 'IMAGE' ? 'image/*' : 'video/*'}
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-3"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          Upload {mode === 'IMAGE' ? 'Mangrove Image' : 'Drone Video'}
        </button>

        {/* Clear Button */}
        {selectedFile && (
          <button
            onClick={clearSelection}
            className="w-full mt-2 bg-gray-700 hover:bg-gray-600 text-gray-300 font-medium py-2 px-4 rounded-lg transition-all text-sm"
          >
            Clear Selection
          </button>
        )}
      </div>

      {/* Fixed Preview Panel */}
      <div className="glass-panel rounded-xl p-4">
        <div className="text-sm font-medium text-gray-400 mb-3 flex items-center justify-between">
          <span>Preview</span>
          {selectedFile && (
            <span className="text-xs text-emerald-400">{selectedFile.name}</span>
          )}
        </div>
        
        {/* Fixed Height Preview Container */}
        <div 
          className="relative bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center"
          style={{ height: '300px' }}
        >
          {previewUrl && mode === 'IMAGE' && (
            <img 
              src={previewUrl} 
              alt="Mangrove preview" 
              className="max-w-full max-h-full object-contain"
            />
          )}
          {previewUrl && mode === 'VIDEO' && (
            <video 
              ref={videoRef} 
              src={previewUrl} 
              controls 
              className="max-w-full max-h-full object-contain"
            />
          )}
          {!previewUrl && (
            <div className="text-center text-gray-500 p-8">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-4 opacity-50">
                <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <p className="text-sm">Upload {mode === 'IMAGE' ? 'an image' : 'a video'}</p>
              <p className="text-xs text-gray-600 mt-1">Aerial mangrove footage works best</p>
            </div>
          )}
        </div>

        {/* Settings Toggle */}
        <div className="mt-3 relative">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="text-sm text-gray-400 hover:text-white flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M12 1v6m0 6v6"></path>
            </svg>
            {showSettings ? 'Hide' : 'Show'} Settings
          </button>
          
          {showSettings && (
            <div className="mt-2 p-3 bg-gray-800 rounded-lg border border-gray-700">
              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Confidence: {Math.round(minConfidence * 100)}%
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.95"
                  step="0.05"
                  value={minConfidence}
                  onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Sensitivity</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map(level => (
                    <button
                      key={level}
                      onClick={() => setSensitivity(level)}
                      className={`py-1.5 px-2 rounded text-xs font-bold transition-all ${
                        sensitivity === level 
                          ? 'bg-emerald-600 text-white' 
                          : 'bg-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      {level.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || !selectedFile}
          className={`w-full mt-4 py-3 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all ${
            isAnalyzing
              ? 'bg-emerald-800 text-emerald-200 cursor-wait'
              : !selectedFile
              ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
          }`}
        >
          {isAnalyzing ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              Analyze Health
            </>
          )}
        </button>

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-3 bg-red-900/30 border border-red-500 rounded-lg text-red-200 text-sm">
            <p className="font-medium">Error:</p>
            <p>{error}</p>
          </div>
        )}
      </div>

      {/* Results Panel - Scrollable */}
      <div 
        className="glass-panel rounded-xl p-5 overflow-y-auto scrollbar-thin"
        style={{ maxHeight: '500px' }}
      >
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <span className="text-2xl">📊</span>
          Health Results
        </h3>

        {!latestDetection ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mb-4 opacity-40">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
            <p className="text-sm">No results yet</p>
            <p className="text-xs text-gray-600 mt-1">Analyze an image to see health metrics</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Health Score - Large Display */}
            <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-400 mb-1">Health Score</div>
                  <div className="text-4xl font-bold" style={{
                    color: latestDetection.health_score >= 80 ? '#10b981' :
                           latestDetection.health_score >= 60 ? '#fbbf24' :
                           latestDetection.health_score >= 30 ? '#f97316' : '#ef4444'
                  }}>
                    {latestDetection.health_score.toFixed(1)}
                  </div>
                </div>
                <div className={`px-3 py-1.5 rounded-full text-sm font-bold ${
                  latestDetection.health_status === 'healthy' ? 'bg-green-600 text-white' :
                  latestDetection.health_status === 'stressed' ? 'bg-yellow-600 text-white' :
                  latestDetection.health_status === 'declining' ? 'bg-orange-600 text-white' :
                  'bg-red-600 text-white'
                }`}>
                  {latestDetection.health_status.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Tree Count</div>
                <div className="text-xl font-bold text-white">{latestDetection.tree_count}</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Canopy Density</div>
                <div className="text-xl font-bold text-white">{latestDetection.canopy_density.toFixed(1)}%</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Defoliation</div>
                <div className="text-xl font-bold text-white">{latestDetection.defoliation_percentage.toFixed(1)}%</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Confidence</div>
                <div className="text-xl font-bold text-emerald-400">{(latestDetection.confidence * 100).toFixed(0)}%</div>
              </div>
            </div>

            {/* Leaf Color Distribution */}
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs text-gray-400 mb-2">Leaf Color Distribution</div>
              <div className="flex gap-1 h-5 rounded overflow-hidden">
                <div
                  className="bg-green-500"
                  style={{ width: `${latestDetection.leaf_color_distribution.green}%` }}
                  title={`Green: ${latestDetection.leaf_color_distribution.green.toFixed(1)}%`}
                />
                <div
                  className="bg-yellow-500"
                  style={{ width: `${latestDetection.leaf_color_distribution.yellow}%` }}
                  title={`Yellow: ${latestDetection.leaf_color_distribution.yellow.toFixed(1)}%`}
                />
                <div
                  className="bg-orange-700"
                  style={{ width: `${latestDetection.leaf_color_distribution.brown}%` }}
                  title={`Brown: ${latestDetection.leaf_color_distribution.brown.toFixed(1)}%`}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>🟢 {latestDetection.leaf_color_distribution.green.toFixed(0)}%</span>
                <span>🟡 {latestDetection.leaf_color_distribution.yellow.toFixed(0)}%</span>
                <span>🟤 {latestDetection.leaf_color_distribution.brown.toFixed(0)}%</span>
              </div>
            </div>

            {/* Diseases */}
            {latestDetection.diseases_detected && latestDetection.diseases_detected.length > 0 && (
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-red-400 text-sm font-bold">⚠️ Diseases Detected</span>
                  <span className={`ml-auto px-2 py-0.5 rounded text-xs font-bold ${
                    latestDetection.disease_severity === 'severe' ? 'bg-red-600' :
                    latestDetection.disease_severity === 'moderate' ? 'bg-orange-600' :
                    'bg-yellow-600'
                  } text-white`}>
                    {latestDetection.disease_severity.toUpperCase()}
                  </span>
                </div>
                <ul className="list-disc list-inside text-sm text-red-200 space-y-1">
                  {latestDetection.diseases_detected.map((disease, idx) => (
                    <li key={idx}>{disease}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Description */}
            {latestDetection.description && (
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400 mb-1">AI Assessment</div>
                <p className="text-sm text-gray-200">{latestDetection.description}</p>
              </div>
            )}

            {/* Environmental */}
            {(latestDetection.water_level || (latestDetection.human_impact_detected && latestDetection.human_impact_detected.length > 0)) && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                {latestDetection.water_level && (
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-gray-400">Water Level:</span>{' '}
                    <span className="text-white">{latestDetection.water_level}</span>
                  </div>
                )}
                {latestDetection.human_impact_detected && latestDetection.human_impact_detected.length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-gray-400">Human Impact:</span>{' '}
                    <span className="text-white">{latestDetection.human_impact_detected.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MangroveAnalyzer;
