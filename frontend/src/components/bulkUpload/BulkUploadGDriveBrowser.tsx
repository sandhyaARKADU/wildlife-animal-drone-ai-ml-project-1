/**
 * Google Drive config selector, folder input, file list and import for bulk upload
 */
import React from 'react';
import {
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

interface BulkUploadGDriveBrowserProps {
  storageConfigs: StorageConfig[];
  selectedConfigId: string;
  onConfigChange: (id: string) => void;
  gdriveFolderId: string;
  onFolderIdChange: (id: string) => void;
  gdriveFiles: StorageFile[];
  loadingFiles: boolean;
  selectedGDriveFiles: Set<string>;
  onToggleFile: (path: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onLoadFiles: () => void;
  onImport: () => void;
  isUploading: boolean;
  selectedCount: number;
  hasFolderId: boolean;
}

const BulkUploadGDriveBrowser: React.FC<BulkUploadGDriveBrowserProps> = ({
  storageConfigs,
  selectedConfigId,
  onConfigChange,
  gdriveFolderId,
  onFolderIdChange,
  gdriveFiles,
  loadingFiles,
  selectedGDriveFiles,
  onToggleFile,
  onSelectAll,
  onClearSelection,
  onLoadFiles,
  onImport,
  isUploading,
  selectedCount,
  hasFolderId,
}) => (
  <div className="space-y-4">
    <div className="flex gap-2">
      <select
        value={selectedConfigId}
        onChange={(e) => onConfigChange(e.target.value)}
        className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-blue-500 focus:outline-none"
      >
        <option value="">Select Google Drive Configuration...</option>
        {storageConfigs
          .filter((c) => c.provider === 'google_drive')
          .map((config) => (
            <option key={config.id} value={config.id}>
              {config.name}
            </option>
          ))}
      </select>
      <button
        type="button"
        onClick={onLoadFiles}
        disabled={!selectedConfigId || !gdriveFolderId || loadingFiles}
        className="px-4 py-2.5 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white rounded-lg transition-colors"
      >
        {loadingFiles ? <SpinnerIcon size={20} /> : <RefreshIcon size={20} />}
      </button>
    </div>

    {selectedConfigId && (
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={gdriveFolderId}
            onChange={(e) => onFolderIdChange(e.target.value)}
            placeholder="Enter Google Drive Folder ID"
            className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
          />
          <button
            type="button"
            onClick={onLoadFiles}
            disabled={!gdriveFolderId}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white rounded-lg transition-colors text-sm"
          >
            Browse
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Find the folder ID in Google Drive URL: drive.google.com/drive/folders/
          <span className="text-blue-400">FOLDER_ID</span>
        </p>
      </div>
    )}

    {selectedConfigId && gdriveFolderId && (
      <div className="bg-gray-800/50 rounded-lg overflow-hidden">
        {loadingFiles ? (
          <div className="text-center py-8">
            <SpinnerIcon size={32} className="text-blue-500 mx-auto" />
            <p className="text-gray-400 mt-2">Loading files from Google Drive...</p>
          </div>
        ) : gdriveFiles.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <FolderIcon size={32} className="mx-auto mb-2 opacity-50" />
            <p>No files found in this folder</p>
            <p className="text-xs mt-2">Make sure the folder contains images or videos</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
              <span className="text-sm text-gray-400">
                {selectedGDriveFiles.size} of {gdriveFiles.length} selected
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
              {gdriveFiles.map((file) => (
                <div
                  key={file.path}
                  role="button"
                  tabIndex={0}
                  onClick={() => onToggleFile(file.path)}
                  onKeyDown={(e) => e.key === 'Enter' && onToggleFile(file.path)}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                    selectedGDriveFiles.has(file.path)
                      ? 'bg-blue-900/30 border border-blue-500'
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
                  {selectedGDriveFiles.has(file.path) && (
                    <CheckCircleIcon size={18} className="text-blue-400 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    )}

    {(selectedCount > 0 || (selectedConfigId && hasFolderId)) && (
      <button
        type="button"
        onClick={onImport}
        disabled={isUploading}
        className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        {isUploading ? (
          <>
            <SpinnerIcon size={20} />
            Importing...
          </>
        ) : (
          <>
            <FolderIcon size={20} />
            {selectedCount > 0
              ? `Import ${selectedCount} Files from Google Drive`
              : 'Import All Files from Folder'}
          </>
        )}
      </button>
    )}
  </div>
);

export default BulkUploadGDriveBrowser;
