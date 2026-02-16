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
import type { StorageFile } from '../services/storageService';
import { UploadIcon, CloudIcon, FolderIcon } from './icons/Icons';
import FullPageLoader from './FullPageLoader';
import BulkUploadOptionsPanel from './bulkUpload/BulkUploadOptionsPanel';
import BulkUploadLocalDropzone from './bulkUpload/BulkUploadLocalDropzone';
import BulkUploadS3Browser from './bulkUpload/BulkUploadS3Browser';
import BulkUploadGDriveBrowser from './bulkUpload/BulkUploadGDriveBrowser';
import type { QueuedFile } from './bulkUpload/types';
import { SUPPORTED_EXTENSIONS } from './bulkUpload/types';
import { useStorageConfigs } from '../api/hooks';

interface BulkUploadComponentProps {
  onJobSubmitted?: (jobId: string) => void;
  onError?: (error: string) => void;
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
  
  // S3 state (config list from React Query; selection is local)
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

  const { data: storageConfigs = [] } = useStorageConfigs();

  // Auto-select first S3 and GDrive config when configs load
  useEffect(() => {
    if (storageConfigs.length === 0) return;
    const s3Config = storageConfigs.find((c) => c.provider === 's3');
    if (s3Config && !selectedConfigId) setSelectedConfigId(s3Config.id);
    const gdriveConfig = storageConfigs.find((c) => c.provider === 'google_drive');
    if (gdriveConfig && !selectedGDriveConfigId) setSelectedGDriveConfigId(gdriveConfig.id);
  }, [storageConfigs, selectedConfigId, selectedGDriveConfigId]);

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
    } catch (err: unknown) {
      onError?.(`Failed to load files: ${err instanceof Error ? err.message : 'Unknown error'}`);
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
    } catch (err: unknown) {
      onError?.(`Failed to load Google Drive files: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoadingGDriveFiles(false);
    }
  };
  
  const getFileType = (file: File): 'image' | 'video' => {
    if (file.type.startsWith('video/') || /\.(mp4|mov|avi|webm|mkv)$/i.test(file.name)) {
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
      
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'error' as const, error: message })));
      onError?.(message);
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
      
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'S3 import failed');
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
      
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Google Drive import failed');
    } finally {
      setIsUploading(false);
    }
  };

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
      
      <BulkUploadOptionsPanel
        showOptions={showOptions}
        onToggle={() => setShowOptions(!showOptions)}
        sensitivity={sensitivity}
        onSensitivityChange={(v) => setSensitivity(v)}
        frameInterval={frameInterval}
        onFrameIntervalChange={setFrameInterval}
        maxFrames={maxFrames}
        onMaxFramesChange={setMaxFrames}
        maxFiles={maxFiles}
        onMaxFilesChange={setMaxFiles}
        recursive={recursive}
        onRecursiveChange={setRecursive}
        sourceType={sourceType}
      />

      {sourceType === 'local' && (
        <BulkUploadLocalDropzone
          fileInputRef={fileInputRef}
          fileQueue={fileQueue}
          dragActive={dragActive}
          onDrag={handleDrag}
          onDrop={handleDrop}
          onFileSelect={handleFileSelect}
          onRemoveFromQueue={removeFromQueue}
          onClearQueue={clearQueue}
          onStartUpload={handleLocalUpload}
          isUploading={isUploading}
          supportedExtensions={SUPPORTED_EXTENSIONS}
        />
      )}

      {sourceType === 's3' && (
        <BulkUploadS3Browser
          storageConfigs={storageConfigs}
          selectedConfigId={selectedConfigId}
          onConfigChange={(id) => {
            setSelectedConfigId(id);
            setCurrentPath('');
            setSelectedS3Files(new Set());
          }}
          currentPath={currentPath}
          onPathChange={setCurrentPath}
          storageFiles={storageFiles}
          loadingFiles={loadingFiles}
          selectedS3Files={selectedS3Files}
          onToggleFile={toggleS3FileSelection}
          onSelectAll={selectAllS3Files}
          onClearSelection={clearS3Selection}
          onLoadFiles={loadStorageFiles}
          onImport={handleS3Import}
          isUploading={isUploading}
        />
      )}

      {sourceType === 'gdrive' && (
        <BulkUploadGDriveBrowser
          storageConfigs={storageConfigs}
          selectedConfigId={selectedGDriveConfigId}
          onConfigChange={(id) => {
            setSelectedGDriveConfigId(id);
            setGdriveFolderId('');
            setGdriveFiles([]);
            setSelectedGDriveFiles(new Set());
          }}
          gdriveFolderId={gdriveFolderId}
          onFolderIdChange={setGdriveFolderId}
          gdriveFiles={gdriveFiles}
          loadingFiles={loadingGDriveFiles}
          selectedGDriveFiles={selectedGDriveFiles}
          onToggleFile={toggleGDriveFileSelection}
          onSelectAll={selectAllGDriveFiles}
          onClearSelection={clearGDriveSelection}
          onLoadFiles={loadGDriveFiles}
          onImport={handleGDriveImport}
          isUploading={isUploading}
          selectedCount={selectedGDriveFiles.size}
          hasFolderId={!!gdriveFolderId}
        />
      )}
    </div>
  );
};

export default BulkUploadComponent;
