import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import MangroveAnalyzer from '../components/mangrove/MangroveAnalyzer';
import MangroveHealthDashboard from '../components/mangrove/MangroveHealthDashboard';
import type { MangroveDetection, Area } from '../types/mangrove';
import {
  LeafIcon,
  TreeIcon,
  ChartIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
} from '../components/icons/Icons';

const MangrovePage: React.FC = () => {
  const [mangroveDetections, setMangroveDetections] = useState<MangroveDetection[]>([]);
  const [areas] = useState<Area[]>([]);
  const [selectedArea] = useState<Area | undefined>(undefined);
  
  const mockMissionId = 'mission-' + Date.now();
  
  const handleMangroveDetection = (detection: MangroveDetection) => {
    setMangroveDetections(prev => [...prev, detection]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.15) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, rgba(34, 197, 94, 0.1) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="max-w-[1800px] mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <Link to="/" className="flex items-center gap-3 group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                    <LeafIcon size={22} />
                  </div>
                  <span className="text-xl font-bold text-white">EcoScan AI</span>
                </Link>
                <div className="hidden sm:flex items-center">
                  <ChevronRightIcon size={16} className="text-slate-600 mx-2" />
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full">
                    <TreeIcon size={14} className="text-emerald-400" />
                    <span className="text-sm text-emerald-400 font-semibold">Mangrove Health</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Link
                  to="/"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
                >
                  <ArrowLeftIcon size={16} />
                  Back
                </Link>
                <Link
                  to="/mangrove/compare"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-all"
                >
                  <ChartIcon size={16} />
                  Compare History
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-[1800px] mx-auto">
            {/* Header Card */}
            <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 mb-6 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                      <TreeIcon size={26} />
                    </div>
                    Mangrove Health Analysis
                  </h1>
                  <p className="text-slate-400">Monitor forest health, detect diseases, and track changes over time</p>
                </div>
                
                {/* Stats */}
                {mangroveDetections.length > 0 && (
                  <div className="flex gap-4">
                    <div className="stat-card">
                      <p className="stat-label">Total Analyses</p>
                      <p className="stat-value">{mangroveDetections.length}</p>
                    </div>
                    <div className="stat-card">
                      <p className="stat-label">Avg. Health Score</p>
                      <p className="stat-value">
                        {(mangroveDetections.reduce((acc, d) => acc + d.health_score, 0) / mangroveDetections.length).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Two-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MangroveAnalyzer 
                missionId={mockMissionId}
                areas={areas}
                onDetection={handleMangroveDetection}
              />
              <MangroveHealthDashboard selectedArea={selectedArea} />
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-[1800px] mx-auto px-6 py-4 text-center">
            <p className="text-slate-500 text-sm">EcoScan - AI-Powered Mangrove Monitoring</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default MangrovePage;
