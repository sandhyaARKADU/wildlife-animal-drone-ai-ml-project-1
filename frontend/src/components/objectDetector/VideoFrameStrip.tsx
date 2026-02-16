/**
 * Video frame strip - thumbnails and frame selection for video analysis results
 */
import React from 'react';
import { VideoIcon } from '../icons/Icons';
import type { FrameDetection } from './types';

interface VideoFrameStripProps {
  frameDetections: FrameDetection[];
  selectedFrameIndex: number;
  onFrameSelect: (index: number) => void;
  keyFramesAnalyzed?: number;
}

const VideoFrameStrip: React.FC<VideoFrameStripProps> = ({
  frameDetections,
  selectedFrameIndex,
  onFrameSelect,
  keyFramesAnalyzed = 0,
}) => {
  if (!frameDetections || frameDetections.length <= 1) return null;

  return (
    <div className="glass-panel rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <VideoIcon size={16} className="text-emerald-400" />
          Frame Results
          <span className="text-xs font-normal text-gray-400">
            ({keyFramesAnalyzed} AI-analyzed)
          </span>
        </h4>
        <span className="text-xs text-gray-400">
          Frame {selectedFrameIndex + 1} of {frameDetections.length}
          {frameDetections[selectedFrameIndex]?.frame_timestamp_formatted && (
            <span className="ml-2 text-emerald-400">
              @ {frameDetections[selectedFrameIndex].frame_timestamp_formatted}
            </span>
          )}
        </span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {frameDetections.map((frame, idx) => {
          const isKeyFrame = frame.is_key_frame === true;
          const isSelected = idx === selectedFrameIndex;
          const hasThumbnail = !!frame.images?.thumbnail;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onFrameSelect(idx)}
              className={`flex-shrink-0 rounded-lg overflow-hidden transition-all cursor-pointer relative ${
                hasThumbnail ? 'w-20 h-16' : 'min-w-[48px] px-2 py-2'
              } ${
                isSelected
                  ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-gray-900'
                  : isKeyFrame
                    ? 'ring-1 ring-blue-500/50'
                    : ''
              }`}
              aria-label={`Frame ${idx + 1}${isKeyFrame ? ', AI-analyzed' : ''}`}
              aria-pressed={isSelected}
            >
              {hasThumbnail ? (
                <>
                  <img
                    src={frame.images!.thumbnail}
                    alt={`Frame ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-1 py-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-white font-bold">{idx + 1}</span>
                      <span className="text-gray-300">
                        {frame.frame_timestamp?.toFixed(1)}s
                      </span>
                    </div>
                  </div>
                  {isKeyFrame && (
                    <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                      <span className="text-[8px] text-white font-bold">AI</span>
                    </div>
                  )}
                  {(frame.objects_count || 0) > 0 && (
                    <div className="absolute top-0.5 left-0.5 bg-emerald-600/90 text-white text-[8px] font-bold px-1 rounded">
                      {frame.objects_count}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center bg-gray-800 h-full">
                  {isKeyFrame && !isSelected && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-400 rounded-full" />
                  )}
                  <span className="font-bold text-white">{idx + 1}</span>
                  {frame.frame_timestamp !== undefined && (
                    <span className="text-[10px] text-gray-400">
                      {frame.frame_timestamp.toFixed(1)}s
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 bg-blue-400 rounded-full" />
          AI-analyzed
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 bg-gray-600 rounded-full" />
          ML-only
        </span>
      </div>
    </div>
  );
};

export default VideoFrameStrip;
