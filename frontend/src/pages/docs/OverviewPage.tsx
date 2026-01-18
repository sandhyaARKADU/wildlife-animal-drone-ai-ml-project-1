import React from 'react';
import {
  SearchIcon,
  TreeIcon,
  ChartIcon,
  CheckCircleIcon,
} from '../../components/icons/Icons';

const OverviewPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <TreeIcon size={32} className="text-emerald-400" />
          EcoScan - System Overview
        </h1>
        <p className="text-gray-300 leading-relaxed">
          EcoScan is an AI-powered analysis system for <span className="text-emerald-400 font-semibold">environmental monitoring</span>, 
          <span className="text-emerald-400 font-semibold"> wildlife detection</span>, and 
          <span className="text-emerald-400 font-semibold"> change detection</span> from drone imagery and other sources.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FeatureCard
          icon={<SearchIcon size={28} />}
          title="Object Detection"
          description="Detect animals, trees, and environmental features using AI-powered vision analysis."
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
          <TechBadge name="YOLO11" version="Nano" color="pink" />
          <TechBadge name="PyTorch" version="2.0" color="red" />
          <TechBadge name="Tailwind" version="4.0" color="cyan" />
        </div>
      </div>

      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
        <h4 className="text-lg font-bold text-blue-400 mb-2">Key Features</h4>
        <ul className="space-y-2 text-sm text-gray-300">
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Multi-source uploads:</strong> Local files, AWS S3, Google Drive, Azure Blob Storage</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Comprehensive analysis:</strong> Environment, wildlife, vegetation, water bodies, and more</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Change detection:</strong> Compare two images to identify changes over time</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>Data persistence:</strong> All analysis results stored in database for historical tracking</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
            <span><strong>ML & LLM support:</strong> Choose between YOLO11 ML models or Gemini LLM for analysis</span>
          </li>
        </ul>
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
