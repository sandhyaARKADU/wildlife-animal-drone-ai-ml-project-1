import React, { useState, useEffect } from 'react';
import DashboardView from './components/DashboardView';
import ReportsView from './components/ReportsView';
import AnalyticsView from './components/AnalyticsView';
import SystemDocsView from './components/SystemDocsView';
import type { WildlifeDetection } from './types';

const App: React.FC = () => {
  // Load initial state from local storage safely
  const [detections, setDetections] = useState<WildlifeDetection[]>(() => {
    try {
      const saved = localStorage.getItem('wildlifeDetections');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load history", e);
      return [];
    }
  });

  const [currentView, setCurrentView] = useState<'dashboard' | 'reports' | 'analytics' | 'docs'>('dashboard');

  // Persistence effect
  useEffect(() => {
    try {
      localStorage.setItem('wildlifeDetections', JSON.stringify(detections));
    } catch (e) {
      console.error("Storage quota exceeded", e);
      // Optional: Logic to trim old entries could go here
    }
  }, [detections]);

  const handleDetection = (detection: WildlifeDetection) => {
    setDetections(prev => [...prev, detection]);
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all detection history? This cannot be undone.')) {
        setDetections([]);
        localStorage.removeItem('wildlifeDetections');
    }
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2641&auto=format&fit=crop')] bg-cover bg-center bg-fixed">
      {/* Overlay to darken background */}
      <div className="absolute inset-0 bg-gray-950/90 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col min-h-screen max-h-screen p-4 md:p-6">
        {/* Header */}
        <header className="flex-shrink-0 flex flex-col md:flex-row justify-between items-center mb-4 md:mb-6 pb-4 border-b border-gray-800 gap-4 md:gap-0">
            <div className="flex items-center gap-3">
                {/* <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M12 2L2 7l10 5 10-5-10-5zm0 9l2-5-2 5zm0 0l-2-5 2 5z"></path><path d="M2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>
                </div> */}
                {/* <div>
                    <p className="text-[10px] text-gray-400 tracking-[0.2em] font-mono">POC VERSION of project</p>
                </div> */}
            </div>

            {/* Navigation Tabs */}
            <div className="bg-gray-900/80 p-1 rounded-lg border border-gray-700 flex gap-1">
                <button 
                    onClick={() => setCurrentView('dashboard')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${currentView === 'dashboard' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Live Ops
                </button>
                <button 
                    onClick={() => setCurrentView('analytics')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${currentView === 'analytics' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Analytics
                </button>
                <button 
                    onClick={() => setCurrentView('reports')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${currentView === 'reports' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Mission Reports
                </button>
                <button 
                    onClick={() => setCurrentView('docs')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${currentView === 'docs' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    📚 System Docs
                </button>
            </div>

            <div className="flex items-center gap-4 hidden md:flex">
                <div className="flex flex-col items-end">
                    <span className="text-xs text-gray-500 uppercase font-mono">System Status</span>
                    <span className="text-sm text-emerald-400 font-bold flex items-center gap-2">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        ONLINE
                    </span>
                </div>
            </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 min-h-0 overflow-auto relative">
            {currentView === 'dashboard' && (
                <DashboardView detections={detections} onDetection={handleDetection} />
            )}
            {currentView === 'analytics' && (
                <AnalyticsView detections={detections} />
            )}
            {currentView === 'reports' && (
                <ReportsView detections={detections} onClearHistory={handleClearHistory} />
            )}
            {currentView === 'docs' && (
                <SystemDocsView />
            )}
        </main>
      </div>
    </div>
  );
};

export default App;