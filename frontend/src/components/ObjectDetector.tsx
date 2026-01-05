/**
 * Object Detector Component
 * Detect animals, trees, and other objects in images/videos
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
  const [analysisMode, setAnalysisMode] = useState<'llm' | 'ml'>('llm'); // LLM or ML Models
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
      formData.append('analysis_mode', analysisMode); // Add analysis mode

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
      
      console.log('API Response:', result); // Debug log
      
      if (mode === 'VIDEO' && result.detections) {
        // For video, show first detection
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
        // For image, transform the response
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <span className="text-4xl">🔍</span>
          Object Detection
        </h2>
        <p className="text-gray-400">Detect animals, trees, and other objects in your images and videos</p>
      </div>

      {/* Main Panel */}
      <div className="glass-panel rounded-xl p-6">
        {/* Mode Toggle */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Upload Media</h3>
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
        <div className="mb-6">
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
              title="Uses Google Gemini LLM for detailed scene analysis"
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
              title="Uses YOLO11 ML models for fast object detection"
            >
              🧠 ML Models
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {analysisMode === 'llm' 
              ? 'Using Google Gemini for comprehensive scene analysis' 
              : 'Using YOLO11 for real-time object detection'}
          </p>
        </div>

        {/* File Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept={mode === 'IMAGE' ? 'image/*' : 'video/*'}
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-4 px-6 rounded-lg transition-all flex items-center justify-center gap-3 mb-4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          Upload {mode === 'IMAGE' ? 'Image' : 'Video'}
        </button>

        {/* Preview */}
        <div className="bg-black rounded-lg overflow-hidden mb-4" style={{ minHeight: '400px' }}>
          {previewUrl && mode === 'IMAGE' && (
            <img src={previewUrl} alt="Preview" className="w-full h-auto" />
          )}
          {previewUrl && mode === 'VIDEO' && (
            <video ref={videoRef} src={previewUrl} controls className="w-full h-auto" />
          )}
          {!previewUrl && (
            <div className="flex items-center justify-center h-96 text-gray-500">
              <div className="text-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-4 opacity-50">
                  <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <p>Upload {mode === 'IMAGE' ? 'an image' : 'a video'} to detect objects</p>
              </div>
            </div>
          )}
        </div>

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={!selectedFile || isAnalyzing}
          className={`w-full py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all ${
            isAnalyzing
              ? 'bg-emerald-800 text-emerald-200 cursor-wait'
              : !selectedFile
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
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              Detect Objects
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

        {/* Results */}
        {detection && (
          <div className="mt-6 space-y-6">
            {/* Scene Summary */}
            <div className="glass-panel rounded-xl p-6 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500">
              <h3 className="text-2xl font-bold text-emerald-400 mb-4">Scene Analysis</h3>
              <p className="text-lg text-gray-200 leading-relaxed">{detection.scene_summary}</p>
              <div className="mt-3 text-sm text-gray-400">
                Confidence: <span className="text-white font-bold">{(detection.confidence * 100).toFixed(0)}%</span>
              </div>
            </div>

            {/* Primary Objects */}
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">Detected Objects</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Animals */}
                {detection.primary_objects?.animals && detection.primary_objects.animals.length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2">
                      <span>🦁</span> Animals
                    </div>
                    {detection.primary_objects.animals.map((animal, idx) => (
                      <div key={idx} className="mb-2 last:mb-0">
                        <div className="text-white font-medium">{animal.species}</div>
                        <div className="text-sm text-gray-400">
                          Count: {animal.count} • {animal.behavior}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Trees */}
                {detection.primary_objects?.trees && detection.primary_objects.trees.total_count > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2">
                      <span>🌳</span> Trees
                    </div>
                    <div className="text-2xl font-bold text-white mb-2">
                      {detection.primary_objects.trees.total_count} Total
                    </div>
                    <div className="text-sm text-gray-400 mb-2">
                      Density: <span className="text-white">{detection.primary_objects.trees.density}</span>
                    </div>
                    {detection.primary_objects?.trees?.types && detection.primary_objects.trees.types.map((tree, idx) => (
                      <div key={idx} className="text-sm text-gray-300">
                        • {tree.tree_type}: {tree.count}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Environment */}
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">Environmental Features</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Water Bodies */}
                {detection.environment?.water_bodies && detection.environment.water_bodies.length > 0 && (
                  <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4">
                    <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                      <span>💧</span> Water Bodies
                    </div>
                    {detection.environment.water_bodies.map((water, idx) => (
                      <div key={idx} className="text-sm text-gray-300 mb-1">
                        • {water.type} ({water.size})
                        {water.condition && ` - ${water.condition}`}
                      </div>
                    ))}
                  </div>
                )}

                {/* Terrain & Vegetation */}
                <div className="space-y-3">
                  {detection.environment?.terrain_type && (
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <div className="text-xs text-gray-400">Terrain</div>
                      <div className="text-white font-medium">{detection.environment.terrain_type}</div>
                    </div>
                  )}
                  {detection.environment?.vegetation_coverage && (
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <div className="text-xs text-gray-400">Vegetation</div>
                      <div className="text-white font-medium">{detection.environment.vegetation_coverage}</div>
                    </div>
                  )}
                  {detection.environment?.weather_visible && (
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <div className="text-xs text-gray-400">Weather</div>
                      <div className="text-white font-medium">{detection.environment.weather_visible}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notable Features */}
            {detection.notable_features && detection.notable_features.length > 0 && (
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">Notable Features</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {detection.notable_features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-gray-300">
                      <span className="text-emerald-400">•</span>
                      {feature}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ecological Assessment */}
            {detection.ecological_assessment && (
              <div className="glass-panel rounded-xl p-6 bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/50">
                <h3 className="text-xl font-bold text-white mb-3">Ecological Assessment</h3>
                <p className="text-gray-200 leading-relaxed">{detection.ecological_assessment}</p>
              </div>
            )}
            
            {/* Show if minimal data detected */}
            {(!detection.primary_objects?.animals || detection.primary_objects.animals.length === 0) && 
             (!detection.primary_objects?.trees || detection.primary_objects.trees.total_count === 0) && 
             (!detection.environment?.water_bodies || detection.environment.water_bodies.length === 0) && (
              <div className="glass-panel rounded-xl p-6 bg-yellow-900/20 border border-yellow-500/50">
                <h3 className="text-lg font-bold text-yellow-400 mb-2">Limited Detection</h3>
                <p className="text-gray-300">
                  The AI detected the scene but couldn't identify specific objects with high confidence. 
                  The scene summary above provides the general assessment.
                </p>
              </div>
            )}

            {/* Bounding Boxes Summary */}
            {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
              <div className="glass-panel rounded-xl p-4">
                <div className="text-sm text-gray-400">
                  <span className="font-medium text-white">{detection.bounding_boxes.length}</span> objects located with bounding boxes
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ObjectDetector;

