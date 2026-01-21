import React from 'react';
import { Link } from 'react-router-dom';
import ModelTrainingPage from '../components/ModelTrainingPage';
import {
  LeafIcon,
  BrainIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  CpuIcon,
  TargetIcon,
  ChartIcon,
} from '../components/icons/Icons';

const TrainingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 30% 70%, rgba(139, 92, 246, 0.15) 0%, transparent 50%),
                           radial-gradient(circle at 70% 30%, rgba(16, 185, 129, 0.1) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="max-w-[1400px] mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <Link to="/" className="flex items-center gap-3 group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                    <LeafIcon size={22} />
                  </div>
                  <span className="text-xl font-bold text-white">Image/Video Analysis</span>
                </Link>
                <div className="hidden sm:flex items-center">
                  <ChevronRightIcon size={16} className="text-slate-600 mx-2" />
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-full">
                    <BrainIcon size={14} className="text-purple-400" />
                    <span className="text-sm text-purple-400 font-semibold">Model Training</span>
                  </div>
                </div>
              </div>

              <Link
                to="/"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
              >
                <ArrowLeftIcon size={16} />
                Back to Home
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-[1400px] mx-auto">
            {/* Header Card */}
            <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 mb-6 shadow-xl">
              <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
                  <BrainIcon size={26} />
                </div>
                ML Model Training
              </h1>
              <p className="text-slate-400">Train, evaluate, and manage machine learning models for object detection</p>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-purple-400 mb-3">
                  <CpuIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">YOLO11 Models</h3>
                <p className="text-slate-500 text-sm">Pre-trained models optimized for wildlife and object detection</p>
              </div>
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-emerald-400 mb-3">
                  <TargetIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">Custom Training</h3>
                <p className="text-slate-500 text-sm">Fine-tune models with your own labeled datasets</p>
              </div>
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-xl p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-blue-400 mb-3">
                  <ChartIcon size={20} />
                </div>
                <h3 className="text-white font-semibold mb-2">Performance Metrics</h3>
                <p className="text-slate-500 text-sm">Track accuracy, precision, recall, and training progress</p>
              </div>
            </div>

            {/* Training Component */}
            <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 shadow-xl">
              <ModelTrainingPage />
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-[1400px] mx-auto px-6 py-4 text-center">
            <p className="text-slate-500 text-sm">Image/Video Analysis - Model Training & Management</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default TrainingPage;
