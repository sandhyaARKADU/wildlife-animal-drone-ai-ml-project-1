/**
 * Interactive Image Viewer with Pan and Zoom
 * Allows users to zoom in/out and pan around images to see details
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  ZoomInIcon,
  ZoomOutIcon,
  MaximizeIcon,
  MoveIcon,
} from './icons/Icons';

interface ImageViewerProps {
  src: string;
  alt?: string;
  className?: string;
  showControls?: boolean;
  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;
}

const ImageViewer: React.FC<ImageViewerProps> = ({
  src,
  alt = 'Image',
  className = '',
  showControls = true,
  minZoom = 0.5,
  maxZoom = 5,
  zoomStep = 0.25,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isLoaded, setIsLoaded] = useState(false);

  // Reset view when image source changes
  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    
    // Base64 images are already in memory, so they load instantly
    // Set isLoaded to true immediately for base64 images to avoid flash
    if (src && src.startsWith('data:')) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  // Handle zoom with mouse wheel
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    
    const delta = e.deltaY > 0 ? -zoomStep : zoomStep;
    const newScale = Math.min(maxZoom, Math.max(minZoom, scale + delta));
    
    if (newScale !== scale) {
      // Get mouse position relative to container
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = e.clientX - rect.left - rect.width / 2;
        const mouseY = e.clientY - rect.top - rect.height / 2;
        
        // Adjust position to zoom towards mouse cursor
        const scaleDiff = newScale - scale;
        const newX = position.x - (mouseX - position.x) * (scaleDiff / scale);
        const newY = position.y - (mouseY - position.y) * (scaleDiff / scale);
        
        setPosition({ x: newX, y: newY });
      }
      setScale(newScale);
    }
  }, [scale, position, minZoom, maxZoom, zoomStep]);

  // Handle drag start
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (scale > 1) {
      e.preventDefault();
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  }, [scale, position]);

  // Handle drag move
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setPosition({ x: newX, y: newY });
    }
  }, [isDragging, dragStart]);

  // Handle drag end
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Handle mouse leave
  const handleMouseLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Touch handlers for mobile
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);
  const [lastTouchCenter, setLastTouchCenter] = useState<{ x: number; y: number } | null>(null);

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return null;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const getTouchCenter = (touches: React.TouchList) => {
    if (touches.length < 2) return null;
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      setLastTouchDistance(getTouchDistance(e.touches));
      setLastTouchCenter(getTouchCenter(e.touches));
    } else if (e.touches.length === 1 && scale > 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y,
      });
    }
  }, [scale, position]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && lastTouchDistance !== null) {
      e.preventDefault();
      const newDistance = getTouchDistance(e.touches);
      if (newDistance) {
        const scaleChange = (newDistance - lastTouchDistance) / 200;
        const newScale = Math.min(maxZoom, Math.max(minZoom, scale + scaleChange));
        setScale(newScale);
        setLastTouchDistance(newDistance);
      }
    } else if (e.touches.length === 1 && isDragging) {
      const newX = e.touches[0].clientX - dragStart.x;
      const newY = e.touches[0].clientY - dragStart.y;
      setPosition({ x: newX, y: newY });
    }
  }, [isDragging, dragStart, lastTouchDistance, scale, minZoom, maxZoom]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
    setLastTouchDistance(null);
    setLastTouchCenter(null);
  }, []);

  // Zoom controls
  const zoomIn = () => {
    setScale(prev => Math.min(maxZoom, prev + zoomStep));
  };

  const zoomOut = () => {
    setScale(prev => Math.max(minZoom, prev - zoomStep));
  };

  const resetView = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Double click to zoom in/reset
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (scale > 1) {
      resetView();
    } else {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = e.clientX - rect.left - rect.width / 2;
        const mouseY = e.clientY - rect.top - rect.height / 2;
        setPosition({ x: -mouseX, y: -mouseY });
      }
      setScale(2.5);
    }
  }, [scale]);

  const cursorStyle = scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in';

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Image Container */}
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden bg-gray-900 rounded-lg"
        style={{ cursor: cursorStyle }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onDoubleClick={handleDoubleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          className={`max-w-full max-h-full object-contain transition-transform duration-75 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: 'center center',
          }}
          onLoad={() => setIsLoaded(true)}
          onError={() => setIsLoaded(true)}
          draggable={false}
        />
        
        {/* Loading state - only show briefly while image loads */}
        {!isLoaded && src && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>

      {/* Zoom Controls */}
      {showControls && isLoaded && (
        <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-gray-900/80 backdrop-blur-sm rounded-lg p-1 border border-gray-700/50">
          <button
            onClick={zoomOut}
            disabled={scale <= minZoom}
            className="p-1.5 rounded hover:bg-gray-700 text-gray-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Zoom Out"
          >
            <ZoomOutIcon size={16} />
          </button>
          
          <div className="px-2 min-w-[50px] text-center">
            <span className="text-xs text-gray-300 font-medium">
              {Math.round(scale * 100)}%
            </span>
          </div>
          
          <button
            onClick={zoomIn}
            disabled={scale >= maxZoom}
            className="p-1.5 rounded hover:bg-gray-700 text-gray-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Zoom In"
          >
            <ZoomInIcon size={16} />
          </button>
          
          <div className="w-px h-4 bg-gray-600 mx-1"></div>
          
          <button
            onClick={resetView}
            disabled={scale === 1 && position.x === 0 && position.y === 0}
            className="p-1.5 rounded hover:bg-gray-700 text-gray-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Reset View"
          >
            <MaximizeIcon size={16} />
          </button>
        </div>
      )}

      {/* Zoom indicator when zoomed */}
      {scale > 1 && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm rounded-lg px-2 py-1 border border-gray-700/50">
          <MoveIcon size={12} className="text-emerald-400" />
          <span className="text-[10px] text-gray-300">Drag to pan</span>
        </div>
      )}

      {/* Hint for zooming */}
      {scale === 1 && isLoaded && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-gray-900/60 backdrop-blur-sm rounded-lg px-2 py-1 border border-gray-700/30 opacity-70 hover:opacity-100 transition-opacity">
          <ZoomInIcon size={12} className="text-emerald-400" />
          <span className="text-[10px] text-gray-400">Scroll or double-click to zoom</span>
        </div>
      )}
    </div>
  );
};

export default ImageViewer;
