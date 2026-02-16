import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ObjectDetector from '../components/ObjectDetector';
import authService from '../services/authService';
import EnvironmentComparison from '../components/EnvironmentComparison';
import ReportsModule from '../components/ReportsModule';
import BulkUploadComponent from '../components/BulkUploadComponent';
import JobProgressTracker from '../components/JobProgressTracker';
import BatchResultsView from '../components/BatchResultsView';
import type { BatchJob, Detection } from '../services/batchService';
import {
  SearchIcon,
  CompareIcon,
  ChartIcon,
  BrainIcon,
  CloudIcon,
  BookIcon,
  MoreHorizontalIcon,
  LeafIcon,
  UploadIcon,
  LayersIcon,
} from '../components/icons/Icons';
import { useAppStore } from '../store/useAppStore';

type ViewType = 'detection' | 'compare' | 'reports' | 'bulk';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [currentView, setCurrentView] = useState<ViewType>('detection');
  const [showMenu, setShowMenu] = useState(false);

  const handleSignOut = useCallback(async () => {
    await authService.logout();
    navigate('/', { replace: true });
  }, [navigate]);

  const activeJobId = useAppStore((s) => s.activeJobId);
  const completedJobId = useAppStore((s) => s.completedJobId);
  const bulkUploadError = useAppStore((s) => s.bulkUploadError);
  const onJobSubmitted = useAppStore((s) => s.onJobSubmitted);
  const onJobComplete = useAppStore((s) => s.onJobComplete);
  const onBulkError = useAppStore((s) => s.onBulkError);
  const setBulkUploadError = useAppStore((s) => s.setBulkUploadError);
  const setCompletedJobId = useAppStore((s) => s.setCompletedJobId);

  // Main navigation items (views within this page)
  const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
    { id: 'detection', label: 'Analysis', icon: <SearchIcon size={20} /> },
    { id: 'compare', label: 'Compare', icon: <CompareIcon size={20} /> },
    { id: 'reports', label: 'Reports', icon: <ChartIcon size={20} /> },
    { id: 'bulk', label: 'Bulk Upload', icon: <UploadIcon size={20} /> },
  ];

  // "More" dropdown menu items (links to other routes)
  const moreLinks: { 
    path: string; 
    label: string; 
    icon: React.ReactNode; 
    description: string;
  }[] = [
    { path: '/storage', label: 'Cloud Storage', icon: <CloudIcon size={20} />, description: 'Connect S3, GCS, Azure, Google Drive' },
    { path: '/training', label: 'Model Training', icon: <BrainIcon size={20} />, description: 'Train and manage ML models' },
    { path: '/docs', label: 'Documentation', icon: <BookIcon size={20} />, description: 'API reference & guides' },
  ];
  
  const handleJobComplete = useCallback((job: BatchJob) => {
    if (job.status === 'completed') {
      onJobComplete(job.job_id);
    }
  }, [onJobComplete]);

  const handleDetectionClick = useCallback((_detection: Detection) => {
    // Optional: navigate to detail or open modal
  }, []);

  const menuRef = useRef<HTMLDivElement>(null);
  const onKeyDownMenu = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setShowMenu(false);
  }, []);
  useEffect(() => {
    if (!showMenu) return;
    const el = menuRef.current;
    if (!el) return;
    const focusables = el.querySelectorAll<HTMLElement>('a[href], button');
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMenu(false);
      if (e.key === 'Tab' && focusables.length > 0) {
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          (last as HTMLElement).focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          (first as HTMLElement).focus();
        }
      }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, [showMenu]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" role="application" aria-label="VisionAI application">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.1) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50" role="banner">
          <div className="w-[92%] mx-auto py-4">
            <div className="flex flex-nowrap items-center justify-between gap-4 min-w-0">
              {/* Logo */}
              <Link to="/app" className="flex items-center gap-3 group flex-shrink-0" aria-label="VisionAI app home">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                  <LeafIcon size={22} />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">VisionAI</h1>
                  <p className="text-[10px] text-emerald-400 font-medium tracking-wider uppercase">Unified Visual Intelligence</p>
                </div>
              </Link>

              {/* Main Navigation - horizontal menu (tabs) + More dropdown */}
              <nav className="tab-nav flex-shrink min-w-0 flex items-center" role="navigation" aria-label="Main views">
                <div className="tab-list-scroll flex flex-nowrap items-center gap-1" role="tablist" aria-label="Analysis, Compare, Reports, Bulk Upload">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      role="tab"
                      aria-selected={currentView === item.id}
                      aria-controls={`panel-${item.id}`}
                      id={`tab-${item.id}`}
                      tabIndex={currentView === item.id ? 0 : -1}
                      onClick={() => setCurrentView(item.id)}
                      className={`tab-item flex items-center gap-2 flex-shrink-0 ${currentView === item.id ? 'active' : ''}`}
                    >
                      {item.icon}
                      <span className="hidden sm:inline">{item.label}</span>
                    </button>
                  ))}
                </div>
                {/* More - dropdown unchanged */}
                <div className="relative flex-shrink-0 ml-1" ref={menuRef} onKeyDown={onKeyDownMenu}>
                  <button 
                    type="button"
                    onClick={() => setShowMenu(!showMenu)}
                    className="tab-item flex items-center gap-2"
                    aria-expanded={showMenu}
                    aria-haspopup="true"
                    aria-label="More features menu"
                  >
                    <MoreHorizontalIcon size={20} />
                    <span className="hidden sm:inline">More</span>
                  </button>
                  
                  {showMenu && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setShowMenu(false)}
                        aria-hidden="true"
                      />
                      <div 
                        className="absolute right-0 top-full mt-3 w-72 bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in"
                        role="menu"
                        aria-label="More features"
                      >
                        <div className="p-2">
                          <p id="more-features-heading" className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold px-4 py-3">More Features</p>
                          {moreLinks.map((link) => (
                            <Link
                              key={link.path}
                              to={link.path}
                              role="menuitem"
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

              {/* Status & Sign out */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700/50" role="status" aria-live="polite" aria-label="System status: online">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span className="text-xs text-emerald-400 font-semibold tracking-wide">SYSTEM ONLINE</span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-sm text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-800/80"
                  aria-label="Sign out"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6" role="main" id="main-content">
          <div className="w-[92%] mx-auto animate-fade-in">
            {currentView === 'detection' && <div id="panel-detection" role="tabpanel" aria-labelledby="tab-detection"><ObjectDetector /></div>}
            {currentView === 'compare' && <div id="panel-compare" role="tabpanel" aria-labelledby="tab-compare"><EnvironmentComparison /></div>}
            {currentView === 'reports' && <div id="panel-reports" role="tabpanel" aria-labelledby="tab-reports"><ReportsModule /></div>}
            {currentView === 'bulk' && (
              <div id="panel-bulk" role="tabpanel" aria-labelledby="tab-bulk">
              <div className="space-y-6">
                {/* Bulk Upload Header */}
                <div className="glass-panel rounded-xl p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                      <UploadIcon size={26} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">Bulk Upload</h2>
                      <p className="text-gray-400">Upload multiple images and videos for batch analysis with progress tracking</p>
                    </div>
                  </div>
                </div>
                
                {/* Error Banner */}
                {bulkUploadError && (
                  <div className="flex items-center gap-3 bg-red-900/30 border border-red-500/50 rounded-lg p-4 text-red-200" role="alert">
                    <span className="flex-1">{bulkUploadError}</span>
                    <button
                      type="button"
                      onClick={() => setBulkUploadError(null)}
                      className="text-red-400 hover:text-red-300 text-xl"
                      aria-label="Dismiss error"
                    >
                      &times;
                    </button>
                  </div>
                )}

                {/* Show active job progress or completed results */}
                {activeJobId ? (
                  <div className="glass-panel rounded-xl p-6">
                    <JobProgressTracker
                      jobId={activeJobId}
                      onComplete={handleJobComplete}
                      onError={onBulkError}
                    />
                  </div>
                ) : completedJobId ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <LayersIcon size={20} className="text-emerald-400" />
                        Analysis Results
                      </h3>
                      <button
                        type="button"
                        onClick={() => setCompletedJobId(null)}
                        className="text-sm text-gray-400 hover:text-white transition-colors"
                        aria-label="Start new upload"
                      >
                        &larr; New Upload
                      </button>
                    </div>
                    <div className="glass-panel rounded-xl p-6">
                      <BatchResultsView
                        jobId={completedJobId}
                        onDetectionClick={handleDetectionClick}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="glass-panel rounded-xl p-6">
                    <BulkUploadComponent
                      onJobSubmitted={onJobSubmitted}
                      onError={onBulkError}
                    />
                  </div>
                )}
              </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm" role="contentinfo">
          <div className="w-[92%] mx-auto py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <p className="text-slate-500 text-sm">
                VisionAI - Unified Visual Intelligence Platform
              </p>
              <div className="flex items-center gap-4">
                <span className="text-emerald-500 text-sm font-medium">v3.0.0</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default HomePage;
