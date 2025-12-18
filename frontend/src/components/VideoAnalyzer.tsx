import React, { useRef, useState, useCallback, useEffect } from 'react';
import { analyzeFrame } from '../services/geminiService';
import type { AnalysisOptions } from '../services/geminiService';
import { AnalysisStatus } from '../types';
import type { WildlifeDetection, BoundingBox } from '../types';
import { v4 as uuidv4 } from 'uuid';
import CloudImporter from './CloudImporter';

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
  const [isImageLoading, setIsImageLoading] = useState(false);
  
  // Zoom & Pan State
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Shared State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [minConfidence, setMinConfidence] = useState<number>(0.4);
  const [sensitivity, setSensitivity] = useState<AnalysisOptions['sensitivity']>('medium');
  
  // Cloud Import State
  const [showCloudImporter, setShowCloudImporter] = useState(false);

  // Reset zoom when image changes
  useEffect(() => {
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
  }, [currentImageIndex, mode]);

  // Preload adjacent images for smoother navigation
  useEffect(() => {
    if (mode === 'IMAGE' && images.length > 0) {
      const preloadImage = (index: number) => {
        const img = new Image();
        img.src = images[index];
      };
      const nextIndex = (currentImageIndex + 1) % images.length;
      const prevIndex = (currentImageIndex - 1 + images.length) % images.length;
      preloadImage(nextIndex);
      preloadImage(prevIndex);
    }
  }, [currentImageIndex, images, mode]);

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
      setIsImageLoading(true); // Assume loading for the new batch/first image
    }
  };

  const handleCloudImport = async (url: string, provider: 'drive' | 's3' | 'azure') => {
    // Convert cloud URLs to usable formats
    let processedUrl = url;
    
    if (provider === 'drive') {
      // Convert Google Drive share link to direct download
      const fileIdMatch = url.match(/\/d\/([^\/]+)/);
      if (fileIdMatch) {
        processedUrl = `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
      }
    }
    
    if (mode === 'VIDEO') {
      setVideoSrc(processedUrl);
      setImages([]);
      setActiveBoxes([]);
      setStatus(AnalysisStatus.IDLE);
      if(videoRef.current) videoRef.current.currentTime = 0;
    } else {
      setImages(prev => [...prev, processedUrl]);
      setCurrentImageIndex(prev => prev === 0 && images.length === 0 ? 0 : prev);
      setActiveBoxes([]);
      setStatus(AnalysisStatus.IDLE);
      setIsImageLoading(true);
    }
  };

  const handleImageNav = (direction: 'next' | 'prev') => {
    if (images.length === 0) return;
    setActiveBoxes([]); // Clear boxes on nav
    setStatus(AnalysisStatus.IDLE);
    setIsImageLoading(true); // Start loading state for transition
    if (direction === 'next') {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    } else {
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  // Zoom Handlers
  const handleWheel = (e: React.WheelEvent) => {
    if (mode !== 'IMAGE') return;
    // Prevent default scroll behavior if zooming
    // Note: react synthetic events don't strictly prevent native scroll on all browsers unless passive: false is set at root
    // but often works for overflow containers.
    
    const delta = e.deltaY * -0.002;
    const newZoom = Math.min(Math.max(1, zoomLevel + delta), 8); // Max 8x zoom
    
    setZoomLevel(newZoom);
    // Reset pan if zoomed out completely to keep it centered
    if (newZoom === 1) setPanPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
      if (mode !== 'IMAGE') return;
      e.preventDefault();
      setIsDragging(true);
      setDragStart({ x: e.clientX - panPosition.x, y: e.clientY - panPosition.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!isDragging || mode !== 'IMAGE') return;
      e.preventDefault();
      setPanPosition({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y
      });
  };

  const handleMouseUp = () => setIsDragging(false);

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
      const result = await analyzeFrame(base64Image, { minConfidence, sensitivity });
      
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
  }, [onDetection, status, mode, images, currentImageIndex, minConfidence, sensitivity]);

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
    <div className="glass-panel rounded-xl p-6 flex flex-col h-full relative">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
            Media Feed
        </h2>
        
        {/* Mode Toggles */}
        <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
            <button 
                onClick={() => setMode('VIDEO')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${mode === 'VIDEO' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
                VIDEO
            </button>
            <button 
                onClick={() => setMode('IMAGE')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
                IMAGES
            </button>
        </div>

        <div className="flex gap-2 relative">
            {/* Settings Toggle */}
             <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-lg transition-all cursor-pointer ${showSettings ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300 hover:text-white'}`}
                title="Analysis Settings"
             >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>
             </button>
             
             {/* Settings Popover */}
             {showSettings && (
                 <div className="absolute top-12 right-0 z-50 bg-gray-900 border border-gray-700 rounded-xl p-4 shadow-2xl w-72 backdrop-blur-md bg-opacity-95">
                     <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider flex items-center justify-between">
                         Analysis Parameters
                         <button onClick={() => setShowSettings(false)} className="text-gray-500 hover:text-white cursor-pointer"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
                     </h3>
                     
                     <div className="mb-4">
                         <div className="flex justify-between text-xs text-gray-400 mb-1">
                             <span>Min. Confidence</span>
                             <span className="text-emerald-400 font-mono">{Math.round(minConfidence * 100)}%</span>
                         </div>
                         <input 
                             type="range" 
                             min="0.1" 
                             max="0.95" 
                             step="0.05" 
                             value={minConfidence}
                             onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                             className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                         />
                         <p className="text-[10px] text-gray-500 mt-1">Filter out low-certainty detections.</p>
                     </div>

                     <div>
                         <div className="block text-xs text-gray-400 mb-2">Sensitivity Mode</div>
                         <div className="grid grid-cols-3 gap-1 bg-gray-800 p-1 rounded-lg">
                            <button 
                               onClick={() => setSensitivity('low')}
                               className={`py-1.5 text-[10px] font-bold rounded transition-colors cursor-pointer ${sensitivity === 'low' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                 LOW
                             </button>
                            <button 
                               onClick={() => setSensitivity('medium')}
                               className={`py-1.5 text-[10px] font-bold rounded transition-colors cursor-pointer ${sensitivity === 'medium' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                 MED
                             </button>
                            <button 
                               onClick={() => setSensitivity('high')}
                               className={`py-1.5 text-[10px] font-bold rounded transition-colors cursor-pointer ${sensitivity === 'high' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                 HIGH
                             </button>
                         </div>
                         <p className="text-[10px] text-gray-500 mt-1">
                             {sensitivity === 'high' ? 'Max recall. Finds obscure targets.' : sensitivity === 'low' ? 'Max precision. Only clear targets.' : 'Balanced detection.'}
                         </p>
                     </div>
                 </div>
             )}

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
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2 cursor-pointer"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                Local
            </button>
            <button 
                onClick={() => setShowCloudImporter(true)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2 shadow-lg cursor-pointer"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>
                Cloud
            </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div 
         className={`relative flex-1 min-h-0 bg-black rounded-lg overflow-hidden border border-gray-800 mb-4 group flex items-center justify-center ${mode === 'IMAGE' && hasContent ? 'cursor-grab active:cursor-grabbing' : ''}`}
         onWheel={handleWheel}
         onMouseDown={handleMouseDown}
         onMouseMove={handleMouseMove}
         onMouseUp={handleMouseUp}
         onMouseLeave={handleMouseUp}
      >
        
        {/* Placeholder */}
        {!hasContent && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 bg-gray-900/50 z-10 pointer-events-none">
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
              {/* Loading Spinner for Image */}
              {isImageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center z-20 bg-gray-900/50 backdrop-blur-sm">
                       <svg className="animate-spin h-8 w-8 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                  </div>
              )}

              <div 
                  className={`relative flex justify-center items-center transition-opacity duration-300 ${isImageLoading ? 'opacity-0' : 'opacity-100'}`} 
                  style={{ 
                      maxWidth: '100%', 
                      maxHeight: '100%',
                      transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomLevel})`,
                      transformOrigin: 'center center',
                      transition: isDragging ? 'none' : 'transform 0.1s ease-out'
                  }}
              >
                  <img 
                      key={currentImageSrc} // Force re-render for transition
                      src={currentImageSrc} 
                      className="block shadow-2xl pointer-events-none select-none"
                      style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain' }}
                      alt="Analysis Target" 
                      onLoad={() => setIsImageLoading(false)}
                      decoding="async"
                      draggable={false}
                  />
                  
                  {/* Bounding Box Overlay - Only show when fully loaded */}
                  {!isImageLoading && activeBoxes.map((box, idx) => (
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
                          <div className="absolute -top-6 left-0 bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm shadow-black z-40 transform scale-100 origin-bottom-left" style={{ transform: `scale(${1/zoomLevel})` }}>
                              {box.label || 'Animal'} {box.confidence !== undefined ? `(${Math.round(box.confidence * 100)}%)` : ''}
                          </div>
                      </div>
                  ))}
              </div>

              {/* Image Navigation Overlays */}
              {images.length > 1 && (
                  <>
                      <button onClick={(e) => { e.stopPropagation(); handleImageNav('prev'); }} className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600/80 p-2 rounded-full text-white transition-all backdrop-blur-sm z-30 shadow-lg border border-white/10 cursor-pointer">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleImageNav('next'); }} className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600/80 p-2 rounded-full text-white transition-all backdrop-blur-sm z-30 shadow-lg border border-white/10 cursor-pointer">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                      </button>
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 px-3 py-1 rounded-full text-xs text-white backdrop-blur-sm z-30 border border-white/10">
                          {currentImageIndex + 1} / {images.length}
                      </div>
                  </>
              )}
              
              {/* Zoom Controls */}
              <div className="absolute bottom-4 right-4 z-40 flex gap-1 bg-black/60 p-1 rounded-lg backdrop-blur-sm border border-white/10" onMouseDown={(e) => e.stopPropagation()}>
                  <button onClick={() => { setZoomLevel(Math.max(1, zoomLevel - 0.5)); if(zoomLevel <= 1.5) setPanPosition({x:0,y:0}) }} className="p-1.5 hover:bg-white/20 rounded text-white transition-colors cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                  </button>
                  <button onClick={() => { setZoomLevel(1); setPanPosition({x:0,y:0}) }} className="px-2 hover:bg-white/20 rounded text-xs text-white font-mono font-bold transition-colors cursor-pointer">
                    {Math.round(zoomLevel * 100)}%
                  </button>
                  <button onClick={() => setZoomLevel(Math.min(8, zoomLevel + 0.5))} className="p-1.5 hover:bg-white/20 rounded text-white transition-colors cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                  </button>
              </div>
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
                'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 cursor-pointer'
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
                    isAutoAnalyzing ? 'bg-red-500 hover:bg-red-400 text-white animate-pulse cursor-pointer' :
                    'bg-gray-700 hover:bg-gray-600 text-white cursor-pointer'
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

      {/* Cloud Importer Modal */}
      {showCloudImporter && (
        <CloudImporter
          mode={mode}
          onImport={handleCloudImport}
          onClose={() => setShowCloudImporter(false)}
        />
      )}
    </div>
  );
};

export default VideoAnalyzer;