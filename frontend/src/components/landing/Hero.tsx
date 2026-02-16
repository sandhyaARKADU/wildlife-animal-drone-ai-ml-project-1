/**
 * Landing hero section with headline and CTAs
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../icons/Icons';

const Hero: React.FC = () => {
  return (
    <section
      className="relative overflow-hidden pt-20 pb-14 sm:pt-24 sm:pb-16 flex items-center justify-center"
      aria-label="Hero"
    >
      {/* Animated gradient background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[128px] animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px] animate-pulse"
          style={{ animationDelay: '1s' }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 sm:mb-5 rounded-full border border-slate-700/50 bg-slate-800/50 text-xs text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          AI-powered visual intelligence platform
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.15] mb-4 sm:mb-5">
          Unified Visual
          <br />
          <span className="text-emerald-400">Intelligence</span>
        </h1>

        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto mb-6 sm:mb-8 leading-relaxed">
          Harness the power of hybrid AI to analyze, understand, and extract insights from your
          visual data — images and videos — at enterprise scale.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm sm:text-base transition-colors shadow-lg shadow-emerald-500/25 group"
          >
            Get started
            <ArrowRightIcon size={18} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            to="/app"
            className="inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-3.5 rounded-full border border-slate-600 bg-slate-800/50 hover:bg-slate-700/50 text-white font-medium text-sm sm:text-base transition-colors"
          >
            Try without account
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
