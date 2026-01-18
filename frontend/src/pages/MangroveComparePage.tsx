import React from 'react';
import { Link } from 'react-router-dom';
import MangroveComparison from '../components/mangrove/MangroveComparison';
import {
  LeafIcon,
  ChartIcon,
  TreeIcon,
  HomeIcon,
  ChevronRightIcon,
} from '../components/icons/Icons';

const MangroveComparePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 75%, rgba(16, 185, 129, 0.15) 0%, transparent 50%),
                           radial-gradient(circle at 75% 25%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)`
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
                  <Link to="/mangrove" className="text-slate-400 hover:text-white transition-colors text-sm">
                    Mangrove Health
                  </Link>
                  <ChevronRightIcon size={16} className="text-slate-600 mx-2" />
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-full">
                    <ChartIcon size={14} className="text-blue-400" />
                    <span className="text-sm text-blue-400 font-semibold">Historical Comparison</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Link
                  to="/"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
                >
                  <HomeIcon size={16} />
                  Home
                </Link>
                <Link
                  to="/mangrove"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-all"
                >
                  <TreeIcon size={16} />
                  Health Analysis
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
              <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <ChartIcon size={26} />
                </div>
                Mangrove Historical Comparison
              </h1>
              <p className="text-slate-400">Compare mangrove forest health between two time periods to track changes and monitor ecosystem recovery</p>
            </div>

            {/* Comparison Component */}
            <MangroveComparison />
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

export default MangroveComparePage;
