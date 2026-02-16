/**
 * Landing page navbar with scroll state and mobile menu
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EyeIcon, ListIcon, XIcon } from '../icons/Icons';

const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-slate-950/90 backdrop-blur-lg border-b border-slate-800/50'
          : 'bg-transparent'
      }`}
      role="banner"
    >
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between" aria-label="Main">
        <Link to="/" className="flex items-center gap-2" aria-label="VisionAI home">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
            <EyeIcon size={18} className="text-white" />
          </div>
          <span className="text-lg font-bold text-white">VisionAI</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          <Link
            to="/login"
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            Log in
          </Link>
          <Link
            to="/login"
            className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors shadow-lg shadow-emerald-500/20"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden text-white p-2 -mr-2"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <XIcon size={20} /> : <ListIcon size={20} />}
        </button>
      </nav>

      {mobileOpen && (
        <div
          id="mobile-menu"
          className="md:hidden bg-slate-950/95 backdrop-blur-lg border-b border-slate-800/50 px-6 pb-4 flex flex-col gap-3"
        >
          <Link
            to="/login"
            className="text-sm text-slate-400 hover:text-white transition-colors py-2"
            onClick={() => setMobileOpen(false)}
          >
            Log in
          </Link>
          <Link
            to="/login"
            className="rounded-full w-fit px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            Get started
          </Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;
