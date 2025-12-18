import React, { useState } from 'react';

interface CloudImporterProps {
  onImport: (url: string, provider: 'drive' | 's3' | 'azure') => void;
  onClose: () => void;
  mode: 'VIDEO' | 'IMAGE';
}

const CloudImporter: React.FC<CloudImporterProps> = ({ onImport, onClose, mode }) => {
  const [provider, setProvider] = useState<'drive' | 's3' | 'azure'>('drive');
  const [url, setUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    if (!url.trim()) return;
    
    setIsImporting(true);
    try {
      await onImport(url, provider);
      onClose();
    } catch (error) {
      console.error('Import failed:', error);
    } finally {
      setIsImporting(false);
    }
  };

  const providerConfig = {
    drive: {
      name: 'Google Drive',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8.5 4.5l-3.5 6h7l3.5-6h-7zm7.5 7.5l-3.5 6h7l3.5-6h-7zm-8.5 0l-3.5 6 3.5 6 3.5-6-3.5-6z"/>
        </svg>
      ),
      placeholder: 'https://drive.google.com/file/d/FILE_ID/view',
      color: 'text-blue-500 bg-blue-500/10 border-blue-500/30',
    },
    s3: {
      name: 'Amazon S3',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3L2 7.5V16.5L12 21L22 16.5V7.5L12 3Z"/>
        </svg>
      ),
      placeholder: 'https://bucket-name.s3.region.amazonaws.com/path/file.mp4',
      color: 'text-orange-500 bg-orange-500/10 border-orange-500/30',
    },
    azure: {
      name: 'Azure Blob',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z"/>
        </svg>
      ),
      placeholder: 'https://account.blob.core.windows.net/container/file.mp4',
      color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/30',
    },
  };

  const currentProvider = providerConfig[provider];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-panel rounded-2xl p-6 max-w-2xl w-full mx-4 shadow-2xl border-2 border-gray-700" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${currentProvider.color} border`}>
              {currentProvider.icon}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Import from Cloud</h2>
              <p className="text-xs text-gray-400">Import {mode.toLowerCase()} from cloud storage</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Provider Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-3">Select Provider</label>
          <div className="grid grid-cols-3 gap-3">
            {Object.entries(providerConfig).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setProvider(key as typeof provider)}
                className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 cursor-pointer ${
                  provider === key
                    ? `${config.color} shadow-lg`
                    : 'bg-gray-800/50 border-gray-700 hover:border-gray-600 text-gray-400'
                }`}
              >
                <div className={provider === key ? '' : 'opacity-50'}>
                  {config.icon}
                </div>
                <span className="text-sm font-medium">{config.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* URL Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            {currentProvider.name} URL
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={currentProvider.placeholder}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
          />
          <p className="mt-2 text-xs text-gray-500">
            Enter the public URL or shared link to your {mode.toLowerCase()}
          </p>
        </div>

        {/* Instructions */}
        <div className="mb-6 p-4 bg-gray-800/50 border border-gray-700 rounded-lg">
          <h3 className="text-sm font-semibold text-emerald-400 mb-2 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            Quick Tips
          </h3>
          {provider === 'drive' && (
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• Make sure the file is shared with "Anyone with the link"</li>
              <li>• Copy the shareable link from Google Drive</li>
              <li>• Supports videos and images</li>
            </ul>
          )}
          {provider === 's3' && (
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• Ensure the S3 object is publicly accessible</li>
              <li>• Use the direct object URL</li>
              <li>• Check bucket CORS settings if needed</li>
            </ul>
          )}
          {provider === 'azure' && (
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• The blob must have public read access</li>
              <li>• Use the blob endpoint URL</li>
              <li>• Verify storage account CORS configuration</li>
            </ul>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!url.trim() || isImporting}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
              !url.trim() || isImporting
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 cursor-pointer'
            }`}
          >
            {isImporting ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Importing...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                Import {mode}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CloudImporter;

