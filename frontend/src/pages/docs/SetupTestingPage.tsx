/**
 * Setup, contribution, and testing guide - summary and link to full doc
 */
import React from 'react';
import { Link } from 'react-router-dom';
import {
  RocketIcon,
  CheckCircleIcon,
  FileTextIcon,
  CodeIcon,
  ZapIcon,
  ArrowRightIcon,
} from '../../components/icons/Icons';

const SetupTestingPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
        <RocketIcon size={32} className="text-emerald-400" />
        Setup, Contribution & Testing
      </h1>

      <p className="text-gray-300 leading-relaxed">
        This page summarizes how to set up the project, contribute code, and test the application.
        The full guide is in the repository: <code className="text-emerald-400 bg-slate-800 px-2 py-0.5 rounded">docs/SETUP_CONTRIBUTE_AND_TEST.md</code>.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <RocketIcon size={20} className="text-emerald-400" />
            </div>
            <h3 className="font-bold text-white">Setup</h3>
          </div>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Python 3.9+, Node 18+, MySQL 8+, Redis 6+
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Backend: venv, .env from .env.example, migrations
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Frontend: npm install, npm run dev
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Landing at /, Login at /login, App at /app
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <CodeIcon size={20} className="text-blue-400" />
            </div>
            <h3 className="font-bold text-white">Contribute</h3>
          </div>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Branch: feature/ or fix/
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Python: snake_case, no print(); use logging
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              TypeScript: avoid any; use React Query for server state
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              PR checklist: style, docs, manual test
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <ZapIcon size={20} className="text-amber-400" />
            </div>
            <h3 className="font-bold text-white">Testing</h3>
          </div>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Manual testing (no auto-run servers)
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Smoke: health, frontend load, navigation
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              Bulk upload flow, storage configs, batch results
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              TypeScript: npm run build
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-5">
        <h4 className="text-lg font-bold text-emerald-400 mb-2 flex items-center gap-2">
          <FileTextIcon size={20} />
          Full guide in the repo
        </h4>
        <p className="text-sm text-gray-300 mb-3">
          For complete steps (database, Redis, Docker, troubleshooting, contribution guidelines, and test scenarios), see:
        </p>
        <p className="font-mono text-sm text-emerald-300 bg-slate-900/50 rounded-lg px-4 py-2 inline-block">
          docs/SETUP_CONTRIBUTE_AND_TEST.md
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/docs/quick-start"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors"
        >
          Quick Start
          <ArrowRightIcon size={16} />
        </Link>
        <Link
          to="/docs/deployment"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors"
        >
          Deployment
        </Link>
      </div>
    </div>
  );
};

export default SetupTestingPage;
