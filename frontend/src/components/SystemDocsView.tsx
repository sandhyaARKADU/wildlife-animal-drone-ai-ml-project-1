import React, { useState } from 'react';

type Section = 'overview' | 'architecture' | 'user-flow' | 'data-flow' | 'database' | 'services' | 'scaling';
type ColorName = 'blue' | 'emerald' | 'purple' | 'yellow' | 'orange' | 'cyan' | 'green';

interface SystemDocsViewProps {
  onClose?: () => void;
}

// Color mapping helper with static Tailwind classes
const getColorClasses = (color: ColorName) => {
  const colors: Record<ColorName, {
    bg: string;
    bgLight: string;
    bgHover: string;
    border: string;
    text: string;
    textLight: string;
    gradient: string;
    shadow: string;
  }> = {
    blue: {
      bg: 'bg-blue-500',
      bgLight: 'bg-blue-500/20',
      bgHover: 'bg-blue-500/30',
      border: 'border-blue-500/50',
      text: 'text-blue-400',
      textLight: 'text-blue-200',
      gradient: 'from-blue-500/30 to-blue-600/20',
      shadow: 'shadow-blue-500/30',
    },
    emerald: {
      bg: 'bg-emerald-500',
      bgLight: 'bg-emerald-500/20',
      bgHover: 'bg-emerald-500/30',
      border: 'border-emerald-500/50',
      text: 'text-emerald-400',
      textLight: 'text-emerald-200',
      gradient: 'from-emerald-500/30 to-emerald-600/20',
      shadow: 'shadow-emerald-500/30',
    },
    purple: {
      bg: 'bg-purple-500',
      bgLight: 'bg-purple-500/20',
      bgHover: 'bg-purple-500/30',
      border: 'border-purple-500/50',
      text: 'text-purple-400',
      textLight: 'text-purple-200',
      gradient: 'from-purple-500/30 to-purple-600/20',
      shadow: 'shadow-purple-500/30',
    },
    yellow: {
      bg: 'bg-yellow-500',
      bgLight: 'bg-yellow-500/20',
      bgHover: 'bg-yellow-500/30',
      border: 'border-yellow-500/50',
      text: 'text-yellow-400',
      textLight: 'text-yellow-200',
      gradient: 'from-yellow-500/30 to-yellow-600/20',
      shadow: 'shadow-yellow-500/30',
    },
    orange: {
      bg: 'bg-orange-500',
      bgLight: 'bg-orange-500/20',
      bgHover: 'bg-orange-500/30',
      border: 'border-orange-500/50',
      text: 'text-orange-400',
      textLight: 'text-orange-200',
      gradient: 'from-orange-500/30 to-orange-600/20',
      shadow: 'shadow-orange-500/30',
    },
    cyan: {
      bg: 'bg-cyan-500',
      bgLight: 'bg-cyan-500/20',
      bgHover: 'bg-cyan-500/30',
      border: 'border-cyan-500/50',
      text: 'text-cyan-400',
      textLight: 'text-cyan-200',
      gradient: 'from-cyan-500/30 to-cyan-600/20',
      shadow: 'shadow-cyan-500/30',
    },
    green: {
      bg: 'bg-green-500',
      bgLight: 'bg-green-500/20',
      bgHover: 'bg-green-500/30',
      border: 'border-green-500/50',
      text: 'text-green-400',
      textLight: 'text-green-200',
      gradient: 'from-green-500/30 to-green-600/20',
      shadow: 'shadow-green-500/30',
    },
  };
  
  return colors[color] || colors.blue;
};

const SystemDocsView: React.FC<SystemDocsViewProps> = ({ onClose }) => {
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const toggleCard = (cardId: string) => {
    setExpandedCard(expandedCard === cardId ? null : cardId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with Close Button */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3 tracking-tight">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
                System Documentation
              </h1>
              <p className="text-gray-400 text-sm md:text-base">Complete system design, architecture, scaling, and data flow documentation</p>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-emerald-500/50 rounded-lg transition-all text-sm text-gray-300 hover:text-white cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7"></path>
                </svg>
                Back to App
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'overview', label: 'Overview', icon: '📋' },
            { id: 'architecture', label: 'Architecture', icon: '🏗️' },
            { id: 'scaling', label: 'Scaling & Production', icon: '🚀' },
            { id: 'user-flow', label: 'User Flow', icon: '👤' },
            { id: 'data-flow', label: 'Data Flow', icon: '🔄' },
            { id: 'database', label: 'Database', icon: '🗄️' },
            { id: 'services', label: 'Services', icon: '⚙️' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as Section)}
              className={`px-4 py-2.5 rounded-lg font-semibold text-sm transition-all cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Sections */}
        <div className="space-y-6">
          {/* Overview Section */}
          {activeSection === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="glass-panel rounded-xl p-6 hover:scale-105 transition-transform">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-400">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">System Purpose</h3>
                </div>
                <p className="text-gray-300 leading-relaxed">
                  This is an AI-powered wildlife detection and tracking system designed to analyze drone footage
                  and identify animals in their natural habitat. The system processes video and image data to detect,
                  classify, and track wildlife with geographic location mapping.
                </p>
              </div>

              <div className="glass-panel rounded-xl p-6 hover:scale-105 transition-transform">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-400">
                      <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                      <path d="M2 17l10 5 10-5M2 12l10 5 10-5"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">Tech Stack</h3>
                </div>
                <div className="space-y-2 text-gray-300">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>Frontend: React + TypeScript + Vite</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>Backend: FastAPI + Python</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>Database: MySQL 8.0+</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>AI: Google Gemini API</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>Maps: Google Maps Platform</span>
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-xl p-6 hover:scale-105 transition-transform">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-400">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                      <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                      <line x1="12" y1="22.08" x2="12" y2="12"></line>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">Key Features</h3>
                </div>
                <ul className="space-y-2 text-gray-300">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">✓</span>
                    <span>Real-time wildlife detection from drone footage</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">✓</span>
                    <span>Cloud storage integration (Drive, S3, Azure)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">✓</span>
                    <span>Interactive Google Maps with location tracking</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">✓</span>
                    <span>Mission-based analysis workflow</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">✓</span>
                    <span>Comprehensive analytics and reporting</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Architecture Section with Connected Services */}
          {activeSection === 'architecture' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🏗️</span>
                  System Architecture
                </h2>
                
                {/* Architecture Diagram with Connections */}
                <div className="bg-gray-900/50 rounded-xl p-6 md:p-8 mb-6 overflow-x-auto">
                  <div className="min-w-[900px]">
                    {/* Frontend Layer */}
                    <div className="mb-8">
                      <h3 className="text-lg font-bold text-blue-400 mb-4 flex items-center gap-2">
                        <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                        Frontend Layer (React + TypeScript)
                      </h3>
                      <div className="grid grid-cols-4 gap-4">
                        {[
                          { icon: '📱', title: 'Dashboard', desc: 'Live Operations' },
                          { icon: '📊', title: 'Analytics', desc: 'Data Insights' },
                          { icon: '📄', title: 'Reports', desc: 'Mission History' },
                          { icon: '🗺️', title: 'Maps', desc: 'Location View' },
                        ].map((comp) => (
                          <div key={comp.title} className="bg-blue-500/20 border-2 border-blue-500/50 rounded-xl p-4 text-center hover:bg-blue-500/30 transition-all shadow-lg">
                            <div className="text-3xl mb-2">{comp.icon}</div>
                            <div className="text-sm font-bold text-white">{comp.title}</div>
                            <div className="text-xs text-gray-300 mt-1">{comp.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Connection Arrow */}
                    <div className="flex justify-center mb-6">
                      <div className="w-1 h-12 bg-gradient-to-b from-blue-500 to-emerald-500 rounded-full"></div>
                    </div>

                    {/* API Gateway */}
                    <div className="mb-8 flex justify-center">
                      <div className="bg-gradient-to-r from-emerald-500/30 to-blue-500/30 border-2 border-emerald-400/60 rounded-xl p-6 px-12 shadow-lg hover:scale-105 transition-transform">
                        <div className="text-2xl font-bold text-white mb-2 flex items-center justify-center gap-2">
                          <span>🌐</span>
                          API Gateway (FastAPI)
                        </div>
                        <div className="text-sm text-gray-300 text-center">RESTful API Endpoints</div>
                      </div>
                    </div>

                    {/* Connection Arrow */}
                    <div className="flex justify-center mb-6">
                      <div className="w-1 h-12 bg-gradient-to-b from-emerald-500 to-purple-500 rounded-full"></div>
                    </div>

                    {/* Backend Services */}
                    <div className="mb-8">
                      <h3 className="text-lg font-bold text-emerald-400 mb-4 flex items-center gap-2">
                        <span className="w-3 h-3 bg-emerald-500 rounded-full"></span>
                        Backend Services (FastAPI)
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        {[
                          { icon: '🔐', title: 'Auth Service', desc: ['JWT Authentication', 'User Management'] },
                          { icon: '🤖', title: 'AI Analysis', desc: ['Gemini API Integration', 'Image Processing'] },
                          { icon: '📦', title: 'Storage', desc: ['Cloud Integration', 'File Management'] },
                        ].map((service) => (
                          <div key={service.title} className="bg-emerald-500/20 border-2 border-emerald-500/50 rounded-xl p-5 hover:bg-emerald-500/30 transition-all shadow-lg">
                            <div className="text-2xl mb-2">{service.icon}</div>
                            <div className="text-base font-bold text-white mb-2">{service.title}</div>
                            {service.desc.map((d, i) => (
                              <div key={i} className="text-xs text-gray-300">{d}</div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Connection Arrow */}
                    <div className="flex justify-center mb-6">
                      <div className="w-1 h-12 bg-gradient-to-b from-emerald-500 to-purple-500 rounded-full"></div>
                    </div>

                    {/* Database */}
                    <div className="mb-8 flex justify-center">
                      <div className="bg-gradient-to-r from-purple-500/30 to-purple-600/20 border-2 border-purple-400/60 rounded-xl p-6 px-12 shadow-lg hover:scale-105 transition-transform">
                        <div className="text-2xl font-bold text-white mb-2 flex items-center justify-center gap-2">
                          <span>🗄️</span>
                          MySQL Database
                        </div>
                        <div className="text-sm text-gray-300 text-center">Data Persistence Layer</div>
                      </div>
                    </div>

                    {/* Connection Arrow */}
                    <div className="flex justify-center mb-6">
                      <div className="w-1 h-12 bg-gradient-to-b from-purple-500 to-yellow-500 rounded-full"></div>
                    </div>

                    {/* External Services */}
                    <div>
                      <h3 className="text-lg font-bold text-yellow-400 mb-4 flex items-center gap-2">
                        <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                        External Services
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        {[
                          { icon: '🤖', title: 'Google Gemini', desc: 'AI Detection' },
                          { icon: '🗺️', title: 'Google Maps', desc: 'Location Services' },
                          { icon: '☁️', title: 'Cloud Storage', desc: 'Drive/S3/Azure' },
                        ].map((ext) => (
                          <div key={ext.title} className="bg-yellow-500/20 border-2 border-yellow-500/50 rounded-xl p-4 text-center hover:bg-yellow-500/30 transition-all shadow-lg">
                            <div className="text-3xl mb-2">{ext.icon}</div>
                            <div className="text-sm font-bold text-white">{ext.title}</div>
                            <div className="text-xs text-gray-300 mt-1">{ext.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Architecture Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                    <h4 className="font-bold text-white mb-3 text-lg">Frontend Architecture</h4>
                    <ul className="text-sm text-gray-300 space-y-2">
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>React 19 with TypeScript</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Vite for build tooling</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Tailwind CSS for styling</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Component-based architecture</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>State management with React Hooks</span>
                      </li>
                    </ul>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                    <h4 className="font-bold text-white mb-3 text-lg">Backend Architecture</h4>
                    <ul className="text-sm text-gray-300 space-y-2">
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>FastAPI async framework</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>SQLAlchemy 2.0 ORM</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>RESTful API design</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>JWT authentication</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>CORS middleware</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Flow Section with Connected Steps */}
          {activeSection === 'user-flow' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>👤</span>
                  User Flow & Workflow
                </h2>

                {/* User Flow Diagram with Visual Connections */}
                <div className="bg-gray-900/50 rounded-xl p-6 md:p-8 mb-6 overflow-x-auto">
                  <div className="min-w-[1000px]">
                    <div className="flex items-center justify-between">
                      {/* Step 1: Login/Register */}
                      <div className="flex flex-col items-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-2xl mb-4 shadow-xl border-4 border-blue-300">
                          1
                        </div>
                        <div className="bg-gradient-to-br from-blue-500/30 to-blue-600/20 border-2 border-blue-400/60 rounded-xl p-5 w-64 text-center hover:bg-blue-500/40 transition-all shadow-lg">
                          <div className="text-lg font-bold text-white mb-2">Login/Register</div>
                          <div className="text-xs text-gray-200">User Authentication</div>
                        </div>
                      </div>
                      {/* Connection 1 */}
                      <div className="flex-1 mx-6 relative">
                        <div className="h-2 bg-gradient-to-r from-blue-500 via-blue-400 to-emerald-500 rounded-full shadow-lg"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 rounded-full p-2 border-2 border-white/20">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-emerald-400">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                      {/* Step 2: Upload Media */}
                      <div className="flex flex-col items-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-2xl mb-4 shadow-xl border-4 border-emerald-300">
                          2
                        </div>
                        <div className="bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 border-2 border-emerald-400/60 rounded-xl p-5 w-64 text-center hover:bg-emerald-500/40 transition-all shadow-lg">
                          <div className="text-lg font-bold text-white mb-2">Upload Media</div>
                          <div className="text-xs text-gray-200">Local or Cloud</div>
                        </div>
                      </div>
                      {/* Connection 2 */}
                      <div className="flex-1 mx-6 relative">
                        <div className="h-2 bg-gradient-to-r from-emerald-500 via-emerald-400 to-purple-500 rounded-full shadow-lg"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 rounded-full p-2 border-2 border-white/20">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-purple-400">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                      {/* Step 3: AI Analysis */}
                      <div className="flex flex-col items-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-2xl mb-4 shadow-xl border-4 border-purple-300">
                          3
                        </div>
                        <div className="bg-gradient-to-br from-purple-500/30 to-purple-600/20 border-2 border-purple-400/60 rounded-xl p-5 w-64 text-center hover:bg-purple-500/40 transition-all shadow-lg">
                          <div className="text-lg font-bold text-white mb-2">AI Analysis</div>
                          <div className="text-xs text-gray-200">Gemini Processing</div>
                        </div>
                      </div>
                      {/* Connection 3 */}
                      <div className="flex-1 mx-6 relative">
                        <div className="h-2 bg-gradient-to-r from-purple-500 via-purple-400 to-yellow-500 rounded-full shadow-lg"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 rounded-full p-2 border-2 border-white/20">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-yellow-400">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                      {/* Step 4: View Results */}
                      <div className="flex flex-col items-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-white font-bold text-2xl mb-4 shadow-xl border-4 border-yellow-300">
                          4
                        </div>
                        <div className="bg-gradient-to-br from-yellow-500/30 to-yellow-600/20 border-2 border-yellow-400/60 rounded-xl p-5 w-64 text-center hover:bg-yellow-500/40 transition-all shadow-lg">
                          <div className="text-lg font-bold text-white mb-2">View Results</div>
                          <div className="text-xs text-gray-200">Map & Analytics</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed Flow Steps */}
                <div className="space-y-4">
                  {[
                    {
                      step: 1,
                      title: 'Authentication Flow',
                      description: 'User registers or logs in to access the system',
                      details: [
                        'User provides email and password',
                        'Backend validates credentials',
                        'JWT token generated and stored',
                        'Token used for subsequent API calls',
                      ],
                    },
                    {
                      step: 2,
                      title: 'Media Upload Flow',
                      description: 'User uploads video/images from local device or cloud storage',
                      details: [
                        'Select upload source (Local/Cloud)',
                        'Choose cloud provider (Drive/S3/Azure)',
                        'File validated and stored',
                        'Mission created in database',
                      ],
                    },
                    {
                      step: 3,
                      title: 'AI Processing Flow',
                      description: 'System processes media using Google Gemini AI',
                      details: [
                        'Frame extraction from video',
                        'Image sent to Gemini API',
                        'AI analyzes and detects wildlife',
                        'Results stored with bounding boxes',
                      ],
                    },
                    {
                      step: 4,
                      title: 'Results Visualization',
                      description: 'User views detections on map and analytics dashboard',
                      details: [
                        'Detections displayed on Google Maps',
                        'Species summary and statistics',
                        'Detailed reports generated',
                        'Export capabilities available',
                      ],
                    },
                  ].map((flow) => (
                    <div
                      key={flow.step}
                      className="bg-gray-800/50 rounded-xl p-5 cursor-pointer hover:bg-gray-800 transition-all border-2 border-gray-700 hover:border-emerald-500/50 hover:scale-[1.02]"
                      onClick={() => toggleCard(`flow-${flow.step}`)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 font-bold text-2xl border-2 border-emerald-500/50">
                            {flow.step}
                          </div>
                          <div>
                            <h3 className="font-bold text-white text-xl">{flow.title}</h3>
                            <p className="text-sm text-gray-300 mt-1">{flow.description}</p>
                          </div>
                        </div>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className={`text-gray-400 transition-transform duration-300 ${
                            expandedCard === `flow-${flow.step}` ? 'rotate-180' : ''
                          }`}
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </div>
                      {expandedCard === `flow-${flow.step}` && (
                        <div className="mt-5 pt-5 border-t-2 border-gray-700">
                          <ul className="space-y-3">
                            {flow.details.map((detail, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-sm text-gray-200">
                                <span className="text-emerald-400 mt-1 font-bold text-lg">→</span>
                                <span className="leading-relaxed">{detail}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Data Flow Section with Connected Pipeline */}
          {activeSection === 'data-flow' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🔄</span>
                  Data Processing Flow
                </h2>

                {/* Data Flow Diagram with Visual Connections */}
                <div className="bg-gray-900/50 rounded-xl p-6 md:p-8 mb-6">
                  <div className="space-y-6">
                    {/* Input Data */}
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-blue-500/30 to-blue-600/20 border-2 border-blue-400/60 rounded-xl p-6 flex-1 hover:bg-blue-500/40 transition-all shadow-lg">
                        <div className="font-bold text-white mb-3 text-xl flex items-center gap-3">
                          <span className="text-3xl">📥</span>
                          <span>Input Data</span>
                        </div>
                        <div className="text-sm text-gray-200">Video/Image files from local or cloud storage</div>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-gradient-to-b from-blue-500 to-emerald-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white/10">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="text-white">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Processing */}
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 border-2 border-emerald-400/60 rounded-xl p-6 flex-1 hover:bg-emerald-500/40 transition-all shadow-lg">
                        <div className="font-bold text-white mb-3 text-xl flex items-center gap-3">
                          <span className="text-3xl">⚙️</span>
                          <span>Processing</span>
                        </div>
                        <div className="text-sm text-gray-200 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>Frame extraction (for videos)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>Image preprocessing</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>Base64 encoding</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>API request preparation</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-gradient-to-b from-emerald-500 to-purple-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white/10">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="text-white">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* AI Analysis */}
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-purple-500/30 to-purple-600/20 border-2 border-purple-400/60 rounded-xl p-6 flex-1 hover:bg-purple-500/40 transition-all shadow-lg">
                        <div className="font-bold text-white mb-3 text-xl flex items-center gap-3">
                          <span className="text-3xl">🤖</span>
                          <span>AI Analysis (Gemini)</span>
                        </div>
                        <div className="text-sm text-gray-200 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-purple-400 font-bold">•</span>
                            <span>Image sent to Gemini API</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-400 font-bold">•</span>
                            <span>Object detection & classification</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-400 font-bold">•</span>
                            <span>Species identification</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-400 font-bold">•</span>
                            <span>Confidence scoring</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-400 font-bold">•</span>
                            <span>Bounding box coordinates</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-gradient-to-b from-purple-500 to-yellow-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white/10">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="text-white">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Data Storage */}
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-yellow-500/30 to-yellow-600/20 border-2 border-yellow-400/60 rounded-xl p-6 flex-1 hover:bg-yellow-500/40 transition-all shadow-lg">
                        <div className="font-bold text-white mb-3 text-xl flex items-center gap-3">
                          <span className="text-3xl">💾</span>
                          <span>Data Storage</span>
                        </div>
                        <div className="text-sm text-gray-200 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-400 font-bold">•</span>
                            <span>Detection records saved to MySQL</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-400 font-bold">•</span>
                            <span>Location data stored</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-400 font-bold">•</span>
                            <span>Thumbnails generated</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-400 font-bold">•</span>
                            <span>Mission tracking updated</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-gradient-to-b from-yellow-500 to-green-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white/10">
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="text-white">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Output & Visualization */}
                    <div className="bg-gradient-to-br from-green-500/30 to-green-600/20 border-2 border-green-400/60 rounded-xl p-6 hover:bg-green-500/40 transition-all shadow-lg">
                      <div className="font-bold text-white mb-3 text-xl flex items-center gap-3">
                        <span className="text-3xl">📤</span>
                        <span>Output & Visualization</span>
                      </div>
                      <div className="text-sm text-gray-200 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 font-bold">•</span>
                          <span>Results displayed on map</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 font-bold">•</span>
                          <span>Analytics dashboard updated</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 font-bold">•</span>
                          <span>Reports generated</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 font-bold">•</span>
                          <span>Real-time notifications</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* API Request/Response Flow with Connections */}
                <div className="bg-gray-800/50 rounded-xl p-6 border-2 border-gray-700">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></span>
                    API Request Flow
                  </h3>
                  <div className="space-y-4">
                    {/* Step 1 */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 border-2 border-blue-300 shadow-lg">
                        1
                      </div>
                      <div className="flex-1 bg-gray-900/50 rounded-lg p-4 border-2 border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-semibold text-white mb-1 text-lg">Frontend → Backend</div>
                        <div className="text-sm text-gray-300">POST /api/v1/analyze/frame - Send image data with analysis options</div>
                      </div>
                    </div>
                    <div className="flex justify-center -my-2">
                      <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-emerald-500 rounded-full"></div>
                    </div>

                    {/* Step 2 */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 border-2 border-emerald-300 shadow-lg">
                        2
                      </div>
                      <div className="flex-1 bg-gray-900/50 rounded-lg p-4 border-2 border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-semibold text-white mb-1 text-lg">Backend → Gemini API</div>
                        <div className="text-sm text-gray-300">Send base64 image with prompt for wildlife detection</div>
                      </div>
                    </div>
                    <div className="flex justify-center -my-2">
                      <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-purple-500 rounded-full"></div>
                    </div>

                    {/* Step 3 */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 border-2 border-purple-300 shadow-lg">
                        3
                      </div>
                      <div className="flex-1 bg-gray-900/50 rounded-lg p-4 border-2 border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-semibold text-white mb-1 text-lg">Gemini API → Backend</div>
                        <div className="text-sm text-gray-300">Return JSON with species, confidence, bounding boxes, behavior</div>
                      </div>
                    </div>
                    <div className="flex justify-center -my-2">
                      <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-yellow-500 rounded-full"></div>
                    </div>

                    {/* Step 4 */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 border-2 border-yellow-300 shadow-lg">
                        4
                      </div>
                      <div className="flex-1 bg-gray-900/50 rounded-lg p-4 border-2 border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-semibold text-white mb-1 text-lg">Backend → Database</div>
                        <div className="text-sm text-gray-300">Save detection, location, bounding boxes to MySQL</div>
                      </div>
                    </div>
                    <div className="flex justify-center -my-2">
                      <div className="w-1 h-6 bg-gradient-to-b from-yellow-500 to-green-500 rounded-full"></div>
                    </div>

                    {/* Step 5 */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 border-2 border-green-300 shadow-lg">
                        5
                      </div>
                      <div className="flex-1 bg-gray-900/50 rounded-lg p-4 border-2 border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-semibold text-white mb-1 text-lg">Backend → Frontend</div>
                        <div className="text-sm text-gray-300">Return detection results with location data</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Database Schema Section with Enhanced Colors */}
          {activeSection === 'database' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🗄️</span>
                  Database Schema
                </h2>

                {/* ER Diagram with Enhanced Colors and Typography */}
                <div className="bg-gray-900/50 rounded-xl p-6 md:p-8 mb-6 overflow-x-auto">
                  <div className="min-w-[1100px]">
                    <div className="grid grid-cols-4 gap-5 mb-6">
                      {/* Users Table */}
                      <div className="bg-gradient-to-br from-blue-500/40 via-blue-600/30 to-blue-700/20 border-2 border-blue-400/70 rounded-xl p-5 shadow-xl hover:shadow-blue-500/30 transition-all hover:scale-105">
                        <div className="font-bold text-blue-200 mb-4 text-center text-base uppercase tracking-wider flex items-center justify-center gap-2">
                          <span className="text-xl">👤</span>
                          <span>users</span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="bg-blue-900/60 p-2 rounded-lg border-2 border-blue-700/70 font-mono text-blue-100 font-semibold">id (PK)</div>
                          <div className="bg-blue-900/60 p-2 rounded-lg border-2 border-blue-700/70 font-mono text-blue-100 font-semibold">email (UNIQUE)</div>
                          <div className="bg-blue-900/50 p-2 rounded-lg border border-blue-700/50 text-blue-200">password_hash</div>
                          <div className="bg-blue-900/50 p-2 rounded-lg border border-blue-700/50 text-blue-200">name</div>
                          <div className="bg-blue-900/50 p-2 rounded-lg border border-blue-700/50 text-blue-200">role</div>
                          <div className="bg-blue-900/50 p-2 rounded-lg border border-blue-700/50 text-blue-200">is_active</div>
                          <div className="bg-blue-900/50 p-2 rounded-lg border border-blue-700/50 text-blue-200">created_at</div>
                        </div>
                      </div>

                      {/* Missions Table */}
                      <div className="bg-gradient-to-br from-emerald-500/40 via-emerald-600/30 to-emerald-700/20 border-2 border-emerald-400/70 rounded-xl p-5 shadow-xl hover:shadow-emerald-500/30 transition-all hover:scale-105">
                        <div className="font-bold text-emerald-200 mb-4 text-center text-base uppercase tracking-wider flex items-center justify-center gap-2">
                          <span className="text-xl">📋</span>
                          <span>missions</span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="bg-emerald-900/60 p-2 rounded-lg border-2 border-emerald-700/70 font-mono text-emerald-100 font-semibold">id (PK)</div>
                          <div className="bg-emerald-900/60 p-2 rounded-lg border-2 border-emerald-700/70 font-mono text-emerald-100 font-semibold">user_id (FK → users)</div>
                          <div className="bg-emerald-900/50 p-2 rounded-lg border border-emerald-700/50 text-emerald-200">name</div>
                          <div className="bg-emerald-900/50 p-2 rounded-lg border border-emerald-700/50 text-emerald-200">status</div>
                          <div className="bg-emerald-900/50 p-2 rounded-lg border border-emerald-700/50 text-emerald-200">source_type</div>
                          <div className="bg-emerald-900/50 p-2 rounded-lg border border-emerald-700/50 text-emerald-200">total_frames</div>
                          <div className="bg-emerald-900/50 p-2 rounded-lg border border-emerald-700/50 text-emerald-200">processed_frames</div>
                        </div>
                      </div>

                      {/* Detections Table */}
                      <div className="bg-gradient-to-br from-purple-500/40 via-purple-600/30 to-purple-700/20 border-2 border-purple-400/70 rounded-xl p-5 shadow-xl hover:shadow-purple-500/30 transition-all hover:scale-105">
                        <div className="font-bold text-purple-200 mb-4 text-center text-base uppercase tracking-wider flex items-center justify-center gap-2">
                          <span className="text-xl">🔍</span>
                          <span>detections</span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="bg-purple-900/60 p-2 rounded-lg border-2 border-purple-700/70 font-mono text-purple-100 font-semibold">id (PK)</div>
                          <div className="bg-purple-900/60 p-2 rounded-lg border-2 border-purple-700/70 font-mono text-purple-100 font-semibold">mission_id (FK → missions)</div>
                          <div className="bg-purple-900/50 p-2 rounded-lg border border-purple-700/50 text-purple-200">species</div>
                          <div className="bg-purple-900/50 p-2 rounded-lg border border-purple-700/50 text-purple-200">count</div>
                          <div className="bg-purple-900/50 p-2 rounded-lg border border-purple-700/50 text-purple-200">confidence</div>
                          <div className="bg-purple-900/50 p-2 rounded-lg border border-purple-700/50 text-purple-200">behavior</div>
                          <div className="bg-purple-900/50 p-2 rounded-lg border border-purple-700/50 text-purple-200">timestamp</div>
                        </div>
                      </div>

                      {/* Locations Table */}
                      <div className="bg-gradient-to-br from-yellow-500/40 via-yellow-600/30 to-yellow-700/20 border-2 border-yellow-400/70 rounded-xl p-5 shadow-xl hover:shadow-yellow-500/30 transition-all hover:scale-105">
                        <div className="font-bold text-yellow-200 mb-4 text-center text-base uppercase tracking-wider flex items-center justify-center gap-2">
                          <span className="text-xl">📍</span>
                          <span>locations</span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="bg-yellow-900/60 p-2 rounded-lg border-2 border-yellow-700/70 font-mono text-yellow-100 font-semibold">id (PK)</div>
                          <div className="bg-yellow-900/60 p-2 rounded-lg border-2 border-yellow-700/70 font-mono text-yellow-100 font-semibold">detection_id (FK → detections)</div>
                          <div className="bg-yellow-900/50 p-2 rounded-lg border border-yellow-700/50 text-yellow-200">latitude</div>
                          <div className="bg-yellow-900/50 p-2 rounded-lg border border-yellow-700/50 text-yellow-200">longitude</div>
                          <div className="bg-yellow-900/50 p-2 rounded-lg border border-yellow-700/50 text-yellow-200">altitude</div>
                          <div className="bg-yellow-900/50 p-2 rounded-lg border border-yellow-700/50 text-yellow-200">address</div>
                        </div>
                      </div>
                    </div>

                    {/* Relationships with Enhanced Visual Connections */}
                    <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-xl p-6 border-2 border-gray-600">
                      <h4 className="text-base font-bold text-white mb-5 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                        Table Relationships
                      </h4>
                      <div className="space-y-4">
                        {/* users → missions */}
                        <div className="flex items-center gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-700 hover:border-emerald-500/50 transition-all">
                          <div className="bg-gradient-to-r from-blue-500/40 to-blue-600/30 px-4 py-2.5 rounded-lg border-2 border-blue-400/60 font-mono text-sm font-bold text-blue-200">
                            users
                          </div>
                          <div className="text-emerald-400 font-bold text-lg">1:N</div>
                          <div className="flex-1 h-1 bg-gradient-to-r from-blue-500/50 via-emerald-500/50 to-emerald-500/50 rounded-full"></div>
                          <div className="bg-gradient-to-r from-emerald-500/40 to-emerald-600/30 px-4 py-2.5 rounded-lg border-2 border-emerald-400/60 font-mono text-sm font-bold text-emerald-200">
                            missions
                          </div>
                          <div className="text-gray-400 text-sm ml-2 italic">(One user has many missions)</div>
                        </div>
                        {/* missions → detections */}
                        <div className="flex items-center gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-700 hover:border-emerald-500/50 transition-all">
                          <div className="bg-gradient-to-r from-emerald-500/40 to-emerald-600/30 px-4 py-2.5 rounded-lg border-2 border-emerald-400/60 font-mono text-sm font-bold text-emerald-200">
                            missions
                          </div>
                          <div className="text-purple-400 font-bold text-lg">1:N</div>
                          <div className="flex-1 h-1 bg-gradient-to-r from-emerald-500/50 via-purple-500/50 to-purple-500/50 rounded-full"></div>
                          <div className="bg-gradient-to-r from-purple-500/40 to-purple-600/30 px-4 py-2.5 rounded-lg border-2 border-purple-400/60 font-mono text-sm font-bold text-purple-200">
                            detections
                          </div>
                          <div className="text-gray-400 text-sm ml-2 italic">(One mission has many detections)</div>
                        </div>
                        {/* detections → locations */}
                        <div className="flex items-center gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-700 hover:border-emerald-500/50 transition-all">
                          <div className="bg-gradient-to-r from-purple-500/40 to-purple-600/30 px-4 py-2.5 rounded-lg border-2 border-purple-400/60 font-mono text-sm font-bold text-purple-200">
                            detections
                          </div>
                          <div className="text-yellow-400 font-bold text-lg">1:1</div>
                          <div className="flex-1 h-1 bg-gradient-to-r from-purple-500/50 via-yellow-500/50 to-yellow-500/50 rounded-full"></div>
                          <div className="bg-gradient-to-r from-yellow-500/40 to-yellow-600/30 px-4 py-2.5 rounded-lg border-2 border-yellow-400/60 font-mono text-sm font-bold text-yellow-200">
                            locations
                          </div>
                          <div className="text-gray-400 text-sm ml-2 italic">(One detection has one location)</div>
                        </div>
                        {/* detections → bounding_boxes */}
                        <div className="flex items-center gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-700 hover:border-emerald-500/50 transition-all">
                          <div className="bg-gradient-to-r from-purple-500/40 to-purple-600/30 px-4 py-2.5 rounded-lg border-2 border-purple-400/60 font-mono text-sm font-bold text-purple-200">
                            detections
                          </div>
                          <div className="text-orange-400 font-bold text-lg">1:N</div>
                          <div className="flex-1 h-1 bg-gradient-to-r from-purple-500/50 via-orange-500/50 to-orange-500/50 rounded-full"></div>
                          <div className="bg-gradient-to-r from-orange-500/40 to-orange-600/30 px-4 py-2.5 rounded-lg border-2 border-orange-400/60 font-mono text-sm font-bold text-orange-200">
                            bounding_boxes
                          </div>
                          <div className="text-gray-400 text-sm ml-2 italic">(One detection has many bounding boxes)</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Table Details with Enhanced Typography */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {/* Users Table Card */}
                  <div
                    className="bg-gradient-to-br from-blue-500/30 to-blue-600/20 border-2 border-blue-400/60 rounded-xl p-5 cursor-pointer hover:bg-blue-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-users')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-blue-200 text-lg">users</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-blue-300 transition-transform duration-300 ${expandedCard === 'table-users' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Stores user accounts and authentication data</p>
                    {expandedCard === 'table-users' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'email', 'password_hash', 'role'].map((field) => (
                            <div key={field} className="bg-blue-900/60 p-2.5 rounded-lg border-2 border-blue-700/70 font-mono text-blue-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Missions Table Card */}
                  <div
                    className="bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 border-2 border-emerald-400/60 rounded-xl p-5 cursor-pointer hover:bg-emerald-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-missions')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-emerald-200 text-lg">missions</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-emerald-300 transition-transform duration-300 ${expandedCard === 'table-missions' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Groups detections from a single analysis session</p>
                    {expandedCard === 'table-missions' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'user_id', 'name', 'status', 'source_type'].map((field) => (
                            <div key={field} className="bg-emerald-900/60 p-2.5 rounded-lg border-2 border-emerald-700/70 font-mono text-emerald-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Detections Table Card */}
                  <div
                    className="bg-gradient-to-br from-purple-500/30 to-purple-600/20 border-2 border-purple-400/60 rounded-xl p-5 cursor-pointer hover:bg-purple-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-detections')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-purple-200 text-lg">detections</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-purple-300 transition-transform duration-300 ${expandedCard === 'table-detections' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Individual wildlife detection results</p>
                    {expandedCard === 'table-detections' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'mission_id', 'species', 'confidence', 'timestamp'].map((field) => (
                            <div key={field} className="bg-purple-900/60 p-2.5 rounded-lg border-2 border-purple-700/70 font-mono text-purple-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Locations Table Card */}
                  <div
                    className="bg-gradient-to-br from-yellow-500/30 to-yellow-600/20 border-2 border-yellow-400/60 rounded-xl p-5 cursor-pointer hover:bg-yellow-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-locations')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-yellow-200 text-lg">locations</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-yellow-300 transition-transform duration-300 ${expandedCard === 'table-locations' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Geographic coordinates for each detection</p>
                    {expandedCard === 'table-locations' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'detection_id', 'latitude', 'longitude'].map((field) => (
                            <div key={field} className="bg-yellow-900/60 p-2.5 rounded-lg border-2 border-yellow-700/70 font-mono text-yellow-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bounding Boxes Table Card */}
                  <div
                    className="bg-gradient-to-br from-orange-500/30 to-orange-600/20 border-2 border-orange-400/60 rounded-xl p-5 cursor-pointer hover:bg-orange-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-bounding_boxes')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-orange-200 text-lg">bounding_boxes</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-orange-300 transition-transform duration-300 ${expandedCard === 'table-bounding_boxes' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Bounding box coordinates for detected animals</p>
                    {expandedCard === 'table-bounding_boxes' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'detection_id', 'xmin', 'ymin', 'xmax', 'ymax'].map((field) => (
                            <div key={field} className="bg-orange-900/60 p-2.5 rounded-lg border-2 border-orange-700/70 font-mono text-orange-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Storage Configs Table Card */}
                  <div
                    className="bg-gradient-to-br from-cyan-500/30 to-cyan-600/20 border-2 border-cyan-400/60 rounded-xl p-5 cursor-pointer hover:bg-cyan-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('table-storage_configs')}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-cyan-200 text-lg">storage_configs</h3>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-cyan-300 transition-transform duration-300 ${expandedCard === 'table-storage_configs' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    <p className="text-sm text-gray-200 mb-3 leading-relaxed">Cloud storage configuration for users</p>
                    {expandedCard === 'table-storage_configs' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="font-semibold mb-3 text-white text-sm">Key Fields:</div>
                        <div className="space-y-2">
                          {['id', 'user_id', 'provider', 'credentials'].map((field) => (
                            <div key={field} className="bg-cyan-900/60 p-2.5 rounded-lg border-2 border-cyan-700/70 font-mono text-cyan-100 font-semibold text-xs">
                              {field}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Services Section with Connected Flow */}
          {activeSection === 'services' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>⚙️</span>
                  Services & API Endpoints
                </h2>

                {/* Service Cards with Enhanced Design and Visual Connections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Authentication Service */}
                  <div
                    className="bg-gradient-to-br from-blue-500/30 to-blue-600/20 border-2 border-blue-400/60 rounded-xl p-6 cursor-pointer hover:bg-blue-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-Authentication Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">🔐</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">Authentication Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Handles user registration, login, and JWT token management</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-blue-300 transition-transform duration-300 ${expandedCard === 'service-Authentication Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-Authentication Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['POST /api/v1/auth/register', 'POST /api/v1/auth/login', 'POST /api/v1/auth/refresh', 'GET /api/v1/auth/me'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* AI Analysis Service */}
                  <div
                    className="bg-gradient-to-br from-purple-500/30 to-purple-600/20 border-2 border-purple-400/60 rounded-xl p-6 cursor-pointer hover:bg-purple-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-AI Analysis Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">🤖</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">AI Analysis Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Processes images through Google Gemini API for wildlife detection</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-purple-300 transition-transform duration-300 ${expandedCard === 'service-AI Analysis Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-AI Analysis Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['POST /api/v1/analyze/frame', 'POST /api/v1/analyze/batch', 'GET /api/v1/analyze/status/{id}'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mission Service */}
                  <div
                    className="bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 border-2 border-emerald-400/60 rounded-xl p-6 cursor-pointer hover:bg-emerald-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-Mission Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">📋</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">Mission Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Manages analysis missions and tracks processing status</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-emerald-300 transition-transform duration-300 ${expandedCard === 'service-Mission Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-Mission Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['GET /api/v1/missions', 'POST /api/v1/missions', 'GET /api/v1/missions/{id}', 'PUT /api/v1/missions/{id}', 'DELETE /api/v1/missions/{id}'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Detection Service */}
                  <div
                    className="bg-gradient-to-br from-yellow-500/30 to-yellow-600/20 border-2 border-yellow-400/60 rounded-xl p-6 cursor-pointer hover:bg-yellow-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-Detection Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">🔍</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">Detection Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Retrieves and manages wildlife detection records</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-yellow-300 transition-transform duration-300 ${expandedCard === 'service-Detection Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-Detection Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['GET /api/v1/detections', 'GET /api/v1/detections/{id}', 'GET /api/v1/detections/mission/{mission_id}', 'DELETE /api/v1/detections/{id}'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Location Service */}
                  <div
                    className="bg-gradient-to-br from-orange-500/30 to-orange-600/20 border-2 border-orange-400/60 rounded-xl p-6 cursor-pointer hover:bg-orange-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-Location Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">📍</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">Location Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Provides geographic data and GeoJSON for map visualization</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-orange-300 transition-transform duration-300 ${expandedCard === 'service-Location Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-Location Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['GET /api/v1/locations', 'GET /api/v1/locations/detection/{detection_id}', 'GET /api/v1/locations/geojson'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Storage Service */}
                  <div
                    className="bg-gradient-to-br from-cyan-500/30 to-cyan-600/20 border-2 border-cyan-400/60 rounded-xl p-6 cursor-pointer hover:bg-cyan-500/40 transition-all hover:scale-105 shadow-lg"
                    onClick={() => toggleCard('service-Storage Service')}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-4xl">☁️</div>
                        <div>
                          <h3 className="font-bold text-white text-lg">Storage Service</h3>
                          <p className="text-sm text-gray-200 mt-1 leading-relaxed">Manages cloud storage integrations (Drive, S3, Azure)</p>
                        </div>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-cyan-300 transition-transform duration-300 ${expandedCard === 'service-Storage Service' ? 'rotate-180' : ''}`}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                    {expandedCard === 'service-Storage Service' && (
                      <div className="mt-4 pt-4 border-t-2 border-gray-700">
                        <div className="text-sm font-semibold text-white mb-3">API Endpoints:</div>
                        <div className="space-y-2">
                          {['GET /api/v1/storage/configs', 'POST /api/v1/storage/configs', 'POST /api/v1/storage/upload', 'GET /api/v1/storage/files'].map((endpoint) => (
                            <div key={endpoint} className="bg-gray-900/70 p-3 rounded-lg font-mono text-xs text-gray-200 border border-gray-700 hover:border-emerald-500/50 transition-all">
                              {endpoint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* External Services with Connections */}
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-xl font-bold text-white mb-5">External Services Integration</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {[
                    {
                      name: 'Google Gemini AI',
                      description: 'AI model for wildlife detection and classification',
                      usage: 'Image analysis, species identification, confidence scoring',
                      icon: '🤖',
                    },
                    {
                      name: 'Google Maps Platform',
                      description: 'Interactive maps and location services',
                      usage: 'Map rendering, geocoding, marker placement',
                      icon: '🗺️',
                    },
                    {
                      name: 'Cloud Storage',
                      description: 'File storage from multiple providers',
                      usage: 'Google Drive, AWS S3, Azure Blob Storage',
                      icon: '☁️',
                    },
                  ].map((service) => (
                    <div key={service.name} className="bg-gray-800/50 rounded-xl p-5 border-2 border-gray-700 hover:border-emerald-500/50 transition-all hover:scale-105">
                      <div className="text-3xl mb-3">{service.icon}</div>
                      <h4 className="font-bold text-white mb-2 text-lg">{service.name}</h4>
                      <p className="text-sm text-gray-300 mb-2">{service.description}</p>
                      <p className="text-xs text-gray-400">{service.usage}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* NEW: Scaling & Production Section */}
          {activeSection === 'scaling' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🚀</span>
                  Scaling & Production Architecture
                </h2>

                {/* POC vs Production Comparison */}
                <div className="bg-gray-900/50 rounded-xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span className="w-3 h-3 bg-emerald-400 rounded-full"></span>
                    POC vs Production Comparison
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Current POC */}
                    <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border-2 border-yellow-400/40 rounded-xl p-5">
                      <h4 className="font-bold text-yellow-200 mb-4 text-lg flex items-center gap-2">
                        <span>🔬</span>
                        Current POC
                      </h4>
                      <div className="space-y-3 text-sm text-gray-200">
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Client-side processing only</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>localStorage (5MB limit)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Gemini API from browser</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>1 video at a time</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Manual processing</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>No cost optimization</span>
                        </div>
                      </div>
                    </div>

                    {/* Production System */}
                    <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border-2 border-emerald-400/40 rounded-xl p-5">
                      <h4 className="font-bold text-emerald-200 mb-4 text-lg flex items-center gap-2">
                        <span>🏭</span>
                        Production System
                      </h4>
                      <div className="space-y-3 text-sm text-gray-200">
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>Distributed processing (2-50 workers)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>Cloud database (unlimited)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>Secure backend API + Custom models</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>1000s of videos simultaneously</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>Automated batch processing</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-emerald-400">✓</span>
                          <span>Cost controls & adaptive sampling</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scaling Features */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                  {/* Bulk Processing */}
                  <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 border-2 border-blue-400/40 rounded-xl p-5 hover:scale-105 transition-all">
                    <div className="text-4xl mb-3">📦</div>
                    <h3 className="font-bold text-blue-200 text-lg mb-2">Bulk Processing</h3>
                    <p className="text-sm text-gray-300 mb-4">Handle thousands of videos simultaneously</p>
                    <div className="space-y-2">
                      {['Queue-based architecture', 'Auto-scaling workers', 'Storage watchers', 'Batch job management'].map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-gray-200">
                          <span className="text-blue-400">•</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Custom Models */}
                  <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 border-2 border-purple-400/40 rounded-xl p-5 hover:scale-105 transition-all">
                    <div className="text-4xl mb-3">🤖</div>
                    <h3 className="font-bold text-purple-200 text-lg mb-2">Custom Models</h3>
                    <p className="text-sm text-gray-300 mb-4">Train species-specific AI models</p>
                    <div className="space-y-2">
                      {['YOLOv8 training', 'Model versioning', 'A/B testing', 'Performance monitoring'].map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-gray-200">
                          <span className="text-purple-400">•</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Precise GPS */}
                  <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border-2 border-emerald-400/40 rounded-xl p-5 hover:scale-105 transition-all">
                    <div className="text-4xl mb-3">🗺️</div>
                    <h3 className="font-bold text-emerald-200 text-lg mb-2">Precise GPS</h3>
                    <p className="text-sm text-gray-300 mb-4">Accurate mapping on Google Maps</p>
                    <div className="space-y-2">
                      {['Multi-source GPS', 'Coordinate refinement', 'Movement tracking', 'Heatmap generation'].map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-gray-200">
                          <span className="text-emerald-400">•</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Production Architecture Diagram */}
                <div className="bg-gray-900/50 rounded-xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-white mb-5">Production Architecture</h3>
                  <div className="space-y-4">
                    {/* Frontend */}
                    <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 border-2 border-blue-400/40 rounded-lg p-4">
                      <div className="font-bold text-blue-200 mb-2">Frontend Layer</div>
                      <div className="text-sm text-gray-300">React UI → CDN Distribution → Global Access</div>
                    </div>

                    {/* Arrow */}
                    <div className="flex justify-center">
                      <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-emerald-500 rounded-full"></div>
                    </div>

                    {/* API Gateway */}
                    <div className="bg-gradient-to-r from-emerald-500/20 to-emerald-600/10 border-2 border-emerald-400/40 rounded-lg p-4">
                      <div className="font-bold text-emerald-200 mb-2">API Gateway & Load Balancer</div>
                      <div className="text-sm text-gray-300">FastAPI (2-10 instances) → Auto-scaling based on load</div>
                    </div>

                    {/* Arrow */}
                    <div className="flex justify-center">
                      <div className="w-1 h-8 bg-gradient-to-b from-emerald-500 to-purple-500 rounded-full"></div>
                    </div>

                    {/* Worker Pool */}
                    <div className="bg-gradient-to-r from-purple-500/20 to-purple-600/10 border-2 border-purple-400/40 rounded-lg p-4">
                      <div className="font-bold text-purple-200 mb-2">Worker Pool (Kubernetes)</div>
                      <div className="text-sm text-gray-300 space-y-1">
                        <div>• Frame Extraction Workers (CPU): 2-50 pods</div>
                        <div>• AI Inference Workers (GPU): 1-10 pods</div>
                        <div>• Post-processing Workers (CPU): 2-20 pods</div>
                      </div>
                    </div>

                    {/* Arrow */}
                    <div className="flex justify-center">
                      <div className="w-1 h-8 bg-gradient-to-b from-purple-500 to-yellow-500 rounded-full"></div>
                    </div>

                    {/* Data Layer */}
                    <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/10 border-2 border-yellow-400/40 rounded-lg p-4">
                      <div className="font-bold text-yellow-200 mb-2">Data Layer</div>
                      <div className="text-sm text-gray-300 space-y-1">
                        <div>• PostgreSQL/MySQL (managed, replicated)</div>
                        <div>• Redis (job queue + caching)</div>
                        <div>• S3/GCS (object storage)</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cost Estimates */}
                <div className="bg-gray-900/50 rounded-xl p-6">
                  <h3 className="text-xl font-bold text-white mb-5">Cost Estimates (Monthly)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                      {
                        scale: 'Small Scale',
                        videos: '100 videos/day',
                        cost: '$100-200',
                        breakdown: ['Compute: $50-100', 'Storage: $10-20', 'AI API: $20-50']
                      },
                      {
                        scale: 'Medium Scale',
                        videos: '1000 videos/day',
                        cost: '$800-1500',
                        breakdown: ['Compute: $500-800', 'Storage: $100-200', 'AI API: $200-500']
                      },
                      {
                        scale: 'Large Scale',
                        videos: '10,000 videos/day',
                        cost: '$5000-10,000',
                        breakdown: ['Compute: $2000-4000', 'Storage: $500-1000', 'AI API: $2000-5000']
                      }
                    ].map((tier) => (
                      <div key={tier.scale} className="bg-gray-800/50 rounded-xl p-5 border border-gray-700 hover:border-emerald-500/50 transition-all">
                        <h4 className="font-bold text-white mb-2 text-lg">{tier.scale}</h4>
                        <div className="text-sm text-gray-400 mb-3">{tier.videos}</div>
                        <div className="text-2xl font-bold text-emerald-400 mb-4">{tier.cost}</div>
                        <div className="space-y-1">
                          {tier.breakdown.map((item, i) => (
                            <div key={i} className="text-xs text-gray-300">{item}</div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <p className="text-sm text-blue-200">
                      💡 <strong>Cost Optimization:</strong> Custom models can reduce AI API costs by 60-80%. Adaptive frame sampling can reduce compute costs by 40-60%.
                    </p>
                  </div>
                </div>

                {/* Implementation Roadmap */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5">Implementation Roadmap</h3>
                  <div className="space-y-4">
                    {/* Phase 1 */}
                    <div className="bg-blue-500/10 border-l-4 border-blue-500 rounded-r-lg p-5">
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="font-bold text-blue-200 text-lg">Phase 1: Bulk Processing</h4>
                        <span className="text-sm text-gray-400">4-6 weeks</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {['Queue & worker setup', 'Batch API', 'Kubernetes deployment', 'Monitoring & alerts'].map((task, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                            <span className="text-blue-400">→</span>
                            <span>{task}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Phase 2 */}
                    <div className="bg-purple-500/10 border-l-4 border-purple-500 rounded-r-lg p-5">
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="font-bold text-purple-200 text-lg">Phase 2: Custom Models</h4>
                        <span className="text-sm text-gray-400">6-8 weeks</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {['Training infrastructure', 'YOLOv8 pipeline', 'Model registry', 'Deployment automation'].map((task, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                            <span className="text-purple-400">→</span>
                            <span>{task}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Phase 3 */}
                    <div className="bg-emerald-500/10 border-l-4 border-emerald-500 rounded-r-lg p-5">
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="font-bold text-emerald-200 text-lg">Phase 3: GPS Enhancement</h4>
                        <span className="text-sm text-gray-400">4 weeks</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {['Multi-source GPS', 'Coordinate refinement', 'Movement tracking', 'Advanced mapping'].map((task, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                            <span className="text-emerald-400">→</span>
                            <span>{task}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Infrastructure Scaling Strategy */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span>🏗️</span>
                    Infrastructure Scaling Strategy
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                    {/* Horizontal Scaling */}
                    <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-xl p-5">
                      <h4 className="font-bold text-blue-200 mb-3 text-lg flex items-center gap-2">
                        <span>↔️</span>
                        Horizontal Scaling
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-blue-400 mt-1">•</span>
                          <span><strong>API Servers:</strong> Load balanced (2-10 instances)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-blue-400 mt-1">•</span>
                          <span><strong>Workers:</strong> Auto-scale based on queue depth</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-blue-400 mt-1">•</span>
                          <span><strong>Database:</strong> Read replicas for queries</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-blue-400 mt-1">•</span>
                          <span><strong>Cache:</strong> Redis cluster (3-5 nodes)</span>
                        </div>
                      </div>
                    </div>

                    {/* Vertical Scaling */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-xl p-5">
                      <h4 className="font-bold text-purple-200 mb-3 text-lg flex items-center gap-2">
                        <span>↕️</span>
                        Vertical Scaling
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span><strong>CPU Workers:</strong> 2-4 vCPU, 4-8GB RAM</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span><strong>GPU Workers:</strong> 4-8 vCPU, 16-32GB RAM, T4 GPU</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span><strong>Database:</strong> 8-16 vCPU, 32-64GB RAM</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span><strong>Redis:</strong> 2-4 vCPU, 4-16GB RAM</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Auto-scaling Triggers */}
                  <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                    <h4 className="font-bold text-white mb-4 text-lg">Auto-scaling Triggers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <div className="text-sm font-semibold text-emerald-400">CPU Utilization</div>
                        <div className="text-xs text-gray-400">Scale up: &gt; 70%</div>
                        <div className="text-xs text-gray-400">Scale down: &lt; 30%</div>
                      </div>
                      <div className="space-y-2">
                        <div className="text-sm font-semibold text-emerald-400">Queue Depth</div>
                        <div className="text-xs text-gray-400">Scale up: &gt; 1000 jobs</div>
                        <div className="text-xs text-gray-400">Scale down: &lt; 100 jobs</div>
                      </div>
                      <div className="space-y-2">
                        <div className="text-sm font-semibold text-emerald-400">Response Time</div>
                        <div className="text-xs text-gray-400">Scale up: &gt; 500ms p95</div>
                        <div className="text-xs text-gray-400">Scale down: &lt; 200ms p95</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Future Planning & Technology Evolution */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span>🔮</span>
                    Future Planning & Technology Evolution
                  </h3>

                  {/* Short-term (3-6 months) */}
                  <div className="mb-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="px-3 py-1 bg-blue-500/20 border border-blue-500/50 rounded-full text-blue-300 text-sm font-semibold">
                        Q1-Q2 2025
                      </div>
                      <h4 className="font-bold text-white text-lg">Short-term Goals</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          title: 'Real-time Processing',
                          items: ['RTSP/WebRTC integration', 'Live drone feed analysis', 'Real-time alerts', 'WebSocket notifications']
                        },
                        {
                          title: 'Advanced Analytics',
                          items: ['ML-powered insights', 'Population trends', 'Behavior patterns', 'Migration tracking']
                        },
                        {
                          title: 'Multi-tenancy',
                          items: ['Organization isolation', 'Role-based access', 'Custom branding', 'API rate limits']
                        },
                        {
                          title: 'Mobile Support',
                          items: ['Progressive Web App', 'Offline capabilities', 'Push notifications', 'Field data collection']
                        }
                      ].map((goal) => (
                        <div key={goal.title} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                          <h5 className="font-bold text-white mb-3 text-base">{goal.title}</h5>
                          <div className="space-y-1">
                            {goal.items.map((item, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                                <span className="text-blue-400">→</span>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mid-term (6-12 months) */}
                  <div className="mb-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="px-3 py-1 bg-purple-500/20 border border-purple-500/50 rounded-full text-purple-300 text-sm font-semibold">
                        Q3-Q4 2025
                      </div>
                      <h4 className="font-bold text-white text-lg">Mid-term Goals</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          title: 'Edge Computing',
                          items: ['On-drone processing', 'Edge AI models', 'Offline mode', 'Local caching']
                        },
                        {
                          title: 'Advanced Models',
                          items: ['Species-specific models', 'Behavior classification', 'Age/health detection', 'Individual identification']
                        },
                        {
                          title: 'Integration Hub',
                          items: ['REST API', 'GraphQL support', 'Webhooks', 'Third-party connectors']
                        },
                        {
                          title: 'Enterprise Features',
                          items: ['SSO/SAML', 'Audit logging', 'Compliance reports', 'SLA guarantees']
                        }
                      ].map((goal) => (
                        <div key={goal.title} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                          <h5 className="font-bold text-white mb-3 text-base">{goal.title}</h5>
                          <div className="space-y-1">
                            {goal.items.map((item, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                                <span className="text-purple-400">→</span>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Long-term (12+ months) */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/50 rounded-full text-emerald-300 text-sm font-semibold">
                        2026+
                      </div>
                      <h4 className="font-bold text-white text-lg">Long-term Vision</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        {
                          title: 'AI Evolution',
                          items: ['Autonomous monitoring', 'Predictive analytics', 'Self-learning models', 'Multi-modal AI']
                        },
                        {
                          title: 'Global Scale',
                          items: ['Multi-region deployment', 'CDN integration', 'Edge POP network', 'Global load balancing']
                        },
                        {
                          title: 'Research Platform',
                          items: ['Data sharing', 'Collaborative tools', 'Research API', 'Academic partnerships']
                        }
                      ].map((goal) => (
                        <div key={goal.title} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                          <h5 className="font-bold text-white mb-3 text-base">{goal.title}</h5>
                          <div className="space-y-1">
                            {goal.items.map((item, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                                <span className="text-emerald-400">→</span>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Performance Optimization */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span>⚡</span>
                    Performance Optimization
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Database Optimization */}
                    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                      <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                        <span className="text-yellow-400">🗄️</span>
                        Database Optimization
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Index optimization for frequent queries</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Query result caching (Redis)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Connection pooling (100+ connections)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Partitioning by date/mission</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-yellow-400">•</span>
                          <span>Archive old data to cold storage</span>
                        </div>
                      </div>
                    </div>

                    {/* API Optimization */}
                    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                      <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                        <span className="text-cyan-400">🚀</span>
                        API Optimization
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-cyan-400">•</span>
                          <span>Response compression (gzip/brotli)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-cyan-400">•</span>
                          <span>Pagination for large datasets</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-cyan-400">•</span>
                          <span>GraphQL for flexible queries</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-cyan-400">•</span>
                          <span>Rate limiting per user/API key</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-cyan-400">•</span>
                          <span>CDN for static assets</span>
                        </div>
                      </div>
                    </div>

                    {/* Processing Optimization */}
                    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                      <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                        <span className="text-green-400">⚙️</span>
                        Processing Optimization
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          <span>Adaptive frame sampling (2-10s intervals)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          <span>Batch processing (multiple frames at once)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          <span>Frame deduplication (hash-based)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          <span>GPU utilization monitoring</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          <span>Parallel video processing</span>
                        </div>
                      </div>
                    </div>

                    {/* ML Model Optimization */}
                    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                      <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                        <span className="text-purple-400">🤖</span>
                        ML Model Optimization
                      </h4>
                      <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>Model quantization (INT8/FP16)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>TensorRT optimization for GPU</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>ONNX runtime for cross-platform</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>Model pruning (reduce size by 40%)</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>Ensemble models for accuracy</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Monitoring & Observability */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span>📊</span>
                    Monitoring & Observability
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
                    {/* Metrics */}
                    <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-xl p-5">
                      <h4 className="font-bold text-blue-200 mb-3">Metrics (Prometheus)</h4>
                      <div className="space-y-2 text-xs text-gray-300">
                        <div>• API response times (p50, p95, p99)</div>
                        <div>• Worker processing rates</div>
                        <div>• Queue depths & wait times</div>
                        <div>• Database query performance</div>
                        <div>• GPU/CPU utilization</div>
                        <div>• Error rates by endpoint</div>
                      </div>
                    </div>

                    {/* Logging */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-xl p-5">
                      <h4 className="font-bold text-purple-200 mb-3">Logging (ELK Stack)</h4>
                      <div className="space-y-2 text-xs text-gray-300">
                        <div>• Structured JSON logging</div>
                        <div>• Request/response tracking</div>
                        <div>• Error stack traces</div>
                        <div>• Audit logs (who, what, when)</div>
                        <div>• Security events</div>
                        <div>• Performance bottlenecks</div>
                      </div>
                    </div>

                    {/* Tracing */}
                    <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border border-emerald-500/30 rounded-xl p-5">
                      <h4 className="font-bold text-emerald-200 mb-3">Tracing (Jaeger)</h4>
                      <div className="space-y-2 text-xs text-gray-300">
                        <div>• Distributed request tracing</div>
                        <div>• Service dependency maps</div>
                        <div>• Latency breakdown</div>
                        <div>• Database query traces</div>
                        <div>• External API calls</div>
                        <div>• Worker job flows</div>
                      </div>
                    </div>
                  </div>

                  {/* Alerting Rules */}
                  <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
                    <h4 className="font-bold text-white mb-4">Critical Alerts</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      {[
                        { name: 'High Error Rate', threshold: '> 5% in 5 min', severity: 'Critical', color: 'red' },
                        { name: 'API Slow Response', threshold: '> 1s p95', severity: 'Warning', color: 'yellow' },
                        { name: 'Queue Backup', threshold: '> 10K jobs', severity: 'Warning', color: 'yellow' },
                        { name: 'Database Down', threshold: 'Connection failed', severity: 'Critical', color: 'red' },
                        { name: 'Worker Failures', threshold: '> 10% failure rate', severity: 'Warning', color: 'yellow' },
                        { name: 'Cost Spike', threshold: '> 150% of avg', severity: 'Warning', color: 'yellow' }
                      ].map((alert) => (
                        <div key={alert.name} className="bg-gray-900/50 rounded-lg p-3 border border-gray-700">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-white text-sm">{alert.name}</span>
                            <span className={`text-xs px-2 py-1 rounded-full ${alert.color === 'red' ? 'bg-red-500/20 text-red-300' : 'bg-yellow-500/20 text-yellow-300'}`}>
                              {alert.severity}
                            </span>
                          </div>
                          <div className="text-xs text-gray-400">{alert.threshold}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Security & Compliance */}
                <div className="bg-gray-900/50 rounded-xl p-6 mt-6">
                  <h3 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                    <span>🔒</span>
                    Security & Compliance
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Security Layers */}
                    <div className="space-y-4">
                      <div className="bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/30 rounded-xl p-5">
                        <h4 className="font-bold text-red-200 mb-3">Security Measures</h4>
                        <div className="space-y-2 text-sm text-gray-300">
                          <div className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            <span><strong>Network:</strong> HTTPS/TLS 1.3, WAF, DDoS protection</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            <span><strong>Auth:</strong> JWT tokens, OAuth 2.0, MFA support</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            <span><strong>Data:</strong> Encryption at rest (AES-256)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            <span><strong>Secrets:</strong> Vault/KMS for API keys</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            <span><strong>Access:</strong> RBAC, least privilege principle</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border border-yellow-500/30 rounded-xl p-5">
                        <h4 className="font-bold text-yellow-200 mb-3">Data Privacy</h4>
                        <div className="space-y-2 text-sm text-gray-300">
                          <div className="flex items-start gap-2">
                            <span className="text-yellow-400">•</span>
                            <span>GDPR compliance (data portability, right to deletion)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-yellow-400">•</span>
                            <span>Data retention policies (configurable)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-yellow-400">•</span>
                            <span>PII anonymization where applicable</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-yellow-400">•</span>
                            <span>Audit logging for compliance</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Compliance & Standards */}
                    <div className="space-y-4">
                      <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-xl p-5">
                        <h4 className="font-bold text-blue-200 mb-3">Disaster Recovery</h4>
                        <div className="space-y-2 text-sm text-gray-300">
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            <span><strong>Backups:</strong> Daily automated backups</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            <span><strong>RTO:</strong> Recovery Time Objective &lt; 4 hours</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            <span><strong>RPO:</strong> Recovery Point Objective &lt; 1 hour</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            <span><strong>Geo-redundancy:</strong> Multi-region replication</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400">•</span>
                            <span><strong>Failover:</strong> Automated failover to standby</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-xl p-5">
                        <h4 className="font-bold text-purple-200 mb-3">CI/CD Pipeline</h4>
                        <div className="space-y-2 text-sm text-gray-300">
                          <div className="flex items-start gap-2">
                            <span className="text-purple-400">•</span>
                            <span>Automated testing (unit, integration, e2e)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-purple-400">•</span>
                            <span>Security scanning (SAST, DAST)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-purple-400">•</span>
                            <span>Dependency vulnerability checks</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-purple-400">•</span>
                            <span>Blue-green deployments (zero downtime)</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-purple-400">•</span>
                            <span>Automated rollback on failures</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Documentation Links */}
                <div className="mt-6 bg-gradient-to-r from-emerald-500/10 to-blue-500/10 border-2 border-emerald-500/30 rounded-xl p-6">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <span>📚</span>
                    Detailed Documentation Available
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { name: 'Scaling Index', path: 'docs/SCALING_INDEX.md', desc: 'Central navigation hub' },
                      { name: 'Quick Start Scaling', path: 'docs/QUICK_START_SCALING.md', desc: 'Get started in 2-4 hours' },
                      { name: 'System Design', path: 'docs/SCALING_SYSTEM_DESIGN.md', desc: 'Complete architecture (80+ pages)' },
                      { name: 'Implementation Guide', path: 'docs/IMPLEMENTATION_GUIDE.md', desc: 'Production deployment (60+ pages)' }
                    ].map((doc) => (
                      <div key={doc.name} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:border-emerald-500/50 transition-all">
                        <div className="font-mono text-sm text-emerald-400 mb-1">{doc.path}</div>
                        <div className="font-bold text-white mb-1">{doc.name}</div>
                        <div className="text-xs text-gray-400">{doc.desc}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                    <p className="text-sm text-gray-300">
                      📖 All documentation is available in the project repository under <code className="text-emerald-400 bg-gray-900/50 px-2 py-1 rounded">/docs/</code> directory.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SystemDocsView;
