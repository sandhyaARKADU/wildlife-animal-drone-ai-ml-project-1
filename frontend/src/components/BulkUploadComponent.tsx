import React, { useState, useRef, useCallback, useEffect } from 'react';
import batchService from '../services/batchService';
import type { UploadOptions, S3ImportOptions, GoogleDriveImportOptions, AzureImportOptions } from '../services/batchService';
import storageService from '../services/storageService';
import type { StorageFile } from '../services/storageService';
import { UploadIcon, CloudIcon, FolderIcon, HardDriveIcon } from './icons/Icons';
import FullPageLoader from './FullPageLoader';
import BulkUploadOptionsPanel from './bulkUpload/BulkUploadOptionsPanel';
import BulkUploadLocalDropzone from './bulkUpload/BulkUploadLocalDropzone';
import BulkUploadS3Browser from './bulkUpload/BulkUploadS3Browser';
import BulkUploadGDriveBrowser from './bulkUpload/BulkUploadGDriveBrowser';
import BulkUploadAzureBrowser from './bulkUpload/BulkUploadAzureBrowser';
import type { QueuedFile } from './bulkUpload/types';
import { SUPPORTED_EXTENSIONS } from './bulkUpload/types';
import { useStorageConfigs } from '../api/hooks';

interface BulkUploadComponentProps {
  onJobSubmitted?: (jobId: string) => void;
  onError?: (error: string) => void;
}

type SourceType = 'local' | 's3' | 'gdrive' | 'azure';

const MEDIA_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'mov', 'avi', 'webm', 'mkv'];

const BulkUploadComponent: React.FC<BulkUploadComponentProps> = ({
  onJobSubmitted,
  onError,
}) => {
  const [sourceType, setSourceType] = useState<SourceType>('local');
  const [dragActive, setDragActive] = useState(false);
  const [fileQueue, setFileQueue] = useState<QueuedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // S3 state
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

  // Azure state
  const [selectedAzureConfigId, setSelectedAzureConfigId] = useState<string>('');
  const [azurePath, setAzurePath] = useState<string>('');
  const [azureFiles, setAzureFiles] = useState<StorageFile[]>([]);
  const [selectedAzureFiles, setSelectedAzureFiles] = useState<Set<string>>(new Set());
  const [loadingAzureFiles, setLoadingAzureFiles] = useState(false);

  // Options
  const [showOptions, setShowOptions] = useState(false);
  const [sensitivity, setSensitivity] = useState<'low' | 'medium' | 'high'>('medium');
  const [frameInterval, setFrameInterval] = useState(1.0);
  const [maxFrames, setMaxFrames] = useState(30);
  const [maxFiles, setMaxFiles] = useState(100);
  const [recursive, setRecursive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: storageConfigs = [] } = useStorageConfigs();

  // Auto-select first config per provider when configs load
  useEffect(() => {
    if (storageConfigs.length === 0) return;
    const s3Config = storageConfigs.find((c) => c.provider === 's3');
    if (s3Config && !selectedConfigId) setSelectedConfigId(s3Config.id);
    const gdriveConfig = storageConfigs.find((c) => c.provider === 'google_drive');
    if (gdriveConfig && !selectedGDriveConfigId) setSelectedGDriveConfigId(gdriveConfig.id);
    const azureConfig = storageConfigs.find((c) => c.provider === 'azure');
    if (azureConfig && !selectedAzureConfigId) setSelectedAzureConfigId(azureConfig.id);
  }, [storageConfigs, selectedConfigId, selectedGDriveConfigId, selectedAzureConfigId]);

  // Load files when config or path changes
  useEffect(() => {
    if (selectedConfigId && sourceType === 's3') loadStorageFiles();
  }, [selectedConfigId, currentPath, sourceType]);

  useEffect(() => {
    if (selectedGDriveConfigId && gdriveFolderId && sourceType === 'gdrive') loadGDriveFiles();
  }, [selectedGDriveConfigId, gdriveFolderId, sourceType]);

  useEffect(() => {
    if (selectedAzureConfigId && sourceType === 'azure') loadAzureFiles();
  }, [selectedAzureConfigId, azurePath, sourceType]);

  const loadStorageFiles = async () => {
    if (!selectedConfigId) return;
    setLoadingFiles(true);
    try {
      const result = await storageService.listFiles(selectedConfigId, currentPath, MEDIA_EXTENSIONS);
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
      const result = await storageService.listFiles(selectedGDriveConfigId, gdriveFolderId, MEDIA_EXTENSIONS);
      setGdriveFiles(result.files);
    } catch (err: unknown) {
      onError?.(`Failed to load Google Drive files: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoadingGDriveFiles(false);
    }
  };

  const loadAzureFiles = async () => {
    if (!selectedAzureConfigId) return;
    setLoadingAzureFiles(true);
    try {
      const result = await storageService.listFiles(selectedAzureConfigId, azurePath, MEDIA_EXTENSIONS);
      setAzureFiles(result.files);
    } catch (err: unknown) {
      onError?.(`Failed to load Azure files: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoadingAzureFiles(false);
    }
  };

  const getFileType = (file: File): 'image' | 'video' => {
    if (file.type.startsWith('video/') || /\.(mp4|mov|avi|webm|mkv)$/i.test(file.name)) return 'video';
    return 'image';
  };

  const isValidFile = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    return SUPPORTED_EXTENSIONS.includes(ext);
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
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
    if (fileInputRef.current) fileInputRef.current.value = '';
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

  const removeFromQueue = (id: string) => setFileQueue(prev => prev.filter(f => f.id !== id));
  const clearQueue = () => setFileQueue([]);

  // S3 selection helpers
  const toggleS3FileSelection = (path: string) => {
    setSelectedS3Files(prev => { const n = new Set(prev); n.has(path) ? n.delete(path) : n.add(path); return n; });
  };
  const selectAllS3Files = () => setSelectedS3Files(new Set(storageFiles.map(f => f.path)));
  const clearS3Selection = () => setSelectedS3Files(new Set());

  // GDrive selection helpers
  const toggleGDriveFileSelection = (path: string) => {
    setSelectedGDriveFiles(prev => { const n = new Set(prev); n.has(path) ? n.delete(path) : n.add(path); return n; });
  };
  const selectAllGDriveFiles = () => setSelectedGDriveFiles(new Set(gdriveFiles.map(f => f.path)));
  const clearGDriveSelection = () => setSelectedGDriveFiles(new Set());

  // Azure selection helpers
  const toggleAzureFileSelection = (path: string) => {
    setSelectedAzureFiles(prev => { const n = new Set(prev); n.has(path) ? n.delete(path) : n.add(path); return n; });
  };
  const selectAllAzureFiles = () => setSelectedAzureFiles(new Set(azureFiles.map(f => f.path)));
  const clearAzureSelection = () => setSelectedAzureFiles(new Set());

  // Submit handlers
  const handleLocalUpload = async () => {
    if (fileQueue.length === 0) { onError?.('Please select files to upload'); return; }
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const files = fileQueue.map(qf => qf.file);
      const options: UploadOptions = { sensitivity, frameInterval, maxFrames };
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'uploading' as const })));
      const result = await batchService.submitBatchUpload(files, options);
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'done' as const, progress: 100 })));
      setUploadProgress(100);
      onJobSubmitted?.(result.job_id);
      setTimeout(() => { setFileQueue([]); setUploadProgress(0); }, 1000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      setFileQueue(prev => prev.map(f => ({ ...f, status: 'error' as const, error: message })));
      onError?.(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleS3Import = async () => {
    if (selectedS3Files.size === 0) { onError?.('Please select files to import'); return; }
    if (!selectedConfigId) { onError?.('Please select a storage configuration'); return; }
    setIsUploading(true);
    try {
      const options: S3ImportOptions = {
        storageConfigId: selectedConfigId, paths: Array.from(selectedS3Files),
        sensitivity, frameInterval, maxFrames, maxFiles, recursive,
      };
      const result = await batchService.submitS3Import(options);
      onJobSubmitted?.(result.job_id);
      setSelectedS3Files(new Set());
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'S3 import failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleS3SyncAndAnalyze = async () => {
    if (!selectedConfigId) { onError?.('Please select a storage configuration'); return; }
    setIsUploading(true);
    try {
      const options: S3ImportOptions = {
        storageConfigId: selectedConfigId, paths: [currentPath || ''],
        sensitivity, frameInterval, maxFrames, maxFiles, recursive: true,
      };
      const result = await batchService.submitS3Import(options);
      onJobSubmitted?.(result.job_id);
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'S3 sync failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGDriveImport = async () => {
    if (selectedGDriveFiles.size === 0 && !gdriveFolderId) { onError?.('Please enter a folder ID or select files'); return; }
    if (!selectedGDriveConfigId) { onError?.('Please select a Google Drive configuration'); return; }
    setIsUploading(true);
    try {
      const options: GoogleDriveImportOptions = {
        storageConfigId: selectedGDriveConfigId, folderId: gdriveFolderId,
        sensitivity, frameInterval, maxFrames, maxFiles, recursive,
      };
      const result = await batchService.submitGoogleDriveImport(options);
      onJobSubmitted?.(result.job_id);
      setSelectedGDriveFiles(new Set());
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Google Drive import failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGDriveSyncAndAnalyze = async () => {
    if (!selectedGDriveConfigId || !gdriveFolderId) { onError?.('Please select a config and enter a folder ID'); return; }
    setIsUploading(true);
    try {
      const options: GoogleDriveImportOptions = {
        storageConfigId: selectedGDriveConfigId, folderId: gdriveFolderId,
        sensitivity, frameInterval, maxFrames, maxFiles, recursive: true,
      };
      const result = await batchService.submitGoogleDriveImport(options);
      onJobSubmitted?.(result.job_id);
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Google Drive sync failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAzureImport = async () => {
    if (selectedAzureFiles.size === 0) { onError?.('Please select files to import'); return; }
    if (!selectedAzureConfigId) { onError?.('Please select an Azure configuration'); return; }
    setIsUploading(true);
    try {
      const options: AzureImportOptions = {
        storageConfigId: selectedAzureConfigId, paths: Array.from(selectedAzureFiles),
        sensitivity, frameInterval, maxFrames, maxFiles, recursive,
      };
      const result = await batchService.submitAzureImport(options);
      onJobSubmitted?.(result.job_id);
      setSelectedAzureFiles(new Set());
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Azure import failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAzureSyncAndAnalyze = async () => {
    if (!selectedAzureConfigId) { onError?.('Please select an Azure configuration'); return; }
    setIsUploading(true);
    try {
      const options: AzureImportOptions = {
        storageConfigId: selectedAzureConfigId, paths: [azurePath || ''],
        sensitivity, frameInterval, maxFrames, maxFiles, recursive: true,
      };
      const result = await batchService.submitAzureImport(options);
      onJobSubmitted?.(result.job_id);
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Azure sync failed');
    } finally {
      setIsUploading(false);
    }
  };

  const getLoaderTitle = () => {
    switch (sourceType) {
      case 's3': return 'Importing from S3...';
      case 'gdrive': return 'Importing from Google Drive...';
      case 'azure': return 'Importing from Azure...';
      default: return 'Uploading & Analyzing...';
    }
  };

  const getLoaderSubtitle = () => {
    switch (sourceType) {
      case 's3': return 'Importing files from AWS S3 and starting analysis.';
      case 'gdrive': return 'Importing files from Google Drive and starting analysis.';
      case 'azure': return 'Importing files from Azure Blob Storage and starting analysis.';
      default: return 'Uploading your files and starting batch analysis.';
    }
  };

  const getLoaderCount = () => {
    switch (sourceType) {
      case 's3': return selectedS3Files.size;
      case 'gdrive': return selectedGDriveFiles.size || 1;
      case 'azure': return selectedAzureFiles.size;
      default: return fileQueue.length;
    }
  };

  return (
    <div className="space-y-4">
      <FullPageLoader
        isVisible={isUploading}
        title={getLoaderTitle()}
        subtitle={getLoaderSubtitle()}
        progress={uploadProgress}
        totalCount={getLoaderCount()}
        mode="batch"
      />

      {/* Source Type Toggle */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setSourceType('local')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 'local' ? 'bg-emerald-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <UploadIcon size={20} />
          Local
        </button>
        <button
          onClick={() => setSourceType('s3')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 's3' ? 'bg-orange-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <HardDriveIcon size={20} />
          AWS S3
        </button>
        <button
          onClick={() => setSourceType('gdrive')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 'gdrive' ? 'bg-green-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <FolderIcon size={20} />
          Google Drive
        </button>
        <button
          onClick={() => setSourceType('azure')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            sourceType === 'azure' ? 'bg-blue-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <CloudIcon size={20} />
          Azure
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
          onConfigChange={(id) => { setSelectedConfigId(id); setCurrentPath(''); setSelectedS3Files(new Set()); }}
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
          onSyncAndAnalyze={handleS3SyncAndAnalyze}
          isUploading={isUploading}
        />
      )}

      {sourceType === 'gdrive' && (
        <BulkUploadGDriveBrowser
          storageConfigs={storageConfigs}
          selectedConfigId={selectedGDriveConfigId}
          onConfigChange={(id) => { setSelectedGDriveConfigId(id); setGdriveFolderId(''); setGdriveFiles([]); setSelectedGDriveFiles(new Set()); }}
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
          onSyncAndAnalyze={handleGDriveSyncAndAnalyze}
          isUploading={isUploading}
          selectedCount={selectedGDriveFiles.size}
          hasFolderId={!!gdriveFolderId}
        />
      )}

      {sourceType === 'azure' && (
        <BulkUploadAzureBrowser
          storageConfigs={storageConfigs}
          selectedConfigId={selectedAzureConfigId}
          onConfigChange={(id) => { setSelectedAzureConfigId(id); setAzurePath(''); setAzureFiles([]); setSelectedAzureFiles(new Set()); }}
          currentPath={azurePath}
          onPathChange={setAzurePath}
          storageFiles={azureFiles}
          loadingFiles={loadingAzureFiles}
          selectedFiles={selectedAzureFiles}
          onToggleFile={toggleAzureFileSelection}
          onSelectAll={selectAllAzureFiles}
          onClearSelection={clearAzureSelection}
          onLoadFiles={loadAzureFiles}
          onImport={handleAzureImport}
          onSyncAndAnalyze={handleAzureSyncAndAnalyze}
          isUploading={isUploading}
        />
      )}
    </div>
  );
};

export default BulkUploadComponent;
