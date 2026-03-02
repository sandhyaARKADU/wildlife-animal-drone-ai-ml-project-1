import React from 'react';
import { Link, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import OverviewPage from './docs/OverviewPage';
import ArchitecturePage from './docs/ArchitecturePage';
import APIPage from './docs/APIPage';
import DeploymentPage from './docs/DeploymentPage';
import CostEstimationPage from './docs/CostEstimationPage';
import QuickStartPage from './docs/QuickStartPage';
import FeaturesPage from './docs/FeaturesPage';
import UserFlowsPage from './docs/UserFlowsPage';
import SetupTestingPage from './docs/SetupTestingPage';
import TrainingFlowPage from './docs/TrainingFlowPage';
import { SWAGGER_URL, HEALTH_URL } from './docs/config';
import {
  LeafIcon,
  BookIcon,
  RocketIcon,
  ServerIcon,
  CodeIcon,
  ShipIcon,
  DollarSignIcon,
  ArrowLeftIcon,
  LinkIcon,
  HeartIcon,
  LayersIcon,
  ZapIcon,
  SettingsIcon,
  BrainIcon,
} from '../components/icons/Icons';

const DocsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const docSections = [
    { path: '/docs', label: 'Overview', icon: <BookIcon size={18} />, description: 'Project introduction' },
    { path: '/docs/quick-start', label: 'Quick Start', icon: <RocketIcon size={18} />, description: 'Get up and running' },
    { path: '/docs/setup-testing', label: 'Setup & Testing', icon: <SettingsIcon size={18} />, description: 'Contributing & test guide' },
    { path: '/docs/features', label: 'Features', icon: <LayersIcon size={18} />, description: 'All platform features' },
    { path: '/docs/user-flows', label: 'User Flows', icon: <ZapIcon size={18} />, description: 'Diagrams & workflows' },
    { path: '/docs/training-flow', label: 'Model Training', icon: <BrainIcon size={18} />, description: 'Training pipeline' },
    { path: '/docs/architecture', label: 'Architecture', icon: <ServerIcon size={18} />, description: 'System design' },
    { path: '/docs/api', label: 'API Reference', icon: <CodeIcon size={18} />, description: 'Endpoints & usage' },
    { path: '/docs/deployment', label: 'Deployment', icon: <ShipIcon size={18} />, description: 'Production setup' },
    { path: '/docs/cost-estimation', label: 'Cost Estimation', icon: <DollarSignIcon size={18} />, description: 'Pricing & costs' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-20 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.15) 0%, transparent 50%),
                           radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.1) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="w-[92%] mx-auto py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Link to="/" className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                  <LeafIcon size={22} />
                </div>
                <span className="text-xl font-bold text-white">VisionAI</span>
              </Link>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-full">
                <BookIcon size={14} className="text-blue-400" />
                <span className="text-xs text-blue-400 font-semibold tracking-wide">Documentation</span>
              </div>
            </div>
            <Link
              to="/app"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
            >
              <ArrowLeftIcon size={16} />
              Back to App
            </Link>
          </div>
        </header>

        <div className="flex-1 flex w-[92%] mx-auto">
          {/* Sidebar Navigation */}
          {/* Mobile doc nav */}
          <div className="md:hidden w-full px-4 py-3 border-b border-slate-800/50 bg-slate-900/50">
            <label htmlFor="docs-nav-mobile" className="sr-only">Jump to doc section</label>
            <select
              id="docs-nav-mobile"
              value={currentPath}
              onChange={(e) => navigate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              aria-label="Documentation section"
            >
              {docSections.map((s) => (
                <option key={s.path} value={s.path}>{s.label}</option>
              ))}
            </select>
          </div>

          <aside className="hidden md:block w-72 border-r border-slate-800/50 bg-slate-900/30 p-6 overflow-y-auto" aria-label="Documentation navigation">
            <div className="mb-6">
              <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-4">Navigation</h2>
            </div>
            <nav className="space-y-1">
              {docSections.map((section) => {
                const isActive = currentPath === section.path || (section.path === '/docs' && currentPath === '/docs');
                return (
                  <Link
                    key={section.path}
                    to={section.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <span className={`transition-transform group-hover:scale-110 ${isActive ? '' : 'opacity-70'}`}>
                      {section.icon}
                    </span>
                    <div>
                      <span className="block">{section.label}</span>
                      {!isActive && (
                        <span className="text-[10px] text-slate-500">{section.description}</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </nav>

            {/* Quick Links */}
            <div className="mt-8 pt-6 border-t border-slate-800/50">
              <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-4">Quick Links</h2>
              <div className="space-y-2">
                <a 
                  href={SWAGGER_URL} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors"
                >
                  <LinkIcon size={14} /> Swagger UI
                </a>
                <a 
                  href={HEALTH_URL} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400 transition-colors"
                >
                  <HeartIcon size={14} /> Health Check
                </a>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 p-6 md:p-8 overflow-y-auto">
            <div className="max-w-4xl">
              <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/50 rounded-2xl p-6 md:p-8 shadow-xl">
                <Routes>
                  <Route index element={<OverviewPage />} />
                  <Route path="quick-start" element={<QuickStartPage />} />
                  <Route path="setup-testing" element={<SetupTestingPage />} />
                  <Route path="features" element={<FeaturesPage />} />
                  <Route path="user-flows" element={<UserFlowsPage />} />
                  <Route path="training-flow" element={<TrainingFlowPage />} />
                  <Route path="architecture" element={<ArchitecturePage />} />
                  <Route path="api" element={<APIPage />} />
                  <Route path="deployment" element={<DeploymentPage />} />
                  <Route path="cost-estimation" element={<CostEstimationPage />} />
                </Routes>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DocsPage;
