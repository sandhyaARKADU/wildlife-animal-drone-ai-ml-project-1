import React from 'react';
import { Link, Routes, Route, useLocation } from 'react-router-dom';
import OverviewPage from './docs/OverviewPage';
import ArchitecturePage from './docs/ArchitecturePage';
import APIPage from './docs/APIPage';
import DeploymentPage from './docs/DeploymentPage';
import CostEstimationPage from './docs/CostEstimationPage';
import QuickStartPage from './docs/QuickStartPage';

const DocsPage: React.FC = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const docSections = [
    { path: '/docs', label: 'Overview', icon: '📖' },
    { path: '/docs/quick-start', label: 'Quick Start', icon: '🚀' },
    { path: '/docs/architecture', label: 'Architecture', icon: '🏗️' },
    { path: '/docs/api', label: 'API Reference', icon: '🔌' },
    { path: '/docs/deployment', label: 'Deployment', icon: '🚢' },
    { path: '/docs/cost-estimation', label: 'Cost Estimation', icon: '💰' },
  ];

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2641&auto=format&fit=crop')] bg-cover bg-center bg-fixed">
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-gray-950/90 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Link to="/" className="text-2xl font-bold text-white flex items-center gap-2 hover:text-emerald-400 transition-colors">
                <span className="text-3xl">🌳</span>
                <span>EcoScan</span>
              </Link>
              <div className="px-3 py-1 bg-emerald-600/20 border border-emerald-500 rounded-full">
                <span className="text-xs text-emerald-400 font-medium">Documentation</span>
              </div>
            </div>
            <Link
              to="/"
              className="px-4 py-2 rounded-md text-sm font-medium transition-all text-gray-400 hover:text-white hover:bg-gray-800"
            >
              ← Back to App
            </Link>
          </div>
        </header>

        <div className="flex-1 flex max-w-7xl mx-auto w-full">
          {/* Sidebar Navigation */}
          <aside className="w-64 border-r border-gray-800 bg-gray-900/50 p-6 overflow-y-auto">
            <nav className="space-y-2">
              {docSections.map((section) => {
                const isActive = currentPath === section.path || (section.path === '/docs' && currentPath === '/docs');
                return (
                  <Link
                    key={section.path}
                    to={section.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`}
                  >
                    <span className="text-lg">{section.icon}</span>
                    <span>{section.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 p-6 overflow-y-auto">
            <div className="glass-panel rounded-xl p-8 max-w-4xl">
              <Routes>
                <Route index element={<OverviewPage />} />
                <Route path="quick-start" element={<QuickStartPage />} />
                <Route path="architecture" element={<ArchitecturePage />} />
                <Route path="api" element={<APIPage />} />
                <Route path="deployment" element={<DeploymentPage />} />
                <Route path="cost-estimation" element={<CostEstimationPage />} />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DocsPage;
