/**
 * Landing footer
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { LeafIcon } from '../icons/Icons';

const Footer: React.FC = () => {
  return (
    <footer
      className="border-t border-slate-800/50 py-10 px-6"
      role="contentinfo"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-emerald-500 flex items-center justify-center">
            <LeafIcon size={14} className="text-white" />
          </div>
          <span className="text-sm text-slate-400">
            VisionAI Platform — Enterprise-grade AI video analytics
          </span>
        </div>
        <Link
          to="/login"
          className="text-sm text-slate-400 hover:text-white transition-colors"
        >
          Log in to your account
        </Link>
      </div>
    </footer>
  );
};

export default Footer;
