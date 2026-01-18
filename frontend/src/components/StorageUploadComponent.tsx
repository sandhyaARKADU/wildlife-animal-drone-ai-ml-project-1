/**
 * Unified Storage Upload Component
 * Supports uploads from Local, S3, Google Drive, Azure, and other storage providers
 */
import React, { useState, useRef, useEffect } from 'react';
import storageService from '../services/storageService';

// Type definitions
interface StorageProvider {
  id: string;
  name: string;
  description: string;
  requires_auth: boolean;
  config_fields: string[];
}

interface StorageConfig {
  id: string;
  user_id: string;
  provider: string;
  name: string;
  is_active: boolean;
  last_synced?: string;
  created_at: string;
  updated_at: string;
  config?: Record<string, any>;
}

interface StorageFile {
  name: string;
  path: string;
  size: number;
  mime_type?: string;
  modified_at?: string;
  metadata?: Record<string, any>;
}

type UploadSource = 'local' | 's3' | 'gdrive' | 'azure' | 'storage';

interface StorageUploadComponentProps {
  onFileSelect?: (files: File[]) => void;
  onStorageFileSelect?: (files: StorageFile[], configId: string) => void;
  missionId?: string;
  acceptedTypes?: string[];
  multiple?: boolean;
}

const StorageUploadComponent: React.FC<StorageUploadComponentProps> = ({
  onFileSelect,
  onStorageFileSelect,
  missionId,
  acceptedTypes = ['image/*', 'video/*'],
  multiple = true,
}) => {
  const [uploadSource, setUploadSource] = useState<UploadSource>('local');
  const [providers, setProviders] = useState<StorageProvider[]>([]);
  const [configs, setConfigs] = useState<StorageConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');
  const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    loadProviders();
    loadConfigs();
  }, []);

  useEffect(() => {
    if (selectedConfigId && uploadSource !== 'local') {
      loadStorageFiles(selectedConfigId, currentPath);
    }
  }, [selectedConfigId, currentPath, uploadSource]);

  const loadProviders = async () => {
    try {
      const providerList = await storageService.getProviders();
      setProviders(providerList);
    } catch (err: any) {
      setError(`Failed to load providers: ${err.message}`);
    }
  };

  const loadConfigs = async () => {
    try {
      const configList = await storageService.listConfigs();
      setConfigs(configList);
      if (configList.length > 0 && !selectedConfigId) {
        setSelectedConfigId(configList[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load configs:', err);
    }
  };

  const loadStorageFiles = async (configId: string, path: string = '') => {
    setLoading(true);
    setError(null);
    try {
      const result = await storageService.listFiles(configId, path, ['jpg', 'jpeg', 'png', 'mp4', 'mov', 'webm']);
      setStorageFiles(result.files);
    } catch (err: any) {
      setError(`Failed to load files: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLocalFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0 && onFileSelect) {
      onFileSelect(files);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (uploadSource === 'local') {
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0 && onFileSelect) {
        onFileSelect(files);
      }
    }
  };

  const handleStorageFileToggle = (filePath: string) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filePath)) {
      newSelected.delete(filePath);
    } else {
      if (!multiple && newSelected.size > 0) {
        newSelected.clear();
      }
      newSelected.add(filePath);
    }
    setSelectedFiles(newSelected);
  };

  const handleImportFromStorage = async () => {
    if (selectedFiles.size === 0 || !selectedConfigId) {
      setError('Please select files to import');
      return;
    }

    if (!missionId) {
      setError('Mission ID is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const filePaths = Array.from(selectedFiles);
      const result = await storageService.importFiles(selectedConfigId, filePaths, missionId);
      
      if (result.total_errors > 0) {
        setError(`Imported ${result.total_imported} files, ${result.total_errors} errors`);
      }

      if (onStorageFileSelect && result.imported.length > 0) {
        const importedFiles = result.imported.map((item) => {
          const file = storageFiles.find((f) => f.path === item.path);
          return file || {
            name: item.name,
            path: item.path,
            size: item.size,
            mime_type: 'application/octet-stream',
          };
        });
        onStorageFileSelect(importedFiles, selectedConfigId);
      }

      setSelectedFiles(new Set());
    } catch (err: any) {
      setError(`Failed to import files: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* Source Selection */}
      <div className="glass-panel rounded-xl p-4">
        <h3 className="text-lg font-bold text-white mb-4">Select Upload Source</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <button
            onClick={() => setUploadSource('local')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              uploadSource === 'local'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            💾 Local
          </button>
          <button
            onClick={() => setUploadSource('s3')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              uploadSource === 's3'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            ☁️ S3
          </button>
          <button
            onClick={() => setUploadSource('gdrive')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              uploadSource === 'gdrive'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            📁 Drive
          </button>
          <button
            onClick={() => setUploadSource('azure')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              uploadSource === 'azure'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            🔷 Azure
          </button>
          <button
            onClick={() => setUploadSource('storage')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              uploadSource === 'storage'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            ⚙️ Config
          </button>
        </div>
      </div>

      {/* Local Upload */}
      {uploadSource === 'local' && (
        <div
          className="glass-panel rounded-xl p-6 border-2 border-dashed transition-colors"
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          style={{
            borderColor: dragActive ? '#10b981' : '#374151',
            backgroundColor: dragActive ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptedTypes.join(',')}
            multiple={multiple}
            onChange={handleLocalFileSelect}
            className="hidden"
          />
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-white font-medium mb-2">
              Drag and drop files here, or click to browse
            </p>
            <p className="text-gray-400 text-sm mb-4">
              Supports: {acceptedTypes.join(', ')}
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors"
            >
              Browse Files
            </button>
          </div>
        </div>
      )}

      {/* Storage Provider Selection */}
      {uploadSource !== 'local' && (
        <div className="glass-panel rounded-xl p-4 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">
              {uploadSource === 's3' && 'AWS S3'}
              {uploadSource === 'gdrive' && 'Google Drive'}
              {uploadSource === 'azure' && 'Azure Blob Storage'}
              {uploadSource === 'storage' && 'Configured Storage'}
            </h3>
            <button
              onClick={() => setShowConfigDialog(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              + Add Config
            </button>
          </div>

          {configs.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p>No storage configurations found.</p>
              <button
                onClick={() => setShowConfigDialog(true)}
                className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Create Configuration
              </button>
            </div>
          ) : (
            <>
              <select
                value={selectedConfigId}
                onChange={(e) => setSelectedConfigId(e.target.value)}
                className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-emerald-500 focus:outline-none"
              >
                {configs
                  .filter((c) => c.provider === uploadSource || uploadSource === 'storage')
                  .map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name} ({config.provider})
                    </option>
                  ))}
              </select>

              {selectedConfigId && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <span>Path:</span>
                    <input
                      type="text"
                      value={currentPath}
                      onChange={(e) => setCurrentPath(e.target.value)}
                      placeholder="Enter path/folder"
                      className="flex-1 bg-gray-800 text-white rounded px-3 py-1 border border-gray-700 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      onClick={() => loadStorageFiles(selectedConfigId, currentPath)}
                      className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                    >
                      Load
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-8 text-gray-400">Loading files...</div>
                  ) : storageFiles.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">No files found</div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto space-y-2">
                      {storageFiles.map((file) => (
                        <div
                          key={file.path}
                          onClick={() => handleStorageFileToggle(file.path)}
                          className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedFiles.has(file.path)
                              ? 'bg-emerald-900/30 border-emerald-500'
                              : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-white font-medium">{file.name}</p>
                              <p className="text-gray-400 text-xs">{file.path}</p>
                              <p className="text-gray-500 text-xs mt-1">
                                {formatFileSize(file.size)} • {file.mime_type || 'Unknown type'}
                              </p>
                            </div>
                            {selectedFiles.has(file.path) && (
                              <span className="text-emerald-400 text-xl">✓</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedFiles.size > 0 && (
                    <div className="flex justify-between items-center pt-4 border-t border-gray-700">
                      <span className="text-gray-400 text-sm">
                        {selectedFiles.size} file{selectedFiles.size !== 1 ? 's' : ''} selected
                      </span>
                      <button
                        onClick={handleImportFromStorage}
                        disabled={loading}
                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors"
                      >
                        Import Selected
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-900/30 border border-red-500 rounded-lg p-4 text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* Configuration Dialog - Placeholder */}
      {showConfigDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass-panel rounded-xl p-6 max-w-2xl w-full mx-4">
            <h3 className="text-xl font-bold text-white mb-4">Add Storage Configuration</h3>
            <p className="text-gray-400 mb-4">
              Storage configuration dialog will be implemented in the next step.
            </p>
            <button
              onClick={() => setShowConfigDialog(false)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StorageUploadComponent;
