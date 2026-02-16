/**
 * Public landing page - marketing hero and CTA to login / app
 */
import React from 'react';
import { Link } from 'react-router-dom';
import {
  LeafIcon,
  SearchIcon,
  ChartIcon,
  CloudIcon,
  ZapIcon,
  UploadIcon,
} from '../components/icons/Icons';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" role="main">
      <div className="fixed inset-0 opacity-30 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.12) 0%, transparent 50%),
                             radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)`,
          }}
        />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="border-b border-slate-800/50 bg-slate-900/40 backdrop-blur-sm sticky top-0 z-50">
          <div className="w-[92%] max-w-6xl mx-auto py-4 flex justify-between items-center">
            <Link to="/" className="flex items-center gap-3 group" aria-label="VisionAI home">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg">
                <LeafIcon size={22} />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">VisionAI</span>
            </Link>
            <nav className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-slate-300 hover:text-white font-medium transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/login"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
              >
                Get started
              </Link>
            </nav>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-20 pb-24 px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white tracking-tight mb-6">
              Unified Visual Intelligence
            </h1>
            <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
              Hybrid AI for image and video analysis — object detection, scene understanding, and analytics for conservation, security, and retail.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/25"
              >
                <SearchIcon size={22} />
                Get started
              </Link>
              <Link
                to="/app"
                className="inline-flex items-center gap-2 px-8 py-4 bg-slate-700/80 hover:bg-slate-600 text-white font-semibold rounded-xl transition-all border border-slate-600"
              >
                Try without account
              </Link>
            </div>
          </div>
        </section>

        {/* Features strip */}
        <section className="py-16 border-t border-slate-800/50">
          <div className="w-[92%] max-w-5xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-800/40 border border-slate-700/50">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <ZapIcon size={24} className="text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Smart Analysis</h3>
                  <p className="text-sm text-slate-400">ML + LLM hybrid with automatic method selection</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-800/40 border border-slate-700/50">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <ChartIcon size={24} className="text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Reports & Analytics</h3>
                  <p className="text-sm text-slate-400">Detections, missions, and export</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-800/40 border border-slate-700/50">
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                  <UploadIcon size={24} className="text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Bulk Upload</h3>
                  <p className="text-sm text-slate-400">Batch processing with progress tracking</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-slate-800/40 border border-slate-700/50">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                  <CloudIcon size={24} className="text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Cloud Storage</h3>
                  <p className="text-sm text-slate-400">S3, Google Drive, Azure</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <footer className="py-12 border-t border-slate-800/50 text-center">
          <p className="text-slate-500 text-sm mb-4">VisionAI Platform — Enterprise-grade AI video analytics</p>
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-medium text-sm">
            Log in to your account
          </Link>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;
