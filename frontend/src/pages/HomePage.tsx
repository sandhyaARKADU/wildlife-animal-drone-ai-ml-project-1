import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ObjectDetector from '../components/ObjectDetector';
import EnvironmentComparison from '../components/EnvironmentComparison';
import ReportsModule from '../components/ReportsModule';
import StorageUploadComponent from '../components/StorageUploadComponent';
import {
  SearchIcon,
  CompareIcon,
  ChartIcon,
  BrainIcon,
  CloudIcon,
  BookIcon,
  MoreHorizontalIcon,
  LeafIcon,
} from '../components/icons/Icons';

type ViewType = 'detection' | 'compare' | 'reports' | 'storage';

const HomePage: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('detection');
  const [showMenu, setShowMenu] = useState(false);

  // Main navigation items (views within this page)
  const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
    { id: 'detection', label: 'Detection', icon: <SearchIcon size={20} /> },
    { id: 'compare', label: 'Compare', icon: <CompareIcon size={20} /> },
    { id: 'reports', label: 'Reports', icon: <ChartIcon size={20} /> },
    { id: 'storage', label: 'Cloud Storage', icon: <CloudIcon size={20} /> },
  ];

  // "More" dropdown menu items (links to other routes)
  const moreLinks: { 
    path: string; 
    label: string; 
    icon: React.ReactNode; 
    description: string;
  }[] = [
    { path: '/batch', label: 'Batch Upload', icon: <CloudIcon size={20} />, description: 'Bulk file processing & S3 import' },
    { path: '/training', label: 'Model Training', icon: <BrainIcon size={20} />, description: 'Train and manage ML models' },
    { path: '/docs', label: 'Documentation', icon: <BookIcon size={20} />, description: 'API reference & guides' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.1) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="max-w-[1800px] mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              {/* Logo */}
              <Link to="/" className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                  <LeafIcon size={22} />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">Image/Video Analysis</h1>
                  <p className="text-[10px] text-emerald-400 font-medium tracking-wider uppercase">AI-Powered Detection</p>
                </div>
              </Link>

              {/* Main Navigation */}
              <nav className="tab-nav">
                {navItems.map((item) => (
                  <button 
                    key={item.id}
                    onClick={() => setCurrentView(item.id)}
                    className={`tab-item flex items-center gap-2 ${currentView === item.id ? 'active' : ''}`}
                  >
                    {item.icon}
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                ))}
                
                {/* More Menu */}
                <div className="relative">
                  <button 
                    onClick={() => setShowMenu(!showMenu)}
                    className="tab-item flex items-center gap-2"
                  >
                    <MoreHorizontalIcon size={20} />
                    <span className="hidden sm:inline">More</span>
                  </button>
                  
                  {showMenu && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setShowMenu(false)}
                      ></div>
                      <div className="absolute right-0 top-full mt-3 w-72 bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in">
                        <div className="p-2">
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold px-4 py-3">More Features</p>
                          {moreLinks.map((link) => (
                            <Link
                              key={link.path}
                              to={link.path}
                              onClick={() => setShowMenu(false)}
                              className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-slate-800/80 transition-all group"
                            >
                              <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-emerald-400 group-hover:scale-110 transition-all">
                                {link.icon}
                              </div>
                              <div>
                                <p className="text-white font-medium text-sm">{link.label}</p>
                                <p className="text-slate-500 text-xs">{link.description}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </nav>

              {/* Status Indicator */}
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700/50">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs text-emerald-400 font-semibold tracking-wide">SYSTEM ONLINE</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-[1800px] mx-auto animate-fade-in">
            {currentView === 'detection' && <ObjectDetector />}
            {currentView === 'compare' && <EnvironmentComparison />}
            {currentView === 'reports' && <ReportsModule />}
            {currentView === 'storage' && (
              <div className="space-y-6">
                {/* Storage Header */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                      <CloudIcon size={26} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">Cloud Storage Integration</h2>
                      <p className="text-gray-400">Connect to cloud storage providers for batch processing and automated analysis</p>
                    </div>
                  </div>
                </div>
                
                {/* Storage Component */}
                <div className="glass-panel rounded-xl p-6">
                  <StorageUploadComponent />
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-[1800px] mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <p className="text-slate-500 text-sm">
                Image/Video Analysis AI - Detection & Analysis Platform
              </p>
              <div className="flex items-center gap-6">
                <Link to="/docs" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">
                  Documentation
                </Link>
                <Link to="/docs/api" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">
                  API Reference
                </Link>
                <span className="text-slate-600 text-sm">v2.0.0</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default HomePage;
