/**
 * Object Detector Component - Enhanced Universal Detection
 * Detect ANY object in images/videos with ML, LLM, or Hybrid modes
 */
import React, { useRef, useState } from 'react';
import {
  ScanIcon,
  UploadIcon,
  ImageIcon,
  SpinnerIcon,
  SearchIcon,
  ChartIcon,
  FileTextIcon,
  PawPrintIcon,
  UserIcon,
  TreeIcon,
  BoxIcon,
  TypeIcon,
  DropletIcon,
  SunIcon,
  MountainIcon,
  MapPinIcon,
  LeafIcon,
  BotIcon,
  CpuIcon,
  ZapIcon,
  TargetIcon,
} from './icons/Icons';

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
    objects?: Array<{name: string; category: string; count: number}>;
    people?: Array<{count: number; activity: string}>;
    text_detected?: Array<{text: string; type: string}>;
  };
  environment: {
    scene_type?: string;
    location_type?: string;
    water_bodies?: Array<{type: string; size: string; condition: string}>;
    terrain_type?: string;
    vegetation_coverage?: string;
    weather_visible?: string;
    lighting?: string;
  };
  notable_features: string[];
  ecological_assessment: string;
  confidence: number;
  timestamp: string;
  bounding_boxes?: any[];
  detected_categories?: string[];
  objects_count?: number;
}

type AnalysisMode = 'llm' | 'ml' | 'hybrid';

const ObjectDetector: React.FC = () => {
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('llm');
  const [sensitivity, setSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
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
      // For ML mode, use lower confidence thresholds for better detection
      // High sensitivity = detect more (lower threshold), Low = detect fewer (higher threshold)
      let minConfidence: string;
      if (analysisMode === 'ml' || analysisMode === 'hybrid') {
        minConfidence = sensitivity === 'low' ? '0.4' : sensitivity === 'medium' ? '0.2' : '0.1';
      } else {
        minConfidence = sensitivity === 'low' ? '0.6' : sensitivity === 'medium' ? '0.4' : '0.2';
      }
      formData.append('min_confidence', minConfidence);
      formData.append('sensitivity', sensitivity);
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
          setDetection(parseDetection(firstDetection));
        }
      } else if (result.detection) {
        setDetection(parseDetection(result.detection));
      }

    } catch (err: any) {
      setError(err.message || 'Analysis failed');
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseDetection = (det: any): Detection => ({
    id: det.id || Date.now().toString(),
    scene_summary: det.description || det.scene_summary || 'No summary available',
    primary_objects: det.primary_objects || {
      animals: det.species && det.species !== 'None' ? [{
        species: det.species,
        count: det.count || 0,
        behavior: det.behavior || ''
      }] : [],
      trees: { total_count: 0, types: [], density: 'unknown' },
      objects: [],
      people: [],
      text_detected: []
    },
    environment: det.environment || {},
    notable_features: det.notable_features || [],
    ecological_assessment: det.ecological_assessment || '',
    confidence: det.confidence || 0,
    timestamp: det.timestamp || new Date().toISOString(),
    bounding_boxes: det.bounding_boxes || [],
    detected_categories: det.detected_categories || [],
    objects_count: det.objects_count || 0
  });

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setDetection(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getModeDescription = () => {
    switch (analysisMode) {
      case 'llm':
        return 'Google Gemini AI: Comprehensive scene understanding with detailed descriptions';
      case 'ml':
        return 'YOLO11 ML: Fast real-time object detection with accurate bounding boxes';
      case 'hybrid':
        return 'Hybrid: ML speed + LLM intelligence for best results';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white shadow-lg">
            <ScanIcon size={26} />
          </div>
          Universal Object Detection
        </h2>
        <p className="text-gray-400">Detect ANY object - animals, vehicles, people, buildings, text, and more</p>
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
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all cursor-pointer ${
                    mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  IMAGE
                </button>
                <button
                  onClick={() => setMode('VIDEO')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all cursor-pointer ${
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
              <div className="grid grid-cols-3 bg-gray-800 rounded-lg p-1 gap-1">
                <button
                  onClick={() => setAnalysisMode('llm')}
                  className={`px-3 py-2 rounded-md text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    analysisMode === 'llm' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Uses Google Gemini LLM for detailed scene analysis"
                >
                  <BotIcon size={16} /> LLM
                </button>
                <button
                  onClick={() => setAnalysisMode('ml')}
                  className={`px-3 py-2 rounded-md text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    analysisMode === 'ml' 
                      ? 'bg-purple-600 text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Uses YOLO11 ML models for fast object detection"
                >
                  <CpuIcon size={16} /> ML
                </button>
                <button
                  onClick={() => setAnalysisMode('hybrid')}
                  className={`px-3 py-2 rounded-md text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    analysisMode === 'hybrid' 
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Combines ML detection with LLM descriptions"
                >
                  <ZapIcon size={16} /> Hybrid
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">{getModeDescription()}</p>
            </div>

            {/* Sensitivity Selector */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Detection Sensitivity
              </label>
              <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
                {(['low', 'medium', 'high'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setSensitivity(level)}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all cursor-pointer capitalize ${
                      sensitivity === level 
                        ? 'bg-emerald-600 text-white' 
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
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
              className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <UploadIcon size={20} />
              Upload {mode === 'IMAGE' ? 'Image' : 'Video'}
            </button>

            {/* Clear Button */}
            {selectedFile && (
              <button
                onClick={clearSelection}
                className="w-full mt-2 bg-gray-700 hover:bg-gray-600 text-gray-300 font-medium py-2 px-4 rounded-lg transition-all text-sm cursor-pointer"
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
                  <div className="mx-auto mb-4 opacity-50 w-16 h-16 flex items-center justify-center">
                    <ImageIcon size={64} className="text-gray-600" />
                  </div>
                  <p className="text-sm">Upload {mode === 'IMAGE' ? 'an image' : 'a video'}</p>
                  <p className="text-xs text-gray-600 mt-1">Supported: {mode === 'IMAGE' ? 'JPG, PNG, WebP' : 'MP4, MOV, WebM'}</p>
                </div>
              )}
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={!selectedFile || isAnalyzing}
              className={`w-full mt-4 py-3 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all cursor-pointer ${
                isAnalyzing
                  ? 'bg-emerald-800 text-emerald-200 cursor-wait'
                  : !selectedFile
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <SpinnerIcon size={20} />
                  Analyzing...
                </>
              ) : (
                <>
                  <SearchIcon size={20} />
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
              <ChartIcon size={24} className="text-emerald-400" />
              Detection Results
            </h3>
            <p className="text-sm text-gray-400 mt-1">
              {detection ? `Analysis complete - ${detection.objects_count || 0} objects detected` : 'Upload and analyze media to see results'}
            </p>
          </div>

          {/* Results Content - Scrollable */}
          <div 
            className="glass-panel rounded-xl p-5 overflow-y-auto scrollbar-thin"
            style={{ maxHeight: 'calc(100vh - 400px)', minHeight: '400px' }}
          >
            {!detection ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
                <FileTextIcon size={64} className="mb-4 opacity-40" />
                <p className="text-sm">No results yet</p>
                <p className="text-xs text-gray-600 mt-1">Results will appear here after analysis</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Detection Categories */}
                {detection.detected_categories && detection.detected_categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {detection.detected_categories.map((cat, idx) => (
                      <span key={idx} className="px-3 py-1 bg-emerald-900/40 border border-emerald-500/40 rounded-full text-xs text-emerald-300 capitalize">
                        {cat}
                      </span>
                    ))}
                  </div>
                )}

                {/* Scene Summary */}
                <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-4">
                  <h4 className="text-lg font-bold text-emerald-400 mb-2">Scene Analysis</h4>
                  <p className="text-gray-200 text-sm leading-relaxed">{detection.scene_summary}</p>
                  <div className="mt-3 flex items-center gap-4 text-xs text-gray-400">
                    <span>Confidence: <span className="text-white font-bold">{(detection.confidence * 100).toFixed(0)}%</span></span>
                    <span>Objects: <span className="text-white font-bold">{detection.objects_count || 0}</span></span>
                  </div>
                </div>

                {/* Detected Objects */}
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-md font-bold text-white mb-3">Detected Objects</h4>
                  
                  <div className="space-y-3">
                    {/* Animals */}
                    {detection.primary_objects?.animals && detection.primary_objects.animals.length > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                          <PawPrintIcon size={16} /> Animals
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

                    {/* People */}
                    {detection.primary_objects?.people && detection.primary_objects.people.length > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                          <UserIcon size={16} /> People
                        </div>
                        {detection.primary_objects.people.map((person, idx) => (
                          <div key={idx} className="text-sm text-gray-300">
                            {person.count} person(s) {person.activity && `- ${person.activity}`}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Trees */}
                    {detection.primary_objects?.trees && detection.primary_objects.trees.total_count > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                          <TreeIcon size={16} /> Trees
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

                    {/* Other Objects */}
                    {detection.primary_objects?.objects && detection.primary_objects.objects.length > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-yellow-400 mb-2 flex items-center gap-2">
                          <BoxIcon size={16} /> Objects
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {detection.primary_objects.objects.map((obj, idx) => (
                            <div key={idx} className="text-xs text-gray-300 bg-gray-800/50 rounded px-2 py-1">
                              {obj.name} {obj.count > 1 && `(${obj.count})`}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Detected Text */}
                    {detection.primary_objects?.text_detected && detection.primary_objects.text_detected.length > 0 && (
                      <div className="bg-gray-900/50 rounded-lg p-3">
                        <div className="text-sm font-bold text-cyan-400 mb-2 flex items-center gap-2">
                          <TypeIcon size={16} /> Detected Text
                        </div>
                        {detection.primary_objects.text_detected.map((text, idx) => (
                          <div key={idx} className="text-sm text-gray-300 bg-gray-800/50 rounded px-2 py-1 mb-1">
                            "{text.text}" <span className="text-xs text-gray-500">({text.type})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Environment */}
                {(detection.environment?.scene_type || detection.environment?.terrain_type || detection.environment?.weather_visible) && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3">Environment</h4>
                    
                    <div className="grid grid-cols-2 gap-2">
                      {detection.environment?.scene_type && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400 flex items-center gap-1"><MapPinIcon size={12} /> Scene Type</div>
                          <div className="text-sm text-white font-medium capitalize">{detection.environment.scene_type}</div>
                        </div>
                      )}
                      {detection.environment?.location_type && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400">Location</div>
                          <div className="text-sm text-white font-medium capitalize">{detection.environment.location_type}</div>
                        </div>
                      )}
                      {detection.environment?.terrain_type && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400 flex items-center gap-1"><MountainIcon size={12} /> Terrain</div>
                          <div className="text-sm text-white font-medium">{detection.environment.terrain_type}</div>
                        </div>
                      )}
                      {detection.environment?.weather_visible && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400 flex items-center gap-1"><SunIcon size={12} /> Weather</div>
                          <div className="text-sm text-white font-medium">{detection.environment.weather_visible}</div>
                        </div>
                      )}
                      {detection.environment?.lighting && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400">Lighting</div>
                          <div className="text-sm text-white font-medium capitalize">{detection.environment.lighting}</div>
                        </div>
                      )}
                      {detection.environment?.vegetation_coverage && (
                        <div className="bg-gray-900/50 rounded-lg p-2">
                          <div className="text-xs text-gray-400 flex items-center gap-1"><LeafIcon size={12} /> Vegetation</div>
                          <div className="text-sm text-white font-medium">{detection.environment.vegetation_coverage}</div>
                        </div>
                      )}
                    </div>

                    {/* Water Bodies */}
                    {detection.environment?.water_bodies && detection.environment.water_bodies.length > 0 && (
                      <div className="mt-3 bg-blue-900/20 border border-blue-500/30 rounded-lg p-3">
                        <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                          <DropletIcon size={16} /> Water Bodies
                        </div>
                        {detection.environment.water_bodies.map((water, idx) => (
                          <div key={idx} className="text-xs text-gray-300 mb-1">
                            • {water.type} ({water.size})
                            {water.condition && ` - ${water.condition}`}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Notable Features */}
                {detection.notable_features && detection.notable_features.filter(Boolean).length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3">Notable Features</h4>
                    <div className="flex flex-wrap gap-2">
                      {detection.notable_features.filter(Boolean).map((feature, idx) => (
                        <span key={idx} className="px-2 py-1 bg-gray-700/50 rounded text-xs text-gray-300">
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ecological Assessment */}
                {detection.ecological_assessment && (
                  <div className="bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/30 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-2">Assessment</h4>
                    <p className="text-sm text-gray-200 leading-relaxed">{detection.ecological_assessment}</p>
                  </div>
                )}

                {/* Bounding Boxes Summary */}
                {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center flex items-center justify-center gap-2">
                    <TargetIcon size={16} className="text-emerald-400" />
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
