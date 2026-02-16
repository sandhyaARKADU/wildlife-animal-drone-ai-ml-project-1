/**
 * Landing CTA banner before footer
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../icons/Icons';

const CtaBanner: React.FC = () => {
  return (
    <section className="py-24 px-6" aria-labelledby="cta-heading">
      <div className="max-w-4xl mx-auto text-center">
        <div className="rounded-2xl border border-slate-700/50 bg-gradient-to-br from-slate-800/80 to-slate-900/80 p-12 sm:p-16 backdrop-blur-sm">
          <h2 id="cta-heading" className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-slate-400 mb-8 max-w-lg mx-auto">
            Start analyzing images and videos with the Smart Analysis Engine. No credit card
            required to try the app.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors shadow-lg shadow-emerald-500/25 group"
            >
              Get started
              <ArrowRightIcon size={18} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              to="/docs"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800/50 font-medium transition-colors"
            >
              Read the docs
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;
