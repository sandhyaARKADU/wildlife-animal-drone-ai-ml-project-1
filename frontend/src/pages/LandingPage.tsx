/**
 * Public landing page — marketing hero and CTAs.
 * Composed from landing components: Navbar, Hero, Features, HowItWorks, Stats, CtaBanner, Footer.
 */
import React from 'react';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import Features from '../components/landing/Features';
import HowItWorks from '../components/landing/HowItWorks';
import Stats from '../components/landing/Stats';
import Pricing from '../components/landing/Pricing';
import CtaBanner from '../components/landing/CtaBanner';
import Footer from '../components/landing/Footer';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" role="main">
      <div className="fixed inset-0 opacity-30 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.12) 0%, transparent 50%),
                             radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)`,
          }}
        />
      </div>

      <div className="relative z-10">
        <Navbar />
        <Hero />
        <Features />
        <HowItWorks />
        <Stats />
        <Pricing />
        <CtaBanner />
        <Footer />
      </div>
    </div>
  );
};

export default LandingPage;
