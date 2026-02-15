/**
 * Full Page Loader Component
 * Displays a full-screen overlay with loading animation during analysis
 * Prevents user interactions while processing is in progress
 */
import React from 'react';
import { SpinnerIcon, ImageIcon, VideoIcon, ScanIcon, CompareIcon } from './icons/Icons';

export interface FullPageLoaderProps {
  isVisible: boolean;
  title?: string;
  subtitle?: string;
  progress?: number; // 0-100
  currentFile?: string;
  processedCount?: number;
  totalCount?: number;
  mode?: 'image' | 'video' | 'batch' | 'compare';
}

const FullPageLoader: React.FC<FullPageLoaderProps> = ({
  isVisible,
  title = 'Analyzing...',
  subtitle = 'Please wait while we process your content',
  progress,
  currentFile,
  processedCount,
  totalCount,
  mode = 'image',
}) => {
  if (!isVisible) return null;

  const getIcon = () => {
    switch (mode) {
      case 'video':
        return <VideoIcon size={48} className="text-purple-400" />;
      case 'batch':
        return <ScanIcon size={48} className="text-orange-400" />;
      case 'compare':
        return <CompareIcon size={48} className="text-cyan-400" />;
      default:
        return <ImageIcon size={48} className="text-emerald-400" />;
    }
  };

  const getGradientColors = () => {
    switch (mode) {
      case 'video':
        return 'from-purple-500 to-pink-500';
      case 'batch':
        return 'from-orange-500 to-amber-500';
      case 'compare':
        return 'from-blue-500 to-cyan-500';
      default:
        return 'from-emerald-500 to-cyan-500';
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.95)' }}
    >
      {/* Animated background pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }} />
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center max-w-md mx-auto px-6 text-center">
        {/* Icon container with animation */}
        <div className="relative mb-8">
          {/* Rotating ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className={`w-32 h-32 rounded-full border-4 border-transparent border-t-emerald-500 border-r-cyan-500 animate-spin`} />
          </div>
          
          {/* Pulsing inner ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-24 h-24 rounded-full bg-gray-800/50 animate-pulse" />
          </div>
          
          {/* Icon */}
          <div className="relative w-32 h-32 flex items-center justify-center">
            {getIcon()}
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-white mb-2">
          {title}
        </h2>

        {/* Subtitle */}
        <p className="text-gray-400 mb-6">
          {subtitle}
        </p>

        {/* Progress bar (if progress is provided) */}
        {progress !== undefined && (
          <div className="w-full mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Progress</span>
              <span className="text-white font-medium">{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-3 bg-gray-700/50 rounded-full overflow-hidden">
              <div 
                className={`h-full bg-gradient-to-r ${getGradientColors()} transition-all duration-300 ease-out`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Current file info */}
        {currentFile && (
          <div className="w-full bg-gray-800/50 rounded-lg px-4 py-3 mb-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Processing</p>
            <p className="text-sm text-white truncate font-mono">{currentFile}</p>
          </div>
        )}

        {/* File count (for batch processing) */}
        {totalCount !== undefined && totalCount > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <SpinnerIcon size={16} className="text-emerald-400" />
            <span>
              {processedCount !== undefined ? processedCount : 0} of {totalCount} files processed
            </span>
          </div>
        )}

        {/* Animated dots */}
        <div className="flex gap-1.5 mt-6">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>

        {/* Warning message */}
        <p className="text-xs text-gray-500 mt-6">
          Please do not close this window or navigate away
        </p>
      </div>
    </div>
  );
};

export default FullPageLoader;
