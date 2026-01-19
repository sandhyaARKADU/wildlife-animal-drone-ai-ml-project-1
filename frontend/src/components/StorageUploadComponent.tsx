/**
 * Unified Storage Upload Component
 * Supports uploads from Local, S3, Google Drive, Azure, and other storage providers
 */
import React, { useState, useRef, useEffect } from 'react';
import storageService from '../services/storageService';
import {
  HardDriveIcon,
  CloudIcon,
  FolderIcon,
  UploadIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SettingsIcon,
  SpinnerIcon,
  FileTextIcon,
  ImageIcon,
} from './icons/Icons';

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

type UploadSource = 'local' | 's3' | 'gdrive' | 'azure' | 'gcs';

interface StorageUploadComponentProps {
  onFileSelect?: (files: File[]) => void;
  onStorageFileSelect?: (files: StorageFile[], configId: string) => void;
  missionId?: string;
  acceptedTypes?: string[];
  multiple?: boolean;
}

// Storage source icons and config
const storageSources = [
  { id: 'local' as UploadSource, name: 'Local', icon: HardDriveIcon, color: 'from-slate-500 to-slate-700' },
  { id: 's3' as UploadSource, name: 'AWS S3', icon: CloudIcon, color: 'from-orange-500 to-orange-700' },
  { id: 'gdrive' as UploadSource, name: 'Google Drive', icon: FolderIcon, color: 'from-green-500 to-green-700' },
  { id: 'azure' as UploadSource, name: 'Azure Blob', icon: CloudIcon, color: 'from-blue-500 to-blue-700' },
  { id: 'gcs' as UploadSource, name: 'Google Cloud', icon: CloudIcon, color: 'from-red-500 to-yellow-500' },
];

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
  
  // Config form state
  const [configForm, setConfigForm] = useState({
    name: '',
    provider: 's3',
    bucket: '',
    region: 'us-east-1',
    accessKey: '',
    secretKey: '',
    containerName: '',
    connectionString: '',
    folderId: '',
  });
  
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
      console.error('Failed to load providers:', err);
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
        const importedFiles = result.imported.map((item: any) => {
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

  const handleCreateConfig = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Build config based on provider
      let config: Record<string, any> = {};
      
      if (configForm.provider === 's3') {
        config = {
          bucket: configForm.bucket,
          region: configForm.region,
          access_key: configForm.accessKey,
          secret_key: configForm.secretKey,
        };
      } else if (configForm.provider === 'azure') {
        config = {
          container_name: configForm.containerName,
          connection_string: configForm.connectionString,
        };
      } else if (configForm.provider === 'gdrive') {
        config = {
          folder_id: configForm.folderId,
        };
      } else if (configForm.provider === 'gcs') {
        config = {
          bucket: configForm.bucket,
        };
      }

      await storageService.createConfig({
        provider: configForm.provider,
        name: configForm.name,
        config,
      });

      // Reload configs and close dialog
      await loadConfigs();
      setShowConfigDialog(false);
      setConfigForm({
        name: '',
        provider: 's3',
        bucket: '',
        region: 'us-east-1',
        accessKey: '',
        secretKey: '',
        containerName: '',
        connectionString: '',
        folderId: '',
      });
    } catch (err: any) {
      setError(`Failed to create config: ${err.message}`);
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

  const getFileIcon = (mimeType?: string) => {
    if (mimeType?.startsWith('image/')) {
      return <ImageIcon size={16} className="text-blue-400" />;
    }
    return <FileTextIcon size={16} className="text-gray-400" />;
  };

  return (
    <div className="space-y-4">
      {/* Source Selection */}
      <div className="bg-gray-800/50 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Select Upload Source</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {storageSources.map((source) => {
            const IconComponent = source.icon;
            return (
              <button
                key={source.id}
                onClick={() => setUploadSource(source.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  uploadSource === source.id
                    ? `bg-gradient-to-r ${source.color} text-white shadow-lg`
                    : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                }`}
              >
                <IconComponent size={16} />
                <span className="hidden sm:inline">{source.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Local Upload */}
      {uploadSource === 'local' && (
        <div
          className={`rounded-xl p-8 border-2 border-dashed transition-all ${
            dragActive 
              ? 'border-emerald-500 bg-emerald-500/10' 
              : 'border-gray-600 bg-gray-800/30 hover:border-gray-500'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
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
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-700/50 flex items-center justify-center">
              <UploadIcon size={32} className="text-gray-400" />
            </div>
            <p className="text-white font-medium mb-2">
              Drag and drop files here, or click to browse
            </p>
            <p className="text-gray-400 text-sm mb-4">
              Supports: Images (JPG, PNG, WebP) and Videos (MP4, MOV)
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <UploadIcon size={18} />
              Browse Files
            </button>
          </div>
        </div>
      )}

      {/* Cloud Storage Selection */}
      {uploadSource !== 'local' && (
        <div className="bg-gray-800/50 rounded-xl p-4 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              {storageSources.find(s => s.id === uploadSource)?.name} Storage
            </h3>
            <button
              onClick={() => setShowConfigDialog(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <SettingsIcon size={16} />
              Add Config
            </button>
          </div>

          {configs.filter(c => c.provider === uploadSource).length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-700/50 flex items-center justify-center">
                <CloudIcon size={32} className="text-gray-500" />
              </div>
              <p className="text-gray-400 mb-4">No storage configurations found for {storageSources.find(s => s.id === uploadSource)?.name}.</p>
              <button
                onClick={() => {
                  setConfigForm(prev => ({ ...prev, provider: uploadSource }));
                  setShowConfigDialog(true);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Create Configuration
              </button>
            </div>
          ) : (
            <>
              <select
                value={selectedConfigId}
                onChange={(e) => setSelectedConfigId(e.target.value)}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">Select a configuration...</option>
                {configs
                  .filter((c) => c.provider === uploadSource)
                  .map((config) => (
                    <option key={config.id} value={config.id}>
                      {config.name}
                    </option>
                  ))}
              </select>

              {selectedConfigId && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={currentPath}
                      onChange={(e) => setCurrentPath(e.target.value)}
                      placeholder="Enter folder path (optional)"
                      className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-emerald-500 focus:outline-none text-sm"
                    />
                    <button
                      onClick={() => loadStorageFiles(selectedConfigId, currentPath)}
                      className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors text-sm"
                    >
                      Browse
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-8">
                      <SpinnerIcon size={32} className="text-emerald-500 mx-auto" />
                      <p className="text-gray-400 mt-2">Loading files...</p>
                    </div>
                  ) : storageFiles.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <FolderIcon size={32} className="mx-auto mb-2 opacity-50" />
                      <p>No files found in this location</p>
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto space-y-2 scrollbar-thin">
                      {storageFiles.map((file) => (
                        <div
                          key={file.path}
                          onClick={() => handleStorageFileToggle(file.path)}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedFiles.has(file.path)
                              ? 'bg-emerald-900/30 border-emerald-500'
                              : 'bg-gray-700/30 border-gray-600 hover:border-gray-500'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {getFileIcon(file.mime_type)}
                            <div className="flex-1 min-w-0">
                              <p className="text-white font-medium text-sm truncate">{file.name}</p>
                              <p className="text-gray-500 text-xs truncate">{file.path}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-gray-400 text-xs">{formatFileSize(file.size)}</p>
                            </div>
                            {selectedFiles.has(file.path) && (
                              <CheckCircleIcon size={20} className="text-emerald-400 flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedFiles.size > 0 && (
                    <div className="flex justify-between items-center pt-3 border-t border-gray-700">
                      <span className="text-gray-400 text-sm">
                        {selectedFiles.size} file{selectedFiles.size !== 1 ? 's' : ''} selected
                      </span>
                      <button
                        onClick={handleImportFromStorage}
                        disabled={loading}
                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
                      >
                        {loading ? <SpinnerIcon size={16} /> : <UploadIcon size={16} />}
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
        <div className="flex items-center gap-3 bg-red-900/30 border border-red-500/50 rounded-lg p-4 text-red-200 text-sm">
          <AlertCircleIcon size={20} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Configuration Dialog */}
      {showConfigDialog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <SettingsIcon size={22} className="text-emerald-400" />
                Add Storage Configuration
              </h3>
              <button
                onClick={() => setShowConfigDialog(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Provider Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Provider</label>
                <select
                  value={configForm.provider}
                  onChange={(e) => setConfigForm({ ...configForm, provider: e.target.value })}
                  className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="s3">AWS S3</option>
                  <option value="azure">Azure Blob Storage</option>
                  <option value="gdrive">Google Drive</option>
                  <option value="gcs">Google Cloud Storage</option>
                </select>
              </div>

              {/* Config Name */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Configuration Name</label>
                <input
                  type="text"
                  value={configForm.name}
                  onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                  placeholder="My S3 Bucket"
                  className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* S3 Config Fields */}
              {configForm.provider === 's3' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Bucket Name</label>
                      <input
                        type="text"
                        value={configForm.bucket}
                        onChange={(e) => setConfigForm({ ...configForm, bucket: e.target.value })}
                        placeholder="my-bucket"
                        className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Region</label>
                      <input
                        type="text"
                        value={configForm.region}
                        onChange={(e) => setConfigForm({ ...configForm, region: e.target.value })}
                        placeholder="us-east-1"
                        className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Access Key</label>
                    <input
                      type="password"
                      value={configForm.accessKey}
                      onChange={(e) => setConfigForm({ ...configForm, accessKey: e.target.value })}
                      placeholder="AKIA..."
                      className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Secret Key</label>
                    <input
                      type="password"
                      value={configForm.secretKey}
                      onChange={(e) => setConfigForm({ ...configForm, secretKey: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {/* Azure Config Fields */}
              {configForm.provider === 'azure' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Container Name</label>
                    <input
                      type="text"
                      value={configForm.containerName}
                      onChange={(e) => setConfigForm({ ...configForm, containerName: e.target.value })}
                      placeholder="my-container"
                      className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Connection String</label>
                    <textarea
                      value={configForm.connectionString}
                      onChange={(e) => setConfigForm({ ...configForm, connectionString: e.target.value })}
                      placeholder="DefaultEndpointsProtocol=https;..."
                      rows={3}
                      className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none resize-none"
                    />
                  </div>
                </>
              )}

              {/* Google Drive Config Fields */}
              {configForm.provider === 'gdrive' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Folder ID (optional)</label>
                  <input
                    type="text"
                    value={configForm.folderId}
                    onChange={(e) => setConfigForm({ ...configForm, folderId: e.target.value })}
                    placeholder="1ABC..."
                    className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave empty to access root folder</p>
                </div>
              )}

              {/* GCS Config Fields */}
              {configForm.provider === 'gcs' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Bucket Name</label>
                  <input
                    type="text"
                    value={configForm.bucket}
                    onChange={(e) => setConfigForm({ ...configForm, bucket: e.target.value })}
                    placeholder="my-gcs-bucket"
                    className="w-full bg-gray-800 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-emerald-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">Requires GOOGLE_APPLICATION_CREDENTIALS env var on server</p>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowConfigDialog(false)}
                className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateConfig}
                disabled={loading || !configForm.name}
                className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <SpinnerIcon size={18} /> : <CheckCircleIcon size={18} />}
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StorageUploadComponent;
