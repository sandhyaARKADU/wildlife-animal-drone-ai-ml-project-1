/**
 * S3 config selector, path browser, file list and import for bulk upload
 */
import React from 'react';
import {
  CloudIcon,
  FolderIcon,
  CheckCircleIcon,
  SpinnerIcon,
  RefreshIcon,
  ImageIcon,
  VideoIcon,
} from '../icons/Icons';
import type { StorageConfig, StorageFile } from '../../services/storageService';
import { formatFileSize } from './types';

function getFileIcon(mimeType: string) {
  if (mimeType?.startsWith('video/')) {
    return <VideoIcon size={18} className="text-purple-400" />;
  }
  return <ImageIcon size={18} className="text-blue-400" />;
}

interface BulkUploadS3BrowserProps {
  storageConfigs: StorageConfig[];
  selectedConfigId: string;
  onConfigChange: (id: string) => void;
  currentPath: string;
  onPathChange: (path: string) => void;
  storageFiles: StorageFile[];
  loadingFiles: boolean;
  selectedS3Files: Set<string>;
  onToggleFile: (path: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onLoadFiles: () => void;
  onImport: () => void;
  isUploading: boolean;
}

const BulkUploadS3Browser: React.FC<BulkUploadS3BrowserProps> = ({
  storageConfigs,
  selectedConfigId,
  onConfigChange,
  currentPath,
  onPathChange,
  storageFiles,
  loadingFiles,
  selectedS3Files,
  onToggleFile,
  onSelectAll,
  onClearSelection,
  onLoadFiles,
  onImport,
  isUploading,
}) => (
  <div className="space-y-4">
    <div className="flex gap-2">
      <select
        value={selectedConfigId}
        onChange={(e) => {
          onConfigChange(e.target.value);
        }}
        className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-orange-500 focus:outline-none"
      >
        <option value="">Select S3 Configuration...</option>
        {storageConfigs
          .filter((c) => c.provider === 's3')
          .map((config) => (
            <option key={config.id} value={config.id}>
              {config.name}
            </option>
          ))}
      </select>
      <button
        type="button"
        onClick={onLoadFiles}
        disabled={!selectedConfigId || loadingFiles}
        className="px-4 py-2.5 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white rounded-lg transition-colors"
      >
        {loadingFiles ? <SpinnerIcon size={20} /> : <RefreshIcon size={20} />}
      </button>
    </div>

    {selectedConfigId && (
      <div className="flex gap-2">
        <input
          type="text"
          value={currentPath}
          onChange={(e) => onPathChange(e.target.value)}
          placeholder="Enter folder path (e.g., images/wildlife/)"
          className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-orange-500 focus:outline-none text-sm"
        />
        <button
          type="button"
          onClick={onLoadFiles}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors text-sm"
        >
          Browse
        </button>
      </div>
    )}

    {selectedConfigId && (
      <div className="bg-gray-800/50 rounded-lg overflow-hidden">
        {loadingFiles ? (
          <div className="text-center py-8">
            <SpinnerIcon size={32} className="text-orange-500 mx-auto" />
            <p className="text-gray-400 mt-2">Loading files...</p>
          </div>
        ) : storageFiles.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <FolderIcon size={32} className="mx-auto mb-2 opacity-50" />
            <p>No files found in this location</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
              <span className="text-sm text-gray-400">
                {selectedS3Files.size} of {storageFiles.length} selected
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={onSelectAll} className="text-xs text-blue-400 hover:text-blue-300">
                  Select All
                </button>
                <button type="button" onClick={onClearSelection} className="text-xs text-gray-400 hover:text-gray-300">
                  Clear
                </button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {storageFiles.map((file) => (
                <div
                  key={file.path}
                  role="button"
                  tabIndex={0}
                  onClick={() => onToggleFile(file.path)}
                  onKeyDown={(e) => e.key === 'Enter' && onToggleFile(file.path)}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                    selectedS3Files.has(file.path)
                      ? 'bg-orange-900/30 border border-orange-500'
                      : 'bg-gray-700/30 border border-transparent hover:border-gray-600'
                  }`}
                >
                  {getFileIcon(file.mime_type || 'image')}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{file.name}</p>
                    <p className="text-xs text-gray-500 truncate">{file.path}</p>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {formatFileSize(file.size)}
                  </span>
                  {selectedS3Files.has(file.path) && (
                    <CheckCircleIcon size={18} className="text-orange-400 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    )}

    {selectedS3Files.size > 0 && (
      <button
        type="button"
        onClick={onImport}
        disabled={isUploading}
        className="w-full py-3 bg-orange-600 hover:bg-orange-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        {isUploading ? (
          <>
            <SpinnerIcon size={20} />
            Importing...
          </>
        ) : (
          <>
            <CloudIcon size={20} />
            Import {selectedS3Files.size} Files from S3
          </>
        )}
      </button>
    )}
  </div>
);

export default BulkUploadS3Browser;
