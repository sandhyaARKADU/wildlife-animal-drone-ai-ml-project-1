import React, { useState } from 'react';
import ObjectDetector from './components/ObjectDetector';
import MangroveAnalyzer from './components/mangrove/MangroveAnalyzer';
import MangroveHealthDashboard from './components/mangrove/MangroveHealthDashboard';
import MangroveComparison from './components/mangrove/MangroveComparison';
import ReportsModule from './components/ReportsModule';
import DocumentationPage from './components/DocumentationPage';
import ModelTrainingPage from './components/ModelTrainingPage';
import type { MangroveDetection, Area } from './types/mangrove';

type ViewType = 'detection' | 'mangrove' | 'comparison' | 'reports' | 'document' | 'train-model';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('detection');
  
  // Mangrove state
  const [mangroveDetections, setMangroveDetections] = useState<MangroveDetection[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedArea, setSelectedArea] = useState<Area | undefined>(undefined);
  
  // Mock mission ID
  const mockMissionId = 'mission-' + Date.now();
  
  const handleMangroveDetection = (detection: MangroveDetection) => {
    setMangroveDetections(prev => [...prev, detection]);
  };

  const navItems: { id: ViewType; label: string; icon: string }[] = [
    { id: 'detection', label: 'Detection', icon: '🔍' },
    { id: 'mangrove', label: 'Health', icon: '🌳' },
    { id: 'comparison', label: 'Compare', icon: '🔄' },
    { id: 'reports', label: 'Reports', icon: '📊' },
    { id: 'document', label: 'Docs', icon: '📚' },
    { id: 'train-model', label: 'Training', icon: '🧠' },
  ];

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2641&auto=format&fit=crop')] bg-cover bg-center bg-fixed">
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-gray-950/90 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col min-h-screen p-6">
        {/* Header */}
        <header className="flex flex-wrap justify-between items-center mb-6 pb-4 border-b border-gray-800 gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <span className="text-4xl">🌳</span>
              Image and Video Analysis
            </h1>
            <div className="px-3 py-1 bg-emerald-600/20 border border-emerald-500 rounded-full">
              <span className="text-xs text-emerald-400 font-medium">AI-Powered</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="bg-gray-900/80 p-1 rounded-lg border border-gray-700 flex flex-wrap gap-1">
            {navItems.map((item) => (
              <button 
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${
                  currentView === item.id 
                    ? 'bg-emerald-700 text-white shadow-sm' 
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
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
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="glass-panel rounded-xl p-6 mb-6">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
                  <span className="text-4xl">🌳</span>
                  Mangrove Health Analysis
                </h2>
                <p className="text-gray-400">Monitor forest health, detect diseases, and track changes over time</p>
              </div>

              {/* Two-Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Upload & Analysis */}
                <MangroveAnalyzer 
                  missionId={mockMissionId}
                  areas={areas}
                  onDetection={handleMangroveDetection}
                />
                
                {/* Right Column - Dashboard */}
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

          {currentView === 'document' && (
            <DocumentationPage />
          )}

          {currentView === 'train-model' && (
            <ModelTrainingPage />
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
