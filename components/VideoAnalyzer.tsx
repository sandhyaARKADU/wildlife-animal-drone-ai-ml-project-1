import React, { useRef, useState, useCallback, useEffect } from 'react';
import { analyzeFrame } from '../services/geminiService';
import { WildlifeDetection, AnalysisStatus, BoundingBox } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface VideoAnalyzerProps {
  onDetection: (detection: WildlifeDetection) => void;
}

const VideoAnalyzer: React.FC<VideoAnalyzerProps> = ({ onDetection }) => {
  const [mode, setMode] = useState<'VIDEO' | 'IMAGE'>('VIDEO');
  
  // Video State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isAutoAnalyzing, setIsAutoAnalyzing] = useState(false);
  
  // Image State
  const [images, setImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeBoxes, setActiveBoxes] = useState<BoundingBox[]>([]);
  
  // Shared State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (mode === 'VIDEO') {
      const file = files[0];
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setImages([]);
      setActiveBoxes([]);
      setStatus(AnalysisStatus.IDLE);
      if(videoRef.current) videoRef.current.currentTime = 0;
    } else {
      // Image Mode
      const newImages = Array.from(files).map((file: File) => URL.createObjectURL(file));
      setImages(prev => [...prev, ...newImages]);
      setCurrentImageIndex(prev => prev === 0 && images.length === 0 ? 0 : prev);
      setActiveBoxes([]);
      setStatus(AnalysisStatus.IDLE);
    }
  };

  const handleImageNav = (direction: 'next' | 'prev') => {
    if (images.length === 0) return;
    setActiveBoxes([]); // Clear boxes on nav
    setStatus(AnalysisStatus.IDLE);
    if (direction === 'next') {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    } else {
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  const captureAndAnalyze = useCallback(async () => {
    if (status === AnalysisStatus.ANALYZING) return;

    let base64Image = '';
    
    // 1. Capture Image
    if (mode === 'VIDEO') {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;
        
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        base64Image = canvas.toDataURL('image/jpeg', 0.8);
    } else {
        // Image Mode
        if (images.length === 0) return;
        // Fetch the blob/url and convert to base64
        try {
            const response = await fetch(images[currentImageIndex]);
            const blob = await response.blob();
            base64Image = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error("Error processing image", e);
            return;
        }
    }

    setStatus(AnalysisStatus.ANALYZING);

    try {
      const result = await analyzeFrame(base64Image);
      
      if (result) {
        // Generate random coordinates for the radar
        const mockCoords = {
            x: (Math.random() * 160) - 80, 
            y: (Math.random() * 160) - 80
        };

        const newDetection: WildlifeDetection = {
          id: uuidv4(),
          timestamp: Date.now(),
          species: result.species || 'Unknown',
          count: result.count || 1,
          confidence: result.confidence || 0,
          behavior: result.behavior || 'Unknown',
          description: result.description || '',
          coordinates: mockCoords,
          thumbnail: base64Image,
          boundingBoxes: result.boundingBoxes
        };

        onDetection(newDetection);

        // If in Image mode, show the boxes
        if (mode === 'IMAGE' && result.boundingBoxes) {
            setActiveBoxes(result.boundingBoxes);
        }
      } else {
          // No detection
          if (mode === 'IMAGE') setActiveBoxes([]);
      }
      setStatus(AnalysisStatus.COMPLETED);
    } catch (error) {
      console.error(error);
      setStatus(AnalysisStatus.ERROR);
    } finally {
        // Reset status after short delay for visual feedback, unless it's a persistent image view
        if (mode === 'VIDEO') {
            setTimeout(() => {
                if (status !== AnalysisStatus.ERROR) setStatus(AnalysisStatus.IDLE);
            }, 500);
        }
    }
  }, [onDetection, status, mode, images, currentImageIndex]);

  // Auto-analysis loop for Video
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    if (mode === 'VIDEO' && isAutoAnalyzing && videoSrc) {
      intervalId = setInterval(() => {
        if (videoRef.current && !videoRef.current.paused && !videoRef.current.ended) {
             captureAndAnalyze();
        }
      }, 3000);
    }

    return () => clearInterval(intervalId);
  }, [isAutoAnalyzing, videoSrc, captureAndAnalyze, mode]);


  const toggleAutoAnalysis = () => {
    if (!videoSrc || mode !== 'VIDEO') return;
    setIsAutoAnalyzing(!isAutoAnalyzing);
    if (!isAutoAnalyzing && videoRef.current) {
        videoRef.current.play();
    } else if (isAutoAnalyzing && videoRef.current) {
        videoRef.current.pause();
    }
  };

  const currentImageSrc = mode === 'IMAGE' && images.length > 0 ? images[currentImageIndex] : null;
  const hasContent = mode === 'VIDEO' ? !!videoSrc : images.length > 0;

  return (
    <div className="glass-panel rounded-xl p-6 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
            Media Feed
        </h2>
        
        {/* Mode Toggles */}
        <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
            <button 
                onClick={() => setMode('VIDEO')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${mode === 'VIDEO' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
                VIDEO
            </button>
            <button 
                onClick={() => setMode('IMAGE')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
                IMAGES
            </button>
        </div>

        <div className="flex gap-2">
            <input 
                type="file" 
                accept={mode === 'VIDEO' ? "video/*" : "image/*"}
                multiple={mode === 'IMAGE'}
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileUpload}
            />
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                {mode === 'VIDEO' ? 'Upload Video' : 'Upload Images'}
            </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex-1 min-h-0 bg-black rounded-lg overflow-hidden border border-gray-800 mb-4 group flex items-center justify-center">
        
        {/* Placeholder */}
        {!hasContent && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 bg-gray-900/50 z-10">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            <p>Upload {mode === 'VIDEO' ? 'drone footage' : 'images'} to begin analysis</p>
          </div>
        )}

        {/* Video Player */}
        {mode === 'VIDEO' && videoSrc && (
          <>
            <video 
                ref={videoRef} 
                src={videoSrc} 
                className="w-full h-full object-contain"
                controls 
                loop
                muted
                crossOrigin="anonymous"
            />
            {status === AnalysisStatus.ANALYZING && (
                <div className="absolute top-4 right-4 px-3 py-1 bg-emerald-500/80 backdrop-blur-md rounded-full text-xs font-bold text-white animate-pulse flex items-center gap-2 z-20">
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                    ANALYZING...
                </div>
            )}
          </>
        )}

        {/* Image Viewer with Bounding Boxes */}
        {mode === 'IMAGE' && currentImageSrc && (
           <div className="relative w-full h-full flex items-center justify-center bg-gray-900 overflow-hidden">
              <div className="relative flex justify-center items-center" style={{ maxWidth: '100%', maxHeight: '100%' }}>
                  <img 
                      src={currentImageSrc} 
                      className="block"
                      style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain' }}
                      alt="Analysis Target" 
                  />
                  
                  {/* Bounding Box Overlay */}
                  {activeBoxes.map((box, idx) => (
                      <div
                          key={idx}
                          className="absolute border-2 border-red-500 bg-red-500/10 group cursor-crosshair"
                          style={{
                              top: `${box.ymin * 100}%`,
                              left: `${box.xmin * 100}%`,
                              height: `${(box.ymax - box.ymin) * 100}%`,
                              width: `${(box.xmax - box.xmin) * 100}%`
                          }}
                      >
                          <div className="absolute -top-6 left-0 bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm shadow-black z-40">
                              {box.label || 'Animal'} {box.confidence !== undefined ? `(${Math.round(box.confidence * 100)}%)` : ''}
                          </div>
                      </div>
                  ))}
              </div>

              {/* Image Navigation Overlays */}
              {images.length > 1 && (
                  <>
                      <button onClick={() => handleImageNav('prev')} className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600/80 p-2 rounded-full text-white transition-all backdrop-blur-sm z-30">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                      </button>
                      <button onClick={() => handleImageNav('next')} className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600/80 p-2 rounded-full text-white transition-all backdrop-blur-sm z-30">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                      </button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 px-3 py-1 rounded-full text-xs text-white backdrop-blur-sm z-30">
                          {currentImageIndex + 1} / {images.length}
                      </div>
                  </>
              )}
           </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Control Bar */}
      <div className="flex gap-4">
        <button 
            onClick={captureAndAnalyze}
            disabled={!hasContent || isAutoAnalyzing || status === AnalysisStatus.ANALYZING}
            className={`flex-1 py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
                !hasContent ? 'bg-gray-800 text-gray-500 cursor-not-allowed' :
                status === AnalysisStatus.ANALYZING ? 'bg-emerald-800 text-emerald-200 cursor-wait' :
                'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
            }`}
        >
            {status === AnalysisStatus.ANALYZING ? (
                 <>
                 <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 Scanning...
                 </>
            ) : (
                <>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                {mode === 'VIDEO' ? 'Analyze Frame' : 'Spot Animals'}
                </>
            )}
        </button>

        {mode === 'VIDEO' && (
            <button 
                onClick={toggleAutoAnalysis}
                disabled={!videoSrc}
                className={`px-6 py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
                    !videoSrc ? 'bg-gray-800 text-gray-500 cursor-not-allowed' :
                    isAutoAnalyzing ? 'bg-red-500 hover:bg-red-400 text-white animate-pulse' :
                    'bg-gray-700 hover:bg-gray-600 text-white'
                }`}
            >
                {isAutoAnalyzing ? (
                    <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
                    Stop
                    </>
                ) : (
                    <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    Auto-Track
                    </>
                )}
            </button>
        )}
      </div>
      
      {mode === 'VIDEO' && (
        <p className="text-xs text-gray-500 mt-2 text-center">
            Auto-Track analyzes one frame every 3 seconds.
        </p>
      )}
      {mode === 'IMAGE' && (
        <p className="text-xs text-gray-500 mt-2 text-center">
            Upload multiple images to analyze scenes individually.
        </p>
      )}
    </div>
  );
};

export default VideoAnalyzer;