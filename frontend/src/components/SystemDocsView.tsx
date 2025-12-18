import React, { useState } from 'react';

type Section = 'overview' | 'architecture' | 'user-flow' | 'data-flow' | 'database' | 'services';

const SystemDocsView: React.FC = () => {
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const toggleCard = (cardId: string) => {
    setExpandedCard(expandedCard === cardId ? null : cardId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
              <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
              <path d="M2 17l10 5 10-5M2 12l10 5 10-5"></path>
            </svg>
            EcoScan System Documentation
          </h1>
          <p className="text-gray-400">Complete system design, architecture, and data flow documentation</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'overview', label: 'Overview', icon: '📋' },
            { id: 'architecture', label: 'Architecture', icon: '🏗️' },
            { id: 'user-flow', label: 'User Flow', icon: '👤' },
            { id: 'data-flow', label: 'Data Flow', icon: '🔄' },
            { id: 'database', label: 'Database', icon: '🗄️' },
            { id: 'services', label: 'Services', icon: '⚙️' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as Section)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeSection === tab.id
                  ? 'bg-emerald-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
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
              <div className="glass-panel rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-400">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">System Purpose</h3>
                </div>
                <p className="text-gray-300 leading-relaxed">
                  EcoScan is an AI-powered wildlife detection and tracking system designed to analyze drone footage
                  and identify animals in their natural habitat. The system processes video and image data to detect,
                  classify, and track wildlife with geographic location mapping.
                </p>
              </div>

              <div className="glass-panel rounded-xl p-6">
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

              <div className="glass-panel rounded-xl p-6">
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

          {/* Architecture Section */}
          {activeSection === 'architecture' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🏗️</span>
                  System Architecture
                </h2>
                
                {/* Architecture Diagram */}
                <div className="bg-gray-900/50 rounded-lg p-6 mb-6 overflow-x-auto">
                  <div className="min-w-[800px]">
                    {/* Frontend Layer */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-blue-400 mb-3">Frontend Layer (React + TypeScript)</h3>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">📱</div>
                          <div className="text-sm font-medium text-white">Dashboard</div>
                          <div className="text-xs text-gray-400 mt-1">Live Operations</div>
                        </div>
                        <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">📊</div>
                          <div className="text-sm font-medium text-white">Analytics</div>
                          <div className="text-xs text-gray-400 mt-1">Data Insights</div>
                        </div>
                        <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">📄</div>
                          <div className="text-sm font-medium text-white">Reports</div>
                          <div className="text-xs text-gray-400 mt-1">Mission History</div>
                        </div>
                        <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">🗺️</div>
                          <div className="text-sm font-medium text-white">Maps</div>
                          <div className="text-xs text-gray-400 mt-1">Location View</div>
                        </div>
                      </div>
                    </div>

                    {/* API Gateway */}
                    <div className="mb-6 flex justify-center">
                      <div className="bg-gradient-to-r from-emerald-500/20 to-blue-500/20 border border-emerald-500/50 rounded-lg p-4 px-8">
                        <div className="text-lg font-semibold text-white">🌐 API Gateway (FastAPI)</div>
                        <div className="text-sm text-gray-400 mt-1">RESTful API Endpoints</div>
                      </div>
                    </div>

                    {/* Backend Services */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-emerald-400 mb-3">Backend Services (FastAPI)</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4">
                          <div className="text-lg font-medium text-white mb-2">🔐 Auth Service</div>
                          <div className="text-xs text-gray-300">JWT Authentication</div>
                          <div className="text-xs text-gray-300">User Management</div>
                        </div>
                        <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4">
                          <div className="text-lg font-medium text-white mb-2">🤖 AI Analysis</div>
                          <div className="text-xs text-gray-300">Gemini API Integration</div>
                          <div className="text-xs text-gray-300">Image Processing</div>
                        </div>
                        <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4">
                          <div className="text-lg font-medium text-white mb-2">📦 Storage</div>
                          <div className="text-xs text-gray-300">Cloud Integration</div>
                          <div className="text-xs text-gray-300">File Management</div>
                        </div>
                      </div>
                    </div>

                    {/* Database */}
                    <div className="mb-6 flex justify-center">
                      <div className="bg-purple-500/20 border border-purple-500/50 rounded-lg p-4 px-8">
                        <div className="text-lg font-semibold text-white">🗄️ MySQL Database</div>
                        <div className="text-sm text-gray-400 mt-1">Data Persistence Layer</div>
                      </div>
                    </div>

                    {/* External Services */}
                    <div>
                      <h3 className="text-lg font-semibold text-yellow-400 mb-3">External Services</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">🤖</div>
                          <div className="text-sm font-medium text-white">Google Gemini</div>
                          <div className="text-xs text-gray-400">AI Detection</div>
                        </div>
                        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">🗺️</div>
                          <div className="text-sm font-medium text-white">Google Maps</div>
                          <div className="text-xs text-gray-400">Location Services</div>
                        </div>
                        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 text-center">
                          <div className="text-2xl mb-2">☁️</div>
                          <div className="text-sm font-medium text-white">Cloud Storage</div>
                          <div className="text-xs text-gray-400">Drive/S3/Azure</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Architecture Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="font-semibold text-white mb-2">Frontend Architecture</h4>
                    <ul className="text-sm text-gray-300 space-y-1">
                      <li>• React 19 with TypeScript</li>
                      <li>• Vite for build tooling</li>
                      <li>• Tailwind CSS for styling</li>
                      <li>• Component-based architecture</li>
                      <li>• State management with React Hooks</li>
                    </ul>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="font-semibold text-white mb-2">Backend Architecture</h4>
                    <ul className="text-sm text-gray-300 space-y-1">
                      <li>• FastAPI async framework</li>
                      <li>• SQLAlchemy 2.0 ORM</li>
                      <li>• RESTful API design</li>
                      <li>• JWT authentication</li>
                      <li>• CORS middleware</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Flow Section */}
          {activeSection === 'user-flow' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>👤</span>
                  User Flow & Workflow
                </h2>

                {/* User Flow Diagram */}
                <div className="bg-gray-900/50 rounded-lg p-6 mb-6 overflow-x-auto">
                  <div className="min-w-[900px]">
                    <div className="flex items-center justify-between mb-8">
                      {/* Step 1 */}
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl mb-2">
                          1
                        </div>
                        <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 w-48 text-center">
                          <div className="text-lg font-semibold text-white mb-1">Login/Register</div>
                          <div className="text-xs text-gray-300">User Authentication</div>
                        </div>
                      </div>
                      <div className="flex-1 h-1 bg-gradient-to-r from-blue-500 to-emerald-500 mx-4"></div>

                      {/* Step 2 */}
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-xl mb-2">
                          2
                        </div>
                        <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4 w-48 text-center">
                          <div className="text-lg font-semibold text-white mb-1">Upload Media</div>
                          <div className="text-xs text-gray-300">Local or Cloud</div>
                        </div>
                      </div>
                      <div className="flex-1 h-1 bg-gradient-to-r from-emerald-500 to-purple-500 mx-4"></div>

                      {/* Step 3 */}
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xl mb-2">
                          3
                        </div>
                        <div className="bg-purple-500/20 border border-purple-500/50 rounded-lg p-4 w-48 text-center">
                          <div className="text-lg font-semibold text-white mb-1">AI Analysis</div>
                          <div className="text-xs text-gray-300">Gemini Processing</div>
                        </div>
                      </div>
                      <div className="flex-1 h-1 bg-gradient-to-r from-purple-500 to-yellow-500 mx-4"></div>

                      {/* Step 4 */}
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold text-xl mb-2">
                          4
                        </div>
                        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 w-48 text-center">
                          <div className="text-lg font-semibold text-white mb-1">View Results</div>
                          <div className="text-xs text-gray-300">Map & Analytics</div>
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
                      className="bg-gray-800/50 rounded-lg p-4 cursor-pointer hover:bg-gray-800 transition-colors"
                      onClick={() => toggleCard(`flow-${flow.step}`)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center text-emerald-400 font-bold">
                            {flow.step}
                          </div>
                          <div>
                            <h3 className="font-semibold text-white">{flow.title}</h3>
                            <p className="text-sm text-gray-400">{flow.description}</p>
                          </div>
                        </div>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className={`text-gray-400 transition-transform ${
                            expandedCard === `flow-${flow.step}` ? 'rotate-180' : ''
                          }`}
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </div>
                      {expandedCard === `flow-${flow.step}` && (
                        <div className="mt-4 pt-4 border-t border-gray-700">
                          <ul className="space-y-2">
                            {flow.details.map((detail, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                                <span className="text-emerald-400 mt-1">→</span>
                                <span>{detail}</span>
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

          {/* Data Flow Section */}
          {activeSection === 'data-flow' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🔄</span>
                  Data Processing Flow
                </h2>

                {/* Data Flow Diagram */}
                <div className="bg-gray-900/50 rounded-lg p-6 mb-6">
                  <div className="space-y-6">
                    {/* Input */}
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4 flex-1">
                        <div className="font-semibold text-white mb-2">📥 Input Data</div>
                        <div className="text-sm text-gray-300">Video/Image files from local or cloud storage</div>
                      </div>
                      <div className="text-2xl">→</div>
                    </div>

                    {/* Processing */}
                    <div className="flex items-center gap-4">
                      <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4 flex-1">
                        <div className="font-semibold text-white mb-2">⚙️ Processing</div>
                        <div className="text-sm text-gray-300 space-y-1">
                          <div>• Frame extraction (for videos)</div>
                          <div>• Image preprocessing</div>
                          <div>• Base64 encoding</div>
                          <div>• API request preparation</div>
                        </div>
                      </div>
                      <div className="text-2xl">→</div>
                    </div>

                    {/* AI Analysis */}
                    <div className="flex items-center gap-4">
                      <div className="bg-purple-500/20 border border-purple-500/50 rounded-lg p-4 flex-1">
                        <div className="font-semibold text-white mb-2">🤖 AI Analysis (Gemini)</div>
                        <div className="text-sm text-gray-300 space-y-1">
                          <div>• Image sent to Gemini API</div>
                          <div>• Object detection & classification</div>
                          <div>• Species identification</div>
                          <div>• Confidence scoring</div>
                          <div>• Bounding box coordinates</div>
                        </div>
                      </div>
                      <div className="text-2xl">→</div>
                    </div>

                    {/* Storage */}
                    <div className="flex items-center gap-4">
                      <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 flex-1">
                        <div className="font-semibold text-white mb-2">💾 Data Storage</div>
                        <div className="text-sm text-gray-300 space-y-1">
                          <div>• Detection records saved to MySQL</div>
                          <div>• Location data stored</div>
                          <div>• Thumbnails generated</div>
                          <div>• Mission tracking updated</div>
                        </div>
                      </div>
                      <div className="text-2xl">→</div>
                    </div>

                    {/* Output */}
                    <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-4">
                      <div className="font-semibold text-white mb-2">📤 Output & Visualization</div>
                      <div className="text-sm text-gray-300 space-y-1">
                        <div>• Results displayed on map</div>
                        <div>• Analytics dashboard updated</div>
                        <div>• Reports generated</div>
                        <div>• Real-time notifications</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* API Request/Response Flow */}
                <div className="bg-gray-800/50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">API Request Flow</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        1
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">Frontend → Backend</div>
                        <div className="text-sm text-gray-400 mt-1">
                          POST /api/v1/analyze/frame - Send image data with analysis options
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        2
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">Backend → Gemini API</div>
                        <div className="text-sm text-gray-400 mt-1">
                          Send base64 image with prompt for wildlife detection
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        3
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">Gemini API → Backend</div>
                        <div className="text-sm text-gray-400 mt-1">
                          Return JSON with species, confidence, bounding boxes, behavior
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        4
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">Backend → Database</div>
                        <div className="text-sm text-gray-400 mt-1">
                          Save detection, location, bounding boxes to MySQL
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        5
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">Backend → Frontend</div>
                        <div className="text-sm text-gray-400 mt-1">
                          Return detection results with location data
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Database Schema Section */}
          {activeSection === 'database' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>🗄️</span>
                  Database Schema
                </h2>

                {/* ER Diagram */}
                <div className="bg-gray-900/50 rounded-lg p-6 mb-6 overflow-x-auto">
                  <div className="min-w-[1000px]">
                    <div className="grid grid-cols-4 gap-4 mb-6">
                      {/* Users Table */}
                      <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4">
                        <div className="font-bold text-blue-400 mb-3 text-center">👤 users</div>
                        <div className="space-y-1 text-xs">
                          <div className="bg-gray-800/50 p-1 rounded">id (PK)</div>
                          <div className="bg-gray-800/50 p-1 rounded">email (UNIQUE)</div>
                          <div className="bg-gray-800/50 p-1 rounded">password_hash</div>
                          <div className="bg-gray-800/50 p-1 rounded">name</div>
                          <div className="bg-gray-800/50 p-1 rounded">role</div>
                          <div className="bg-gray-800/50 p-1 rounded">is_active</div>
                          <div className="bg-gray-800/50 p-1 rounded">created_at</div>
                        </div>
                      </div>

                      {/* Missions Table */}
                      <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-4">
                        <div className="font-bold text-emerald-400 mb-3 text-center">📋 missions</div>
                        <div className="space-y-1 text-xs">
                          <div className="bg-gray-800/50 p-1 rounded">id (PK)</div>
                          <div className="bg-gray-800/50 p-1 rounded">user_id (FK → users)</div>
                          <div className="bg-gray-800/50 p-1 rounded">name</div>
                          <div className="bg-gray-800/50 p-1 rounded">status</div>
                          <div className="bg-gray-800/50 p-1 rounded">source_type</div>
                          <div className="bg-gray-800/50 p-1 rounded">total_frames</div>
                          <div className="bg-gray-800/50 p-1 rounded">processed_frames</div>
                        </div>
                      </div>

                      {/* Detections Table */}
                      <div className="bg-purple-500/20 border border-purple-500/50 rounded-lg p-4">
                        <div className="font-bold text-purple-400 mb-3 text-center">🔍 detections</div>
                        <div className="space-y-1 text-xs">
                          <div className="bg-gray-800/50 p-1 rounded">id (PK)</div>
                          <div className="bg-gray-800/50 p-1 rounded">mission_id (FK → missions)</div>
                          <div className="bg-gray-800/50 p-1 rounded">species</div>
                          <div className="bg-gray-800/50 p-1 rounded">count</div>
                          <div className="bg-gray-800/50 p-1 rounded">confidence</div>
                          <div className="bg-gray-800/50 p-1 rounded">behavior</div>
                          <div className="bg-gray-800/50 p-1 rounded">timestamp</div>
                        </div>
                      </div>

                      {/* Locations Table */}
                      <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4">
                        <div className="font-bold text-yellow-400 mb-3 text-center">📍 locations</div>
                        <div className="space-y-1 text-xs">
                          <div className="bg-gray-800/50 p-1 rounded">id (PK)</div>
                          <div className="bg-gray-800/50 p-1 rounded">detection_id (FK → detections)</div>
                          <div className="bg-gray-800/50 p-1 rounded">latitude</div>
                          <div className="bg-gray-800/50 p-1 rounded">longitude</div>
                          <div className="bg-gray-800/50 p-1 rounded">altitude</div>
                          <div className="bg-gray-800/50 p-1 rounded">address</div>
                        </div>
                      </div>
                    </div>

                    {/* Relationships */}
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <div className="text-sm text-gray-300 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-blue-400">users</span>
                          <span>1:N</span>
                          <span className="text-emerald-400">missions</span>
                          <span className="text-gray-500">(One user has many missions)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400">missions</span>
                          <span>1:N</span>
                          <span className="text-purple-400">detections</span>
                          <span className="text-gray-500">(One mission has many detections)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-purple-400">detections</span>
                          <span>1:1</span>
                          <span className="text-yellow-400">locations</span>
                          <span className="text-gray-500">(One detection has one location)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-purple-400">detections</span>
                          <span>1:N</span>
                          <span className="text-orange-400">bounding_boxes</span>
                          <span className="text-gray-500">(One detection has many bounding boxes)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Table Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      name: 'users',
                      color: 'blue',
                      description: 'Stores user accounts and authentication data',
                      keyFields: ['id', 'email', 'password_hash', 'role'],
                    },
                    {
                      name: 'missions',
                      color: 'emerald',
                      description: 'Groups detections from a single analysis session',
                      keyFields: ['id', 'user_id', 'name', 'status', 'source_type'],
                    },
                    {
                      name: 'detections',
                      color: 'purple',
                      description: 'Individual wildlife detection results',
                      keyFields: ['id', 'mission_id', 'species', 'confidence', 'timestamp'],
                    },
                    {
                      name: 'locations',
                      color: 'yellow',
                      description: 'Geographic coordinates for each detection',
                      keyFields: ['id', 'detection_id', 'latitude', 'longitude'],
                    },
                    {
                      name: 'bounding_boxes',
                      color: 'orange',
                      description: 'Bounding box coordinates for detected animals',
                      keyFields: ['id', 'detection_id', 'xmin', 'ymin', 'xmax', 'ymax'],
                    },
                    {
                      name: 'storage_configs',
                      color: 'cyan',
                      description: 'Cloud storage configuration for users',
                      keyFields: ['id', 'user_id', 'provider', 'credentials'],
                    },
                  ].map((table) => (
                    <div
                      key={table.name}
                      className={`bg-${table.color}-500/20 border border-${table.color}-500/50 rounded-lg p-4 cursor-pointer hover:bg-${table.color}-500/30 transition-colors`}
                      onClick={() => toggleCard(`table-${table.name}`)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-white">{table.name}</h3>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className={`text-gray-400 transition-transform ${
                            expandedCard === `table-${table.name}` ? 'rotate-180' : ''
                          }`}
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">{table.description}</p>
                      {expandedCard === `table-${table.name}` && (
                        <div className="mt-3 pt-3 border-t border-gray-700">
                          <div className="text-xs text-gray-300">
                            <div className="font-medium mb-1">Key Fields:</div>
                            <div className="space-y-1">
                              {table.keyFields.map((field) => (
                                <div key={field} className="bg-gray-800/50 p-1 rounded">
                                  {field}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Services Section */}
          {activeSection === 'services' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <span>⚙️</span>
                  Services & API Endpoints
                </h2>

                {/* Service Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      name: 'Authentication Service',
                      icon: '🔐',
                      color: 'blue',
                      endpoints: [
                        'POST /api/v1/auth/register',
                        'POST /api/v1/auth/login',
                        'POST /api/v1/auth/refresh',
                        'GET /api/v1/auth/me',
                      ],
                      description: 'Handles user registration, login, and JWT token management',
                    },
                    {
                      name: 'AI Analysis Service',
                      icon: '🤖',
                      color: 'purple',
                      endpoints: [
                        'POST /api/v1/analyze/frame',
                        'POST /api/v1/analyze/batch',
                        'GET /api/v1/analyze/status/{id}',
                      ],
                      description: 'Processes images through Google Gemini API for wildlife detection',
                    },
                    {
                      name: 'Mission Service',
                      icon: '📋',
                      color: 'emerald',
                      endpoints: [
                        'GET /api/v1/missions',
                        'POST /api/v1/missions',
                        'GET /api/v1/missions/{id}',
                        'PUT /api/v1/missions/{id}',
                        'DELETE /api/v1/missions/{id}',
                      ],
                      description: 'Manages analysis missions and tracks processing status',
                    },
                    {
                      name: 'Detection Service',
                      icon: '🔍',
                      color: 'yellow',
                      endpoints: [
                        'GET /api/v1/detections',
                        'GET /api/v1/detections/{id}',
                        'GET /api/v1/detections/mission/{mission_id}',
                        'DELETE /api/v1/detections/{id}',
                      ],
                      description: 'Retrieves and manages wildlife detection records',
                    },
                    {
                      name: 'Location Service',
                      icon: '📍',
                      color: 'orange',
                      endpoints: [
                        'GET /api/v1/locations',
                        'GET /api/v1/locations/detection/{detection_id}',
                        'GET /api/v1/locations/geojson',
                      ],
                      description: 'Provides geographic data and GeoJSON for map visualization',
                    },
                    {
                      name: 'Storage Service',
                      icon: '☁️',
                      color: 'cyan',
                      endpoints: [
                        'GET /api/v1/storage/configs',
                        'POST /api/v1/storage/configs',
                        'POST /api/v1/storage/upload',
                        'GET /api/v1/storage/files',
                      ],
                      description: 'Manages cloud storage integrations (Drive, S3, Azure)',
                    },
                  ].map((service) => (
                    <div
                      key={service.name}
                      className={`bg-${service.color}-500/20 border border-${service.color}-500/50 rounded-lg p-6 cursor-pointer hover:bg-${service.color}-500/30 transition-colors`}
                      onClick={() => toggleCard(`service-${service.name}`)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="text-3xl">{service.icon}</div>
                          <div>
                            <h3 className="font-semibold text-white text-lg">{service.name}</h3>
                            <p className="text-sm text-gray-400 mt-1">{service.description}</p>
                          </div>
                        </div>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className={`text-gray-400 transition-transform ${
                            expandedCard === `service-${service.name}` ? 'rotate-180' : ''
                          }`}
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </div>
                      {expandedCard === `service-${service.name}` && (
                        <div className="mt-4 pt-4 border-t border-gray-700">
                          <div className="text-sm font-medium text-white mb-2">API Endpoints:</div>
                          <div className="space-y-2">
                            {service.endpoints.map((endpoint) => (
                              <div
                                key={endpoint}
                                className="bg-gray-800/50 p-2 rounded font-mono text-xs text-gray-300"
                              >
                                {endpoint}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* External Services */}
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">External Services Integration</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      name: 'Google Gemini AI',
                      description: 'AI model for wildlife detection and classification',
                      usage: 'Image analysis, species identification, confidence scoring',
                    },
                    {
                      name: 'Google Maps Platform',
                      description: 'Interactive maps and location services',
                      usage: 'Map rendering, geocoding, marker placement',
                    },
                    {
                      name: 'Cloud Storage',
                      description: 'File storage from multiple providers',
                      usage: 'Google Drive, AWS S3, Azure Blob Storage',
                    },
                  ].map((service) => (
                    <div key={service.name} className="bg-gray-800/50 rounded-lg p-4">
                      <h4 className="font-semibold text-white mb-2">{service.name}</h4>
                      <p className="text-sm text-gray-400 mb-2">{service.description}</p>
                      <p className="text-xs text-gray-500">{service.usage}</p>
                    </div>
                  ))}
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

