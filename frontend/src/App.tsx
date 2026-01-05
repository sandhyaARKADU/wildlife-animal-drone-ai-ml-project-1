import React, { useState, useEffect } from 'react';
import DashboardView from './components/DashboardView';
import ReportsView from './components/ReportsView';
import AnalyticsView from './components/AnalyticsView';
import SystemDocsView from './components/SystemDocsView';
import MangroveAnalyzer from './components/mangrove/MangroveAnalyzer';
import MangroveHealthDashboard from './components/mangrove/MangroveHealthDashboard';
import type { WildlifeDetection } from './types';
import type { MangroveDetection, Area } from './types/mangrove';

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

  const [currentView, setCurrentView] = useState<'dashboard' | 'reports' | 'analytics' | 'mangrove' | 'docs'>('dashboard');
  const [showDocs, setShowDocs] = useState(false);
  
  // Mangrove state
  const [mangroveDetections, setMangroveDetections] = useState<MangroveDetection[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedArea, setSelectedArea] = useState<Area | undefined>(undefined);
  
  // Mock mission ID - in production, this should be managed properly
  const mockMissionId = 'mission-' + Date.now();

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
  
  const handleMangroveDetection = (detection: MangroveDetection) => {
    setMangroveDetections(prev => [...prev, detection]);
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all detection history? This cannot be undone.')) {
        setDetections([]);
        localStorage.removeItem('wildlifeDetections');
    }
  };

  // If viewing docs, show full-screen docs view
  if (showDocs) {
    return <SystemDocsView onClose={() => setShowDocs(false)} />;
  }

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2641&auto=format&fit=crop')] bg-cover bg-center bg-fixed">
      {/* Overlay to darken background */}
      <div className="absolute inset-0 bg-gray-950/90 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col min-h-screen max-h-screen p-4 md:p-6">
        {/* Header */}
        <header className="flex-shrink-0 flex flex-col md:flex-row justify-between items-center mb-4 md:mb-6 pb-4 border-b border-gray-800 gap-4 md:gap-0">
            <div className="flex items-center gap-3">
                {/* System Docs Link */}
                <button
                  onClick={() => setShowDocs(true)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-800/80 hover:bg-gray-700 border border-gray-700 hover:border-emerald-500/50 rounded-lg transition-all text-xs text-gray-300 hover:text-white cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-400">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                  </svg>
                  <span>System Docs</span>
                </button>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-gray-900/80 p-1 rounded-lg border border-gray-700 flex gap-1">
                <button 
                    onClick={() => setCurrentView('dashboard')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all cursor-pointer ${currentView === 'dashboard' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Live Ops
                </button>
                <button 
                    onClick={() => setCurrentView('mangrove')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all cursor-pointer ${currentView === 'mangrove' ? 'bg-emerald-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    🌳 Mangrove
                </button>
                <button 
                    onClick={() => setCurrentView('analytics')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all cursor-pointer ${currentView === 'analytics' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Analytics
                </button>
                <button 
                    onClick={() => setCurrentView('reports')}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all cursor-pointer ${currentView === 'reports' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                    Mission Reports
                </button>
            </div>

            <div className="flex items-center gap-4 hidden md:flex">
                {/* Clear Data Button */}
                <button
                  onClick={handleClearHistory}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-lg transition-all text-xs text-red-300 hover:text-red-200 cursor-pointer"
                  title="Clear all detection history"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                  <span>Clear Data</span>
                </button>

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
            {currentView === 'mangrove' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                    <div>
                        <MangroveAnalyzer 
                            missionId={mockMissionId}
                            areas={areas}
                            onDetection={handleMangroveDetection}
                        />
                    </div>
                    <div>
                        <MangroveHealthDashboard selectedArea={selectedArea} />
                    </div>
                </div>
            )}
            {currentView === 'analytics' && (
                <AnalyticsView detections={detections} />
            )}
            {currentView === 'reports' && (
                <ReportsView detections={detections} onClearHistory={handleClearHistory} />
            )}
        </main>
      </div>
    </div>
  );
};

export default App;