/**
 * Mangrove Analyzer Component
 * Upload and analyze mangrove images/videos for health assessment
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
  const [analysisMode, setAnalysisMode] = useState<'llm' | 'ml'>('llm'); // LLM or ML Models
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [currentVideo, setCurrentVideo] = useState<string | null>(null);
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

    const url = URL.createObjectURL(file);
    
    if (mode === 'IMAGE') {
      setCurrentImage(url);
      setCurrentVideo(null);
    } else {
      setCurrentVideo(url);
      setCurrentImage(null);
    }
    
    setLatestDetection(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      if (mode === 'IMAGE') {
        // Analyze image
        const response = await mangroveService.analyzeImage(
          file,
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
        // Analyze video
        const response = await mangroveService.analyzeVideo(
          file,
          missionId,
          selectedArea || undefined,
          2.0,  // frame interval
          minConfidence
        );
        
        // Take first detection as latest
        if (response.detections && response.detections.length > 0) {
          setLatestDetection(response.detections[0]);
          
          // Notify parent of all detections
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
    <div className="glass-panel rounded-xl p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">🌳</span>
          Mangrove Health Analyzer
        </h2>
        
        {/* Mode Toggle */}
        <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
          <button
            onClick={() => setMode('IMAGE')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${
              mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            IMAGE
          </button>
          <button
            onClick={() => setMode('VIDEO')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${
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
          Analysis Mode
        </label>
        <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
          <button
            onClick={() => setAnalysisMode('llm')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-bold transition-all ${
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
            className={`flex-1 px-4 py-2 rounded-md text-sm font-bold transition-all ${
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
            ? 'Using Google Gemini for comprehensive health analysis' 
            : 'Using ML models for real-time health classification'}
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
            className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Select area for automatic comparison...</option>
            {areas.map(area => (
              <option key={area.id} value={area.id}>
                {area.name} - {area.survey_count} surveys
              </option>
            ))}
          </select>
        </div>
      )}

      {/* File Upload */}
      <div className="mb-4">
        <input
          ref={fileInputRef}
          type="file"
          accept={mode === 'IMAGE' ? 'image/*' : 'video/*'}
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          Upload {mode === 'IMAGE' ? 'Mangrove Image' : 'Drone Video'}
        </button>
      </div>

      {/* Preview */}
      <div className="mb-4 bg-black rounded-lg overflow-hidden" style={{ minHeight: '300px' }}>
        {currentImage && mode === 'IMAGE' && (
          <img src={currentImage} alt="Mangrove preview" className="w-full h-auto" />
        )}
        {currentVideo && mode === 'VIDEO' && (
          <video ref={videoRef} src={currentVideo} controls className="w-full h-auto" />
        )}
        {!currentImage && !currentVideo && (
          <div className="flex items-center justify-center h-64 text-gray-500">
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 opacity-50">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <p>Upload {mode === 'IMAGE' ? 'an image' : 'a video'} to begin analysis</p>
            </div>
          </div>
        )}
      </div>

      {/* Settings Toggle */}
      <div className="mb-4 relative">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="text-sm text-gray-400 hover:text-white flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M12 1v6m0 6v6"></path>
            <path d="m4.93 4.93 4.24 4.24m5.66 5.66 4.24 4.24"></path>
            <path d="m19.07 4.93-4.24 4.24m-5.66 5.66-4.24 4.24"></path>
          </svg>
          {showSettings ? 'Hide' : 'Show'} Analysis Settings
        </button>
        
        {showSettings && (
          <div className="mt-2 p-4 bg-gray-800 rounded-lg border border-gray-700">
            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Minimum Confidence: {Math.round(minConfidence * 100)}%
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
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Sensitivity Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map(level => (
                  <button
                    key={level}
                    onClick={() => setSensitivity(level)}
                    className={`py-2 px-3 rounded text-xs font-bold transition-all ${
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
        disabled={isAnalyzing || (!currentImage && !currentVideo)}
        className={`w-full py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all ${
          isAnalyzing
            ? 'bg-emerald-800 text-emerald-200 cursor-wait'
            : (!currentImage && !currentVideo)
            ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg'
        }`}
      >
        {isAnalyzing ? (
          <>
            <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Analyzing...
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            Analyze Mangrove Health
          </>
        )}
      </button>

      {/* Error Display */}
      {error && (
        <div className="mt-4 p-4 bg-red-900/30 border border-red-500 rounded-lg text-red-200">
          <p className="font-medium">Error:</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Results Display */}
      {latestDetection && (
        <div className="mt-6 space-y-4">
          <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500 rounded-lg p-6">
            <h3 className="text-xl font-bold text-emerald-400 mb-4">Analysis Results</h3>
            
            {/* Health Score - Large Display */}
            <div className="mb-6 text-center">
              <div className="inline-flex flex-col items-center">
                <div className="text-6xl font-bold" style={{
                  color: latestDetection.health_score >= 80 ? '#10b981' :
                         latestDetection.health_score >= 60 ? '#fbbf24' :
                         latestDetection.health_score >= 30 ? '#f97316' : '#ef4444'
                }}>
                  {latestDetection.health_score.toFixed(1)}
                </div>
                <div className="text-sm text-gray-400 uppercase tracking-wide">Health Score</div>
                <div className={`mt-2 px-3 py-1 rounded-full text-xs font-bold ${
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Tree Count</div>
                <div className="text-2xl font-bold text-white">{latestDetection.tree_count}</div>
              </div>
              
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Canopy Density</div>
                <div className="text-2xl font-bold text-white">{latestDetection.canopy_density.toFixed(1)}%</div>
              </div>
              
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Defoliation</div>
                <div className="text-2xl font-bold text-white">{latestDetection.defoliation_percentage.toFixed(1)}%</div>
              </div>
              
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-xs text-gray-400">Confidence</div>
                <div className="text-2xl font-bold text-white">{(latestDetection.confidence * 100).toFixed(0)}%</div>
              </div>
            </div>

            {/* Leaf Color Distribution */}
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-2">Leaf Color Distribution</div>
              <div className="flex gap-2 h-6 rounded-lg overflow-hidden">
                <div
                  className="bg-green-500 flex items-center justify-center text-xs font-bold text-white"
                  style={{ width: `${latestDetection.leaf_color_distribution.green}%` }}
                  title={`Green: ${latestDetection.leaf_color_distribution.green.toFixed(1)}%`}
                >
                  {latestDetection.leaf_color_distribution.green > 15 && `${latestDetection.leaf_color_distribution.green.toFixed(0)}%`}
                </div>
                <div
                  className="bg-yellow-500 flex items-center justify-center text-xs font-bold text-gray-900"
                  style={{ width: `${latestDetection.leaf_color_distribution.yellow}%` }}
                  title={`Yellow: ${latestDetection.leaf_color_distribution.yellow.toFixed(1)}%`}
                >
                  {latestDetection.leaf_color_distribution.yellow > 15 && `${latestDetection.leaf_color_distribution.yellow.toFixed(0)}%`}
                </div>
                <div
                  className="bg-orange-700 flex items-center justify-center text-xs font-bold text-white"
                  style={{ width: `${latestDetection.leaf_color_distribution.brown}%` }}
                  title={`Brown: ${latestDetection.leaf_color_distribution.brown.toFixed(1)}%`}
                >
                  {latestDetection.leaf_color_distribution.brown > 15 && `${latestDetection.leaf_color_distribution.brown.toFixed(0)}%`}
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Green: {latestDetection.leaf_color_distribution.green.toFixed(1)}%</span>
                <span>Yellow: {latestDetection.leaf_color_distribution.yellow.toFixed(1)}%</span>
                <span>Brown: {latestDetection.leaf_color_distribution.brown.toFixed(1)}%</span>
              </div>
            </div>

            {/* Diseases */}
            {latestDetection.diseases_detected && latestDetection.diseases_detected.length > 0 && (
              <div className="mb-4 p-4 bg-red-900/20 border border-red-500 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  <span className="font-bold text-red-400">Diseases Detected</span>
                  <span className={`ml-auto px-2 py-1 rounded text-xs font-bold ${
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
              <div className="p-3 bg-gray-800/50 rounded-lg">
                <div className="text-xs text-gray-400 mb-1">AI Assessment</div>
                <p className="text-sm text-gray-200">{latestDetection.description}</p>
              </div>
            )}

            {/* Environmental Observations */}
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              {latestDetection.water_level && (
                <div className="text-gray-400">
                  <span className="font-medium">Water Level:</span> {latestDetection.water_level}
                </div>
              )}
              {latestDetection.human_impact_detected && latestDetection.human_impact_detected.length > 0 && (
                <div className="text-gray-400">
                  <span className="font-medium">Human Impact:</span> {latestDetection.human_impact_detected.join(', ')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MangroveAnalyzer;

