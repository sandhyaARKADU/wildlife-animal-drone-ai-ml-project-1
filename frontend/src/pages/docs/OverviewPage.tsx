import React from 'react';
import { Link } from 'react-router-dom';
import {
  SearchIcon,
  TreeIcon,
  ChartIcon,
  CheckCircleIcon,
  ZapIcon,
  CpuIcon,
  BotIcon,
} from '../../components/icons/Icons';

const OverviewPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <TreeIcon size={32} className="text-emerald-400" />
          VisionAI - Unified Visual Intelligence
        </h1>
        <p className="text-gray-300 leading-relaxed">
          VisionAI is an AI-powered visual analysis platform featuring a <span className="text-emerald-400 font-semibold">Smart Analysis Engine</span> for 
          <span className="text-emerald-400 font-semibold"> universal object detection</span>, 
          <span className="text-emerald-400 font-semibold"> video analysis</span>, and 
          <span className="text-emerald-400 font-semibold"> change detection</span> from any image or video source.
        </p>
      </div>

      {/* Recent Updates */}
      <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/50 rounded-lg p-5">
        <h3 className="text-lg font-bold text-blue-400 mb-3">🚀 Recent Updates (v4.1.0)</h3>
        <ul className="text-sm text-gray-300 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span><strong>Streaming Video Analysis:</strong> Real-time SSE streaming for progressive frame results during video analysis</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span><strong>Multi-Provider LLM:</strong> Gemini, OpenAI GPT-4V, Anthropic Claude with automatic fallback</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span><strong>Landing & Auth:</strong> Public landing page, login, and sign out with cookie-based auth</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span><strong>Activity Detection & People Counting:</strong> Zone-based monitoring, intrusion detection, heatmaps, dwell time</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400">•</span>
            <span><strong>Setup & Testing Guide:</strong> See <Link to="/docs/setup-testing" className="text-emerald-400 hover:underline">Setup & Testing</Link> and <code className="text-emerald-400 bg-slate-800 px-1 rounded">docs/SETUP_CONTRIBUTE_AND_TEST.md</code></span>
          </li>
        </ul>
      </div>

      {/* Smart Analysis Engine Highlight */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-5">
        <div className="flex items-center gap-3 mb-3">
          <ZapIcon size={24} className="text-emerald-400" />
          <h3 className="text-xl font-bold text-emerald-400">Smart Analysis Engine</h3>
        </div>
        <p className="text-gray-300 text-sm mb-4">
          Our Decision Engine automatically analyzes image characteristics and selects the optimal analysis method - no manual configuration required.
        </p>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gray-800/50 rounded-lg p-3 text-center">
            <CpuIcon size={20} className="mx-auto mb-2 text-purple-400" />
            <div className="text-sm font-bold text-white">ML Mode</div>
            <div className="text-xs text-gray-400">Fast detection</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-3 text-center">
            <BotIcon size={20} className="mx-auto mb-2 text-blue-400" />
            <div className="text-sm font-bold text-white">LLM Mode</div>
            <div className="text-xs text-gray-400">Detailed analysis</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-3 text-center">
            <ZapIcon size={20} className="mx-auto mb-2 text-emerald-400" />
            <div className="text-sm font-bold text-white">Hybrid Mode</div>
            <div className="text-xs text-gray-400">Best of both</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FeatureCard
          icon={<SearchIcon size={28} />}
          title="Universal Detection"
          description="Detect animals, vehicles, buildings, people, text and more with automatic method selection."
        />
        <FeatureCard
          icon={<TreeIcon size={28} />}
          title="Environment Analysis"
          description="Comprehensive environmental assessment including health, biodiversity, and ecosystem analysis."
        />
        <FeatureCard
          icon={<ChartIcon size={28} />}
          title="Change Detection"
          description="Track changes over time with image-to-image comparison and trend analysis."
        />
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Tech Stack</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <TechBadge name="FastAPI" version="0.115" color="emerald" />
          <TechBadge name="React" version="19" color="blue" />
          <TechBadge name="Python" version="3.10+" color="yellow" />
          <TechBadge name="MySQL" version="8.0" color="orange" />
          <TechBadge name="Gemini AI" version="2.0 Flash" color="purple" />
          <TechBadge name="YOLO11" version="Medium" color="pink" />
          <TechBadge name="Decision Engine" version="v4.1" color="cyan" />
          <TechBadge name="Tailwind" version="4.0" color="red" />
        </div>
      </div>

      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
        <h4 className="text-lg font-bold text-blue-400 mb-2">Key Features</h4>
        <ul className="space-y-2 text-sm text-gray-300">
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Smart Analysis:</strong> Auto-selects ML, LLM, or Hybrid based on image characteristics</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Multi-source uploads:</strong> Local files, AWS S3, Google Drive, Azure Blob, Google Cloud Storage</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Batch processing:</strong> Process multiple files with cloud storage polling</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Change detection:</strong> Compare two images to identify environmental changes</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Comprehensive reports:</strong> Dashboard analytics with CSV/JSON export</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Data persistence:</strong> All analysis results stored in database for historical tracking</span>
          </li>
        </ul>
      </div>

      <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
        <h4 className="text-lg font-bold text-purple-400 mb-2">How Smart Analysis Works</h4>
        <div className="text-sm text-gray-300 space-y-2">
          <p>The Decision Engine analyzes each image for:</p>
          <ul className="grid grid-cols-2 gap-2 mt-2">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
              Image complexity (edge density)
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
              Color distribution
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
              Scene type detection
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
              Estimated object count
            </li>
          </ul>
          <p className="mt-3 text-gray-400">Based on these factors, it automatically selects the optimal analysis method.</p>
        </div>
      </div>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({ icon, title, description }) => (
  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:border-emerald-500/50 transition-colors">
    <div className="text-emerald-400 mb-2">{icon}</div>
    <h4 className="text-lg font-bold text-white mb-1">{title}</h4>
    <p className="text-sm text-gray-400">{description}</p>
  </div>
);

const TechBadge: React.FC<{ name: string; version: string; color: string }> = ({ name, version, color }) => {
  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30',
    blue: 'bg-blue-600/20 text-blue-400 border-blue-500/30',
    yellow: 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30',
    orange: 'bg-orange-600/20 text-orange-400 border-orange-500/30',
    purple: 'bg-purple-600/20 text-purple-400 border-purple-500/30',
    pink: 'bg-pink-600/20 text-pink-400 border-pink-500/30',
    red: 'bg-red-600/20 text-red-400 border-red-500/30',
    cyan: 'bg-cyan-600/20 text-cyan-400 border-cyan-500/30',
  };
  
  return (
    <div className={`${colorClasses[color]} border rounded-lg px-3 py-2 text-center`}>
      <div className="font-bold text-sm">{name}</div>
      <div className="text-xs opacity-80">{version}</div>
    </div>
  );
};

export default OverviewPage;
