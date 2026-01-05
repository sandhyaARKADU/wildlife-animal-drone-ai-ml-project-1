/**
 * Object Detector Component
 * Detect animals, trees, and other objects in images/videos
 */
import React, { useRef, useState } from 'react';

interface Detection {
  id: string;
  species: string;
  count: number;
  confidence: number;
  behavior?: string;
  description: string;
  timestamp: string;
  bounding_boxes?: any[];
}

const ObjectDetector: React.FC = () => {
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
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
      
      if (mode === 'VIDEO' && result.detections) {
        // For video, show first detection
        setDetection(result.detections[0] || null);
      } else {
        setDetection(result.detection || null);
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
          <div className="mt-6 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500 rounded-lg p-6">
            <h3 className="text-2xl font-bold text-emerald-400 mb-4">Detection Results</h3>
            
            {/* Main Metrics */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                <div className="text-sm text-gray-400 mb-1">Species</div>
                <div className="text-2xl font-bold text-white">{detection.species}</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                <div className="text-sm text-gray-400 mb-1">Count</div>
                <div className="text-2xl font-bold text-emerald-400">{detection.count}</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                <div className="text-sm text-gray-400 mb-1">Confidence</div>
                <div className="text-2xl font-bold text-white">{(detection.confidence * 100).toFixed(0)}%</div>
              </div>
            </div>

            {/* Behavior */}
            {detection.behavior && (
              <div className="mb-4 p-3 bg-gray-800/50 rounded-lg">
                <div className="text-xs text-gray-400 mb-1">Behavior</div>
                <p className="text-white font-medium">{detection.behavior}</p>
              </div>
            )}

            {/* Description */}
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <div className="text-xs text-gray-400 mb-2">AI Assessment</div>
              <p className="text-gray-200">{detection.description}</p>
            </div>

            {/* Bounding Boxes Count */}
            {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
              <div className="mt-4 text-sm text-gray-400">
                Detected {detection.bounding_boxes.length} object(s) with bounding boxes
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ObjectDetector;

