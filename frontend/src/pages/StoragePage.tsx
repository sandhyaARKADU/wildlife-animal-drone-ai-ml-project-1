import React from 'react';
import { Link } from 'react-router-dom';
import StorageUploadComponent from '../components/StorageUploadComponent';
import {
  LeafIcon,
  CloudIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  FolderIcon,
  LockIcon,
  ZapIcon,
  SyncIcon,
  HardDriveIcon,
  SettingsIcon,
} from '../components/icons/Icons';

const StoragePage: React.FC = () => {
  const storageProviders = [
    { 
      id: 's3', 
      name: 'AWS S3', 
      icon: <HardDriveIcon size={24} />, 
      color: 'from-orange-500 to-orange-700',
      description: 'Amazon Simple Storage Service',
      status: 'Available'
    },
    { 
      id: 'azure', 
      name: 'Azure Blob', 
      icon: <CloudIcon size={24} />, 
      color: 'from-blue-500 to-blue-700',
      description: 'Microsoft Azure Storage',
      status: 'Available'
    },
    { 
      id: 'gcs', 
      name: 'Google Cloud', 
      icon: <CloudIcon size={24} />, 
      color: 'from-red-500 to-yellow-500',
      description: 'Google Cloud Storage',
      status: 'Available'
    },
    { 
      id: 'gdrive', 
      name: 'Google Drive', 
      icon: <FolderIcon size={24} />, 
      color: 'from-green-500 to-emerald-700',
      description: 'Google Drive Integration',
      status: 'Available'
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 30% 70%, rgba(59, 130, 246, 0.15) 0%, transparent 50%),
                           radial-gradient(circle at 70% 30%, rgba(139, 92, 246, 0.1) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="max-w-[1400px] mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <Link to="/" className="flex items-center gap-3 group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                    <LeafIcon size={22} />
                  </div>
                  <span className="text-xl font-bold text-white">Image/Video Analysis</span>
                </Link>
                <div className="hidden sm:flex items-center">
                  <ChevronRightIcon size={16} className="text-slate-600 mx-2" />
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-full">
                    <CloudIcon size={14} className="text-blue-400" />
                    <span className="text-sm text-blue-400 font-semibold">Cloud Storage</span>
                  </div>
                </div>
              </div>

              <Link
                to="/"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
              >
                <ArrowLeftIcon size={16} />
                Back to Home
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-[1400px] mx-auto">
            {/* Header Card */}
            <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 mb-6 shadow-xl">
              <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <CloudIcon size={26} />
                </div>
                Cloud Storage Integration
              </h1>
              <p className="text-slate-400">Connect to cloud storage providers for batch processing and automated analysis</p>
            </div>

            {/* Storage Providers Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {storageProviders.map((provider) => (
                <div 
                  key={provider.id}
                  className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5 hover:border-slate-700 transition-all group cursor-pointer"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${provider.color} flex items-center justify-center text-white mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    {provider.icon}
                  </div>
                  <h3 className="text-white font-semibold mb-1">{provider.name}</h3>
                  <p className="text-slate-500 text-sm mb-3">{provider.description}</p>
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {provider.status}
                  </span>
                </div>
              ))}
            </div>

            {/* Storage Component */}
            <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <SettingsIcon size={20} className="text-slate-400" />
                Storage Configuration
              </h2>
              <StorageUploadComponent />
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-emerald-400 mb-3">
                  <LockIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">Secure Connection</h3>
                <p className="text-slate-500 text-sm">All connections are encrypted using industry-standard TLS protocols</p>
              </div>
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-yellow-400 mb-3">
                  <ZapIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">Batch Processing</h3>
                <p className="text-slate-500 text-sm">Process multiple images from cloud storage in parallel</p>
              </div>
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-blue-400 mb-3">
                  <SyncIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">Auto Sync</h3>
                <p className="text-slate-500 text-sm">Automatically sync analysis results back to your storage</p>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-[1400px] mx-auto px-6 py-4 text-center">
            <p className="text-slate-500 text-sm">Image/Video Analysis - Cloud Storage Management</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default StoragePage;
