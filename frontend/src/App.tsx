import React, { useState } from 'react';
import ObjectDetector from './components/ObjectDetector';
import MangroveAnalyzer from './components/mangrove/MangroveAnalyzer';
import MangroveHealthDashboard from './components/mangrove/MangroveHealthDashboard';
import MangroveComparison from './components/mangrove/MangroveComparison';
import ReportsModule from './components/ReportsModule';
import type { MangroveDetection, Area } from './types/mangrove';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'detection' | 'mangrove' | 'comparison' | 'reports'>('detection');
  
  // Mangrove state
  const [mangroveDetections, setMangroveDetections] = useState<MangroveDetection[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedArea, setSelectedArea] = useState<Area | undefined>(undefined);
  
  // Mock mission ID
  const mockMissionId = 'mission-' + Date.now();
  
  const handleMangroveDetection = (detection: MangroveDetection) => {
    setMangroveDetections(prev => [...prev, detection]);
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2641&auto=format&fit=crop')] bg-cover bg-center bg-fixed">
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-gray-950/90 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col min-h-screen p-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-6 pb-4 border-b border-gray-800">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <span className="text-4xl">🌳</span>
              EcoScan
            </h1>
            <div className="px-3 py-1 bg-emerald-600/20 border border-emerald-500 rounded-full">
              <span className="text-xs text-emerald-400 font-medium">AI-Powered</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="bg-gray-900/80 p-1 rounded-lg border border-gray-700 flex gap-1">
            <button 
              onClick={() => setCurrentView('detection')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                currentView === 'detection' 
                  ? 'bg-emerald-700 text-white shadow-sm' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              🔍 Detection
            </button>
            <button 
              onClick={() => setCurrentView('mangrove')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                currentView === 'mangrove' 
                  ? 'bg-emerald-700 text-white shadow-sm' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              🌳 Health
            </button>
            <button 
              onClick={() => setCurrentView('comparison')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                currentView === 'comparison' 
                  ? 'bg-emerald-700 text-white shadow-sm' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              🔄 Comparison
            </button>
            <button 
              onClick={() => setCurrentView('reports')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                currentView === 'reports' 
                  ? 'bg-emerald-700 text-white shadow-sm' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              📊 Reports
            </button>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-sm text-emerald-400 font-medium">ONLINE</span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          {currentView === 'detection' && (
            <ObjectDetector />
          )}
          
          {currentView === 'mangrove' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
          
          {currentView === 'comparison' && (
            <MangroveComparison />
          )}
          
          {currentView === 'reports' && (
            <ReportsModule />
          )}
        </main>

        {/* Footer */}
        <footer className="mt-6 pt-4 border-t border-gray-800 text-center text-gray-500 text-sm">
          <p>EcoScan - AI-Powered Mangrove Monitoring & Wildlife Detection</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
