/**
 * Local file dropzone, queue list, and upload button for bulk upload
 */
import React from 'react';
import {
  UploadIcon,
  TrashIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SpinnerIcon,
  ImageIcon,
  VideoIcon,
} from '../icons/Icons';
import type { QueuedFile } from './types';
import { formatFileSize } from './types';

interface BulkUploadLocalDropzoneProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  fileQueue: QueuedFile[];
  dragActive: boolean;
  onDrag: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFromQueue: (id: string) => void;
  onClearQueue: () => void;
  onStartUpload: () => void;
  isUploading: boolean;
  supportedExtensions: string[];
}

function getFileIcon(type: 'image' | 'video' | string) {
  if (type === 'video' || (typeof type === 'string' && type.startsWith('video/'))) {
    return <VideoIcon size={18} className="text-purple-400" />;
  }
  return <ImageIcon size={18} className="text-blue-400" />;
}

const BulkUploadLocalDropzone: React.FC<BulkUploadLocalDropzoneProps> = ({
  fileInputRef,
  fileQueue,
  dragActive,
  onDrag,
  onDrop,
  onFileSelect,
  onRemoveFromQueue,
  onClearQueue,
  onStartUpload,
  isUploading,
  supportedExtensions,
}) => {
  const imageCount = fileQueue.filter((f) => f.type === 'image').length;
  const videoCount = fileQueue.filter((f) => f.type === 'video').length;
  const totalSize = fileQueue.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="space-y-4">
      <div
        className={`relative rounded-xl p-8 border-2 border-dashed transition-all ${
          dragActive
            ? 'border-emerald-500 bg-emerald-500/10'
            : 'border-gray-600 bg-gray-800/30 hover:border-gray-500'
        }`}
        onDragEnter={onDrag}
        onDragLeave={onDrag}
        onDragOver={onDrag}
        onDrop={onDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={supportedExtensions.join(',')}
          onChange={onFileSelect}
          className="hidden"
        />
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-700/50 flex items-center justify-center">
            <UploadIcon size={32} className="text-gray-400" />
          </div>
          <p className="text-white font-medium mb-2">Drag and drop files here</p>
          <p className="text-gray-400 text-sm mb-4">
            Supports: JPG, PNG, WebP, GIF, MP4, MOV, AVI, WebM
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <UploadIcon size={18} />
            Browse Files
          </button>
        </div>
      </div>

      {fileQueue.length > 0 && (
        <div className="bg-gray-800/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-300">
              <span className="font-medium">{fileQueue.length}</span> files selected
              {imageCount > 0 && <span className="text-blue-400 ml-2">({imageCount} images)</span>}
              {videoCount > 0 && <span className="text-purple-400 ml-2">({videoCount} videos)</span>}
              <span className="text-gray-500 ml-2">({formatFileSize(totalSize)})</span>
            </div>
            <button
              type="button"
              onClick={onClearQueue}
              className="text-sm text-gray-400 hover:text-red-400 transition-colors"
            >
              Clear All
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto space-y-2">
            {fileQueue.map((qf) => (
              <div
                key={qf.id}
                className={`flex items-center gap-3 p-2 rounded-lg ${
                  qf.status === 'done'
                    ? 'bg-emerald-900/20'
                    : qf.status === 'error'
                      ? 'bg-red-900/20'
                      : 'bg-gray-700/30'
                }`}
              >
                {getFileIcon(qf.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{qf.name}</p>
                  <p className="text-xs text-gray-500">{formatFileSize(qf.size)}</p>
                </div>
                {qf.status === 'uploading' && <SpinnerIcon size={18} className="text-blue-400" />}
                {qf.status === 'done' && <CheckCircleIcon size={18} className="text-emerald-400" />}
                {qf.status === 'error' && <AlertCircleIcon size={18} className="text-red-400" />}
                {qf.status === 'queued' && (
                  <button
                    type="button"
                    onClick={() => onRemoveFromQueue(qf.id)}
                    className="text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <TrashIcon size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onStartUpload}
            disabled={isUploading || fileQueue.length === 0}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isUploading ? (
              <>
                <SpinnerIcon size={20} />
                Processing...
              </>
            ) : (
              <>
                <UploadIcon size={20} />
                Start Batch Upload
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default BulkUploadLocalDropzone;
