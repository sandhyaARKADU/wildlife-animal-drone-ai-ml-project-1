import React, { useState, useMemo } from 'react';
import {
  CloudIcon,
  FolderIcon,
  CheckCircleIcon,
  SpinnerIcon,
  RefreshIcon,
  ImageIcon,
  VideoIcon,
  PlusIcon,
  ZapIcon,
  TrashIcon,
  ClockIcon,
} from '../icons/Icons';
import type { StorageConfig, StorageFile } from '../../services/storageService';
import storageService from '../../services/storageService';
import { useInvalidateStorageConfigs } from '../../api/hooks';
import { formatFileSize } from './types';
import StorageConfigDialog from './StorageConfigDialog';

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
  onSyncAndAnalyze?: () => void;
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
  onSyncAndAnalyze,
  isUploading,
}) => {
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const invalidateConfigs = useInvalidateStorageConfigs();

  const s3Configs = useMemo(
    () => storageConfigs.filter((c) => c.provider === 's3'),
    [storageConfigs]
  );

  const selectedConfig = useMemo(
    () => s3Configs.find((c) => c.id === selectedConfigId),
    [s3Configs, selectedConfigId]
  );

  const handleConfigCreated = (configId: string) => {
    onConfigChange(configId);
  };

  const handleDelete = async (configId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this storage configuration? This cannot be undone.')) return;
    setDeletingId(configId);
    try {
      await storageService.deleteConfig(configId);
      invalidateConfigs();
      if (selectedConfigId === configId) onConfigChange('');
    } catch { /* swallow */ }
    setDeletingId(null);
  };

  // Empty state: no S3 configs at all
  if (s3Configs.length === 0) {
    return (
      <>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center mx-auto mb-4">
            <CloudIcon size={32} className="text-orange-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No S3 Configurations Found</h3>
          <p className="text-sm text-gray-400 mb-6 max-w-sm mx-auto">
            Connect your AWS S3 bucket to browse and import images and videos for analysis.
          </p>
          <button
            type="button"
            onClick={() => setShowConfigDialog(true)}
            className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-medium rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <PlusIcon size={18} />
            Connect AWS S3
          </button>
        </div>
        <StorageConfigDialog
          provider="s3"
          open={showConfigDialog}
          onClose={() => setShowConfigDialog(false)}
          onCreated={handleConfigCreated}
        />
      </>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Config selector with + button */}
        <div className="flex gap-2">
          <select
            value={selectedConfigId}
            onChange={(e) => onConfigChange(e.target.value)}
            className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2.5 border border-gray-600 focus:border-orange-500 focus:outline-none"
          >
            <option value="">Select S3 Configuration...</option>
            {s3Configs.map((config) => (
              <option key={config.id} value={config.id}>
                {config.name}{config.last_synced ? ` (synced ${new Date(config.last_synced).toLocaleDateString()})` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowConfigDialog(true)}
            className="px-3 py-2.5 bg-orange-600/20 hover:bg-orange-600 text-orange-400 hover:text-white border border-orange-500/30 rounded-lg transition-colors"
            title="Add new S3 configuration"
          >
            <PlusIcon size={18} />
          </button>
          <button
            type="button"
            onClick={onLoadFiles}
            disabled={!selectedConfigId || loadingFiles}
            className="px-4 py-2.5 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white rounded-lg transition-colors"
          >
            {loadingFiles ? <SpinnerIcon size={20} /> : <RefreshIcon size={20} />}
          </button>
        </div>

        {/* Selected config info + actions */}
        {selectedConfig && (
          <div className="flex items-center justify-between bg-gray-800/30 border border-gray-700/30 rounded-lg px-4 py-2.5">
            <div className="flex items-center gap-3 text-sm">
              <CloudIcon size={16} className="text-orange-400" />
              <span className="text-white font-medium">{selectedConfig.name}</span>
              {selectedConfig.last_synced && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <ClockIcon size={12} />
                  Last synced: {new Date(selectedConfig.last_synced).toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {onSyncAndAnalyze && (
                <button
                  type="button"
                  onClick={onSyncAndAnalyze}
                  disabled={isUploading}
                  className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-medium border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1.5"
                  title="Pull all files and start analysis"
                >
                  <ZapIcon size={14} />
                  Sync & Analyze
                </button>
              )}
              <button
                type="button"
                onClick={(e) => handleDelete(selectedConfig.id, e)}
                disabled={deletingId === selectedConfig.id}
                className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                title="Delete configuration"
              >
                {deletingId === selectedConfig.id ? <SpinnerIcon size={14} /> : <TrashIcon size={14} />}
              </button>
            </div>
          </div>
        )}

        {/* Path input */}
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

        {/* File list */}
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

        {/* Import button */}
        {selectedS3Files.size > 0 && (
          <button
            type="button"
            onClick={onImport}
            disabled={isUploading}
            className="w-full py-3 bg-orange-600 hover:bg-orange-500 disabled:bg-gray-700 disabled:text-gray-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isUploading ? (
              <><SpinnerIcon size={20} /> Importing...</>
            ) : (
              <><CloudIcon size={20} /> Import {selectedS3Files.size} Files from S3</>
            )}
          </button>
        )}
      </div>

      <StorageConfigDialog
        provider="s3"
        open={showConfigDialog}
        onClose={() => setShowConfigDialog(false)}
        onCreated={handleConfigCreated}
      />
    </>
  );
};

export default BulkUploadS3Browser;
