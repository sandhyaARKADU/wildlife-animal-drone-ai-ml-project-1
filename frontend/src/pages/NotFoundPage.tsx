import React from 'react';
import { Link } from 'react-router-dom';
import {
  HomeIcon,
  BookIcon,
  SearchIcon,
  TreeIcon,
  CodeIcon,
  CloudIcon,
  LeafIcon,
} from '../components/icons/Icons';

const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-6">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.1) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 text-center max-w-2xl mx-auto">
        <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/50 rounded-3xl p-12 shadow-2xl">
          {/* 404 Number */}
          <div className="relative mb-8">
            <h1 className="text-[150px] font-black leading-none bg-gradient-to-b from-slate-600 to-slate-800 bg-clip-text text-transparent select-none">
              404
            </h1>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-xl animate-bounce">
                <LeafIcon size={32} />
              </div>
            </div>
          </div>

          {/* Message */}
          <h2 className="text-3xl font-bold text-white mb-4">Page Not Found</h2>
          <p className="text-slate-400 mb-8 text-lg">
            The page you're looking for doesn't exist or has been moved to a new location.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40"
            >
              <HomeIcon size={20} />
              Go Home
            </Link>
            <Link
              to="/docs"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all border border-slate-700"
            >
              <BookIcon size={20} />
              View Documentation
            </Link>
          </div>

          {/* Helpful Links */}
          <div className="mt-10 pt-8 border-t border-slate-800/50">
            <p className="text-sm text-slate-500 mb-4">Looking for something specific?</p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/" className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors">
                <SearchIcon size={14} /> Detection
              </Link>
              <Link to="/mangrove" className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors">
                <TreeIcon size={14} /> Mangrove Health
              </Link>
              <Link to="/docs/api" className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors">
                <CodeIcon size={14} /> API Reference
              </Link>
              <Link to="/storage" className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors">
                <CloudIcon size={14} /> Cloud Storage
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
