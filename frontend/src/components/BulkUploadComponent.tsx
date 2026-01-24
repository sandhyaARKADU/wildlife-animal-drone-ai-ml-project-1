/**
 * Bulk Upload Component
 * Supports drag-and-drop for multiple files (images + videos)
 * S3 browser with multi-select and folder selection
 * Upload queue management with progress tracking
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import batchService from '../services/batchService';
import type { UploadOptions, S3ImportOptions, GoogleDriveImportOptions } from '../services/batchService';
import storageService from '../services/storageService';
import type { StorageConfig, StorageFile } from '../services/storageService';
import {
  UploadIcon,
  CloudIcon,
  FolderIcon,
  FileTextIcon,
  ImageIcon,
  VideoIcon,
  TrashIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SpinnerIcon,
  SettingsIcon,
  RefreshIcon,
} from './icons/Icons';
import FullPageLoader from './FullPageLoader';

interface BulkUploadComponentProps {
  onJobSubmitted?: (jobId: string) => void;
  onError?: (error: string) => void;
}

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: 'image' | 'video';
  status: 'queued' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
}

type SourceType = 'local' | 's3' | 'gdrive';

const BulkUploadComponent: React.FC<BulkUploadComponentProps> = ({
  onJobSubmitted,
  onError,
}) => {
  // State
  const [sourceType, setSourceType] = useState<SourceType>('local');
  const [dragActive, setDragActive] = useState(false);
  const [fileQueue, setFileQueue] = useState<QueuedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // S3 state
  const [storageConfigs, setStorageConfigs] = useState<StorageConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');
  const [currentPath, setCurrentPath] = useState<string>('');
  const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
  const [selectedS3Files, setSelectedS3Files] = useState<Set<string>>(new Set());
  const [loadingFiles, setLoadingFiles] = useState(false);
  
  // Google Drive state
  const [selectedGDriveConfigId, setSelectedGDriveConfigId] = useState<string>('');
  const [gdriveFolderId, setGdriveFolderId] = useState<string>('');
  const [gdriveFiles, setGdriveFiles] = useState<StorageFile[]>([]);
  const [selectedGDriveFiles, setSelectedGDriveFiles] = useState<Set<string>>(new Set());
  const [loadingGDriveFiles, setLoadingGDriveFiles] = useState(false);
  
  // Options
  const [showOptions, setShowOptions] = useState(false);
  const [sensitivity, setSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
  const [frameInterval, setFrameInterval] = useState(1.0);
  const [maxFrames, setMaxFrames] = useState(30);
  const [maxFiles, setMaxFiles] = useState(100);
  const [recursive, setRecursive] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Supported file types
  const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
  const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.mov', '.avi', '.webm', '.mkv'];
  
  // Load storage configs on mount
  useEffect(() => {
    loadStorageConfigs();
  }, []);
  
  // Load files when config or path changes
  useEffect(() => {
    if (selectedConfigId && sourceType === 's3') {
      loadStorageFiles();
    }
  }, [selectedConfigId, currentPath, sourceType]);
  
  // Load Google Drive files when config or folder changes
  useEffect(() => {
    if (selectedGDriveConfigId && gdriveFolderId && sourceType === 'gdrive') {
      loadGDriveFiles();
    }
  }, [selectedGDriveConfigId, gdriveFolderId, sourceType]);
  
  const loadStorageConfigs = async () => {
    try {
      const configs = await storageService.listConfigs();
      setStorageConfigs(configs);
      // Auto-select first S3 config
      const s3Config = configs.find(c => c.provider === 's3');
      if (s3Config) {
        setSelectedConfigId(s3Config.id);
      }
      // Auto-select first Google Drive config
      const gdriveConfig = configs.find(c => c.provider === 'google_drive');
      if (gdriveConfig) {
        setSelectedGDriveConfigId(gdriveConfig.id);
      }
    } catch (err) {
      console.error('Failed to load storage configs:', err);
    }
  };
  
  const loadStorageFiles = async () => {
    if (!selectedConfigId) return;
    
    setLoadingFiles(true);
    try {
      const result = await storageService.listFiles(
        selectedConfigId,
        currentPath,
        ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'mov', 'avi', 'webm', 'mkv']
      );
      setStorageFiles(result.files);
    } catch (err: any) {
      onError?.(`Failed to load files: ${err.message}`);
    } finally {
      setLoadingFiles(false);
    }
  };
  
  const loadGDriveFiles = async () => {
    if (!selectedGDriveConfigId || !gdriveFolderId) return;
    
    setLoadingGDriveFiles(true);
    try {
      const result = await storageService.listFiles(
        selectedGDriveConfigId,
        gdriveFolderId,
        ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'mov', 'avi', 'webm', 'mkv']
      );
      setGdriveFiles(result.files);
    } catch (err: any) {
      onError?.(`Failed to load Google Drive files: ${err.message}`);
    } finally {
      setLoadingGDriveFiles(false);
    }
  };
  
  const getFileType = (file: File): 'image' | 'video' => {
    if (SUPPORTED_VIDEO_TYPES.includes(file.type) || file.name.match(/\.(mp4|mov|avi|webm|mkv)$/i)) {
      return 'video';
    }
    return 'image';
  };
  
  const isValidFile = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    return SUPPORTED_EXTENSIONS.includes(ext);
  };
  
  // Drag and drop handlers
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (sourceType !== 'local') return;
    
    const files = Array.from(e.dataTransfer.files).filter(isValidFile);
    addFilesToQueue(files);
  }, [sourceType]);
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(isValidFile);
    addFilesToQueue(files);
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const addFilesToQueue = (files: File[]) => {
    const newFiles: QueuedFile[] = files.map(file => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      name: file.name,
      size: file.size,
      type: getFileType(file),
      status: 'queued',
      progress: 0,
    }));
    
    setFileQueue(prev => [...prev, ...newFiles]);
  };
  
  const removeFromQueue = (id: string) => {
    setFileQueue(prev => prev.filter(f => f.id !== id));
  };
  
  const clearQueue = () => {
    setFileQueue([]);
  };
  
  const toggleS3FileSelection = (path: string) => {
    setSelectedS3Files(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };
  
  const selectAllS3Files = () => {
    setSelectedS3Files(new Set(storageFiles.map(f => f.path)));
  };
  
  const clearS3Selection = () => {
    setSelectedS3Files(new Set());
  };
  
  // Google Drive file selection helpers
  const toggleGDriveFileSelection = (path: string) => {
    setSelectedGDriveFiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };
  
  const selectAllGDriveFiles = () => {
    setSelectedGDriveFiles(new Set(gdriveFiles.map(f => f.path)));
  };
  
  const clearGDriveSelection = () => {
    setSelectedGDriveFiles(new Set());
  };
  
  // Submit handlers
  const handleLocalUpload = async () => {
    if (fileQueue.length === 0) {
      onError?.('Please select files to upload');
      return;
    }
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const files = fileQueue.map(qf => qf.file);
      const options: UploadOptions = {
        sensitivity,
        frameInterval,
        maxFrames,
      };
      
      // Update all files to uploading status
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'uploading' as const })));
      
      const result = await batchService.submitBatchUpload(files, options);
      
      // Update all files to done
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'done' as const, progress: 100 })));
      setUploadProgress(100);
      
      onJobSubmitted?.(result.job_id);
      
      // Clear queue after short delay
      setTimeout(() => {
        setFileQueue([]);
        setUploadProgress(0);
      }, 1000);
      
    } catch (err: any) {
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'error' as const, error: err.message })));
      onError?.(err.message);
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleS3Import = async () => {
    if (selectedS3Files.size === 0) {
      onError?.('Please select files to import');
      return;
    }
    
    if (!selectedConfigId) {
      onError?.('Please select a storage configuration');
      return;
    }
    
    setIsUploading(true);
    
    try {
      const options: S3ImportOptions = {
        storageConfigId: selectedConfigId,
        paths: Array.from(selectedS3Files),
        sensitivity,
        frameInterval,
        maxFrames,
        maxFiles,
        recursive,
      };
      
      const result = await batchService.submitS3Import(options);
      
      onJobSubmitted?.(result.job_id);
      
      // Clear selection
      setSelectedS3Files(new Set());
      
    } catch (err: any) {
      onError?.(err.message);
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleGDriveImport = async () => {
    if (selectedGDriveFiles.size === 0 && !gdriveFolderId) {
      onError?.('Please enter a folder ID or select files to import');
      return;
    }
    
    if (!selectedGDriveConfigId) {
      onError?.('Please select a Google Drive configuration');
      return;
    }
    
    setIsUploading(true);
    
    try {
      const options: GoogleDriveImportOptions = {
        storageConfigId: selectedGDriveConfigId,
        folderId: gdriveFolderId,
        sensitivity,
        frameInterval,
        maxFrames,
        maxFiles,
        recursive,
      };
      
      const result = await batchService.submitGoogleDriveImport(options);
      
      onJobSubmitted?.(result.job_id);
      
      // Clear selection
      setSelectedGDriveFiles(new Set());
      
    } catch (err: any) {
      onError?.(err.message);
    } finally {
      setIsUploading(false);
    }
  };
  
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };
  
  const getFileIcon = (type: 'image' | 'video' | string) => {
    if (type === 'video' || type?.startsWith('video/')) {
      return <VideoIcon size={18} className="text-purple-400" />;
    }
    return <ImageIcon size={18} className="text-blue-400" />;
  };
  
  const imageCount = fileQueue.filter(f => f.type === 'image').length;
  const videoCount = fileQueue.filter(f => f.type === 'video').length;
  const totalSize = fileQueue.reduce((sum, f) => sum + f.size, 0);
  
  return (
    <div className="space-y-4">
      {/* Full Page Loader for Batch Processing */}
      <FullPageLoader
        isVisible={isUploading}
        title={
          sourceType === 's3' ? 'Importing from S3...' 
          : sourceType === 'gdrive' ? 'Importing from Google Drive...'
          : 'Uploading & Analyzing...'
        }
        subtitle={
          sourceType === 's3'
            ? 'Importing files from AWS S3 and starting analysis.'
            : sourceType === 'gdrive'
            ? 'Importing files from Google Drive and starting analysis.'
            : 'Uploading your files and starting batch analysis.'
        }
        progress={uploadProgress}
        totalCount={
          sourceType === 's3' ? selectedS3Files.size 
          : sourceType === 'gdrive' ? selectedGDriveFiles.size || 1
          : fileQueue.length
        }
        mode="batch"
      />

      {/* Source Type Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setSourceType('local')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 'local'
              ? 'bg-emerald-600 text-white'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <UploadIcon size={20} />
          Local Upload
        </button>
        <button
          onClick={() => setSourceType('s3')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 's3'
              ? 'bg-orange-600 text-white'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <CloudIcon size={20} />
          AWS S3
        </button>
        <button
          onClick={() => setSourceType('gdrive')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 'gdrive'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <FolderIcon size={20} />
          Google Drive
        </button>
      </div>
      
      {/* Options Toggle */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowOptions(!showOptions)}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <SettingsIcon size={16} />
          {showOptions ? 'Hide Options' : 'Show Options'}
        </button>
      </div>
      
      {/* Options Panel */}
      {showOptions && (
        <div className="bg-gray-800/50 rounded-lg p-4 space-y-4">
          <h4 className="text-sm font-semibold text-gray-300">Analysis Options</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Sensitivity</label>
              <select
                value={sensitivity}
                onChange={(e) => setSensitivity(e.target.value as any)}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs text-gray-400 mb-1">Frame Interval (sec)</label>
              <input
                type="number"
                value={frameInterval}
                onChange={(e) => setFrameInterval(parseFloat(e.target.value) || 1.0)}
                min="0.1"
                max="10"
                step="0.1"
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            
            <div>
              <label className="block text-xs text-gray-400 mb-1">Max Frames/Video</label>
              <input
                type="number"
                value={maxFrames}
                onChange={(e) => setMaxFrames(parseInt(e.target.value) || 30)}
                min="1"
                max="100"
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            
            {(sourceType === 's3' || sourceType === 'gdrive') && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Max Files</label>
                <input
                  type="number"
                  value={maxFiles}
                  onChange={(e) => setMaxFiles(parseInt(e.target.value) || 100)}
                  min="1"
                  max="1000"
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}
          </div>
          
          {(sourceType === 's3' || sourceType === 'gdrive') && (
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={recursive}
                onChange={(e) => setRecursive(e.target.checked)}
                className="rounded border-gray-600 text-emerald-500 focus:ring-emerald-500"
              />
              Import folders recursively
            </label>
          )}
        </div>
      )}
      
      {/* Local Upload Area */}
      {sourceType === 'local' && (
        <div className="space-y-4">
          {/* Dropzone */}
          <div
            className={`relative rounded-xl p-8 border-2 border-dashed transition-all ${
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
              multiple
              accept={SUPPORTED_EXTENSIONS.join(',')}
              onChange={handleFileSelect}
              className="hidden"
            />
            
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-700/50 flex items-center justify-center">
                <UploadIcon size={32} className="text-gray-400" />
              </div>
              <p className="text-white font-medium mb-2">
                Drag and drop files here
              </p>
              <p className="text-gray-400 text-sm mb-4">
                Supports: JPG, PNG, WebP, GIF, MP4, MOV, AVI, WebM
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
          
          {/* File Queue */}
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
                  onClick={clearQueue}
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
                    {qf.status === 'uploading' && (
                      <SpinnerIcon size={18} className="text-blue-400" />
                    )}
                    {qf.status === 'done' && (
                      <CheckCircleIcon size={18} className="text-emerald-400" />
                    )}
                    {qf.status === 'error' && (
                      <AlertCircleIcon size={18} className="text-red-400" />
                    )}
                    {qf.status === 'queued' && (
                      <button
                        onClick={() => removeFromQueue(qf.id)}
                        className="text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <TrashIcon size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              
              {/* Upload Button */}
              <button
                onClick={handleLocalUpload}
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
      )}
      
      {/* S3 Browser */}
      {sourceType === 's3' && (
        <div className="space-y-4">
          {/* Config Selector */}
          <div className="flex gap-2">
            <select
              value={selectedConfigId}
              onChange={(e) => {
                setSelectedConfigId(e.target.value);
                setCurrentPath('');
                setSelectedS3Files(new Set());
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
              onClick={loadStorageFiles}
              disabled={!selectedConfigId || loadingFiles}
              className="px-4 py-2.5 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white rounded-lg transition-colors"
            >
              {loadingFiles ? <SpinnerIcon size={20} /> : <RefreshIcon size={20} />}
            </button>
          </div>
          
          {/* Path Input */}
          {selectedConfigId && (
            <div className="flex gap-2">
              <input
                type="text"
                value={currentPath}
                onChange={(e) => setCurrentPath(e.target.value)}
                placeholder="Enter folder path (e.g., images/wildlife/)"
                className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-orange-500 focus:outline-none text-sm"
              />
              <button
                onClick={() => loadStorageFiles()}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors text-sm"
              >
                Browse
              </button>
            </div>
          )}
          
          {/* File List */}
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
                  {/* Selection Controls */}
                  <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
                    <span className="text-sm text-gray-400">
                      {selectedS3Files.size} of {storageFiles.length} selected
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={selectAllS3Files}
                        className="text-xs text-blue-400 hover:text-blue-300"
                      >
                        Select All
                      </button>
                      <button
                        onClick={clearS3Selection}
                        className="text-xs text-gray-400 hover:text-gray-300"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  
                  {/* File Grid */}
                  <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                    {storageFiles.map((file) => (
                      <div
                        key={file.path}
                        onClick={() => toggleS3FileSelection(file.path)}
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
          
          {/* Import Button */}
          {selectedS3Files.size > 0 && (
            <button
              onClick={handleS3Import}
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
      )}
      
      {/* Google Drive Browser */}
      {sourceType === 'gdrive' && (
        <div className="space-y-4">
          {/* Config Selector */}
          <div className="flex gap-2">
            <select
              value={selectedGDriveConfigId}
              onChange={(e) => {
                setSelectedGDriveConfigId(e.target.value);
                setGdriveFolderId('');
                setGdriveFiles([]);
                setSelectedGDriveFiles(new Set());
              }}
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
              onClick={loadGDriveFiles}
              disabled={!selectedGDriveConfigId || !gdriveFolderId || loadingGDriveFiles}
              className="px-4 py-2.5 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white rounded-lg transition-colors"
            >
              {loadingGDriveFiles ? <SpinnerIcon size={20} /> : <RefreshIcon size={20} />}
            </button>
          </div>
          
          {/* Folder ID Input */}
          {selectedGDriveConfigId && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={gdriveFolderId}
                  onChange={(e) => setGdriveFolderId(e.target.value)}
                  placeholder="Enter Google Drive Folder ID"
                  className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
                />
                <button
                  onClick={() => loadGDriveFiles()}
                  disabled={!gdriveFolderId}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white rounded-lg transition-colors text-sm"
                >
                  Browse
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Find the folder ID in Google Drive URL: drive.google.com/drive/folders/<span className="text-blue-400">FOLDER_ID</span>
              </p>
            </div>
          )}
          
          {/* File List */}
          {selectedGDriveConfigId && gdriveFolderId && (
            <div className="bg-gray-800/50 rounded-lg overflow-hidden">
              {loadingGDriveFiles ? (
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
                  {/* Selection Controls */}
                  <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
                    <span className="text-sm text-gray-400">
                      {selectedGDriveFiles.size} of {gdriveFiles.length} selected
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={selectAllGDriveFiles}
                        className="text-xs text-blue-400 hover:text-blue-300"
                      >
                        Select All
                      </button>
                      <button
                        onClick={clearGDriveSelection}
                        className="text-xs text-gray-400 hover:text-gray-300"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  
                  {/* File Grid */}
                  <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                    {gdriveFiles.map((file) => (
                      <div
                        key={file.path}
                        onClick={() => toggleGDriveFileSelection(file.path)}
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
          
          {/* Import Button */}
          {(selectedGDriveFiles.size > 0 || (selectedGDriveConfigId && gdriveFolderId)) && (
            <button
              onClick={handleGDriveImport}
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
                  {selectedGDriveFiles.size > 0 
                    ? `Import ${selectedGDriveFiles.size} Files from Google Drive`
                    : 'Import All Files from Folder'
                  }
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default BulkUploadComponent;
