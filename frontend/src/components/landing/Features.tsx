/**
 * Landing features grid
 */
import React from 'react';
import {
  ZapIcon,
  ChartIcon,
  UploadIcon,
  CloudIcon,
  VideoIcon,
  TargetIcon,
  BrainIcon,
  LockIcon,
  UsersIcon,
  ServerIcon,
} from '../icons/Icons';

const features = [
  {
    icon: ZapIcon,
    title: 'Smart Analysis',
    description: 'ML + LLM hybrid with automatic method selection for each image.',
    color: 'emerald',
  },
  {
    icon: ChartIcon,
    title: 'Reports & Analytics',
    description: 'Detections, missions, dashboards, and CSV/JSON export.',
    color: 'blue',
  },
  {
    icon: UploadIcon,
    title: 'Bulk Upload',
    description: 'Batch processing with SSE progress tracking and retry.',
    color: 'purple',
  },
  {
    icon: CloudIcon,
    title: 'Cloud Storage',
    description: 'S3, Google Drive, Azure Blob, and Google Cloud Storage.',
    color: 'amber',
  },
  {
    icon: VideoIcon,
    title: 'Streaming Video',
    description: 'Real-time SSE streaming for progressive frame results.',
    color: 'cyan',
  },
  {
    icon: TargetIcon,
    title: 'Activity & People',
    description: 'Zone-based monitoring, intrusion detection, people counting.',
    color: 'pink',
  },
  {
    icon: BrainIcon,
    title: 'Model Training',
    description: 'Train custom YOLO11 models on your own data with use-case presets.',
    color: 'purple',
  },
  {
    icon: LockIcon,
    title: 'Privacy & GDPR',
    description: 'GDPR/CCPA compliance with data export and deletion endpoints.',
    color: 'red',
  },
  {
    icon: UsersIcon,
    title: 'Multi-Tenancy',
    description: 'Organizations, teams, API keys, and usage quotas.',
    color: 'blue',
  },
  {
    icon: ServerIcon,
    title: 'Self-Hosted Option',
    description: 'Deploy on your own infrastructure with Docker or Kubernetes.',
    color: 'slate',
  },
];

const colorClasses: Record<string, string> = {
  emerald: 'bg-emerald-500/20 text-emerald-400',
  blue: 'bg-blue-500/20 text-blue-400',
  purple: 'bg-purple-500/20 text-purple-400',
  amber: 'bg-amber-500/20 text-amber-400',
  cyan: 'bg-cyan-500/20 text-cyan-400',
  pink: 'bg-pink-500/20 text-pink-400',
  red: 'bg-red-500/20 text-red-400',
  slate: 'bg-slate-500/20 text-slate-400',
};

const Features: React.FC = () => {
  return (
    <section className="py-24 px-6 border-t border-slate-800/50" aria-labelledby="features-heading">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 id="features-heading" className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Platform features
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Everything you need for enterprise-grade visual intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="flex items-start gap-4 p-6 rounded-2xl bg-slate-800/40 border border-slate-700/50 hover:border-slate-600/50 transition-colors"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClasses[f.color]}`}
                >
                  <Icon size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{f.title}</h3>
                  <p className="text-sm text-slate-400">{f.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;
