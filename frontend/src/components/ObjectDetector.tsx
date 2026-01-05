/**
 * Object Detector Component
 * Detect animals, trees, and other objects in images/videos
 * Fixed layout with consistent preview area
 */
import React, { useRef, useState } from 'react';

interface Detection {
  id: string;
  scene_summary: string;
  primary_objects: {
    animals?: Array<{species: string; count: number; behavior: string}>;
    trees?: {
      total_count: number;
      types: Array<{tree_type: string; count: number}>;
      density: string;
    };
  };
  environment: {
    water_bodies?: Array<{type: string; size: string; condition: string}>;
    terrain_type?: string;
    vegetation_coverage?: string;
    weather_visible?: string;
  };
  notable_features: string[];
  ecological_assessment: string;
  confidence: number;
  timestamp: string;
  bounding_boxes?: any[];
}

const ObjectDetector: React.FC = () => {
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [analysisMode, setAnalysisMode] = useState<'llm' | 'ml'>('llm');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detection, setDetection] = useState<Detection | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDetection(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('mission_id', 'mission-' + Date.now());
      formData.append('min_confidence', '0.3');
      formData.append('sensitivity', 'medium');
      formData.append('analysis_mode', analysisMode);

      const endpoint = mode === 'IMAGE' 
        ? 'http://localhost:5001/api/v1/analyze/image'
        : 'http://localhost:5001/api/v1/analyze/video';

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Analysis failed');
      }

      const result = await response.json();
      
      console.log('API Response:', result);
      
      if (mode === 'VIDEO' && result.detections) {
        const firstDetection = result.detections[0];
        if (firstDetection) {
          setDetection({
            id: firstDetection.id || Date.now().toString(),
            scene_summary: firstDetection.description || firstDetection.scene_summary || 'No summary available',
            primary_objects: firstDetection.primary_objects || {
              animals: firstDetection.species && firstDetection.species !== 'None' ? [{
                species: firstDetection.species,
                count: firstDetection.count || 0,
                behavior: firstDetection.behavior || ''
              }] : [],
              trees: { total_count: 0, types: [], density: 'unknown' }
            },
            environment: firstDetection.environment || {},
            notable_features: firstDetection.notable_features || [],
            ecological_assessment: firstDetection.ecological_assessment || '',
            confidence: firstDetection.confidence || 0,
            timestamp: firstDetection.timestamp || new Date().toISOString(),
            bounding_boxes: firstDetection.bounding_boxes || []
          });
        }
      } else if (result.detection) {
        const det = result.detection;
        setDetection({
          id: det.id || Date.now().toString(),
          scene_summary: det.description || det.scene_summary || 'No summary available',
          primary_objects: det.primary_objects || {
            animals: det.species && det.species !== 'None' ? [{
              species: det.species,
              count: det.count || 0,
              behavior: det.behavior || ''
            }] : [],
            trees: { total_count: 0, types: [], density: 'unknown' }
          },
          environment: det.environment || {},
          notable_features: det.notable_features || [],
          ecological_assessment: det.ecological_assessment || '',
          confidence: det.confidence || 0,
          timestamp: det.timestamp || new Date().toISOString(),
          bounding_boxes: det.bounding_boxes || []
        });
      }

    } catch (err: any) {
      setError(err.message || 'Analysis failed');
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setDetection(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <span className="text-4xl">🔍</span>
          Trees, Animals and Other Objects Detection
        </h2>
        <p className="text-gray-400">Detect animals, trees, and other objects in your images and videos</p>
      </div>

      {/* Main Content - Fixed Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Upload & Preview */}
        <div className="space-y-4">
          {/* Controls Panel */}
          <div className="glass-panel rounded-xl p-5">
            {/* Mode Toggle */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Upload Media</h3>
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
                  title="Uses Google Gemini LLM for detailed scene analysis"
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
                  title="Uses YOLO11 ML models for fast object detection"
                >
                  🧠 ML Models
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {analysisMode === 'llm' 
                  ? 'Google Gemini: Comprehensive scene understanding' 
                  : 'YOLO11: Fast real-time object detection'}
              </p>
            </div>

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
              Upload {mode === 'IMAGE' ? 'Image' : 'Video'}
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
              style={{ height: '400px' }}
            >
              {previewUrl && mode === 'IMAGE' && (
                <img 
                  src={previewUrl} 
                  alt="Preview" 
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
                  <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-4 opacity-50">
                    <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                  <p className="text-sm">Upload {mode === 'IMAGE' ? 'an image' : 'a video'}</p>
                  <p className="text-xs text-gray-600 mt-1">Supported: {mode === 'IMAGE' ? 'JPG, PNG, WebP' : 'MP4, MOV, WebM'}</p>
                </div>
              )}
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={!selectedFile || isAnalyzing}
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
                  Detect Objects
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
        </div>

        {/* Right Column - Results */}
        <div className="space-y-4">
          {/* Results Header */}
          <div className="glass-panel rounded-xl p-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="text-2xl">📊</span>
              Detection Results
            </h3>
            <p className="text-sm text-gray-400 mt-1">
              {detection ? 'Analysis complete' : 'Upload and analyze media to see results'}
            </p>
          </div>

          {/* Results Content - Scrollable */}
          <div 
            className="glass-panel rounded-xl p-5 overflow-y-auto scrollbar-thin"
            style={{ maxHeight: 'calc(100vh - 400px)', minHeight: '400px' }}
          >
            {!detection ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mb-4 opacity-40">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                <p className="text-sm">No results yet</p>
                <p className="text-xs text-gray-600 mt-1">Results will appear here after analysis</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Scene Summary */}
                <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-4">
                  <h4 className="text-lg font-bold text-emerald-400 mb-2">Scene Analysis</h4>
                  <p className="text-gray-200 text-sm leading-relaxed">{detection.scene_summary}</p>
                  <div className="mt-2 text-xs text-gray-400">
                    Confidence: <span className="text-white font-bold">{(detection.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>

                {/* Primary Objects */}
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-md font-bold text-white mb-3">Detected Objects</h4>
                  
                  <div className="space-y-3">
                    {/* Animals */}
                    {detection.primary_objects?.animals && detection.primary_objects.animals.length > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                          <span>🦁</span> Animals
                        </div>
                        {detection.primary_objects.animals.map((animal, idx) => (
                          <div key={idx} className="mb-2 last:mb-0 pl-4 border-l-2 border-emerald-500/30">
                            <div className="text-white font-medium text-sm">{animal.species}</div>
                            <div className="text-xs text-gray-400">
                              Count: {animal.count} {animal.behavior && `• ${animal.behavior}`}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Trees */}
                    {detection.primary_objects?.trees && detection.primary_objects.trees.total_count > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                          <span>🌳</span> Trees
                        </div>
                        <div className="text-xl font-bold text-white mb-1">
                          {detection.primary_objects.trees.total_count} Total
                        </div>
                        <div className="text-xs text-gray-400 mb-2">
                          Density: <span className="text-white">{detection.primary_objects.trees.density}</span>
                        </div>
                        {detection.primary_objects.trees.types?.map((tree, idx) => (
                          <div key={idx} className="text-xs text-gray-300 pl-2">
                            • {tree.tree_type}: {tree.count}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Environment */}
                {(detection.environment?.water_bodies?.length || detection.environment?.terrain_type || detection.environment?.vegetation_coverage) && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3">Environment</h4>
                    
                    <div className="grid grid-cols-2 gap-2">
                      {/* Water Bodies */}
                      {detection.environment?.water_bodies && detection.environment.water_bodies.length > 0 && (
                        <div className="col-span-2 bg-blue-900/20 border border-blue-500/30 rounded-lg p-3">
                          <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                            <span>💧</span> Water Bodies
                          </div>
                          {detection.environment.water_bodies.map((water, idx) => (
                            <div key={idx} className="text-xs text-gray-300 mb-1">
                              • {water.type} ({water.size})
                              {water.condition && ` - ${water.condition}`}
                            </div>
                          ))}
                        </div>
                      )}

                      {detection.environment?.terrain_type && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400">Terrain</div>
                          <div className="text-sm text-white font-medium">{detection.environment.terrain_type}</div>
                        </div>
                      )}
                      {detection.environment?.vegetation_coverage && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400">Vegetation</div>
                          <div className="text-sm text-white font-medium">{detection.environment.vegetation_coverage}</div>
                        </div>
                      )}
                      {detection.environment?.weather_visible && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400">Weather</div>
                          <div className="text-sm text-white font-medium">{detection.environment.weather_visible}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Notable Features */}
                {detection.notable_features && detection.notable_features.filter(Boolean).length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3">Notable Features</h4>
                    <div className="space-y-1">
                      {detection.notable_features.filter(Boolean).map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                          <span className="text-emerald-400">•</span>
                          {feature}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ecological Assessment */}
                {detection.ecological_assessment && (
                  <div className="bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/30 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-2">Ecological Assessment</h4>
                    <p className="text-sm text-gray-200 leading-relaxed">{detection.ecological_assessment}</p>
                  </div>
                )}
                
                {/* Minimal Data Warning */}
                {(!detection.primary_objects?.animals || detection.primary_objects.animals.length === 0) && 
                 (!detection.primary_objects?.trees || detection.primary_objects.trees.total_count === 0) && 
                 (!detection.environment?.water_bodies || detection.environment.water_bodies.length === 0) && (
                  <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
                    <h4 className="text-sm font-bold text-yellow-400 mb-1">Limited Detection</h4>
                    <p className="text-xs text-gray-300">
                      The AI detected the scene but couldn't identify specific objects with high confidence.
                    </p>
                  </div>
                )}

                {/* Bounding Boxes Summary */}
                {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                    <span className="text-sm text-gray-400">
                      <span className="font-medium text-white">{detection.bounding_boxes.length}</span> objects located with bounding boxes
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetector;
