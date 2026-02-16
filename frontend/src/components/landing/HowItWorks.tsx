/**
 * Landing "How it works" steps
 */
import React from 'react';
import { UploadIcon, CpuIcon, FileTextIcon, ArrowRightIcon } from '../icons/Icons';

const steps = [
  {
    icon: UploadIcon,
    title: 'Upload',
    description: 'Drop your images or videos — single files or thousands at once.',
  },
  {
    icon: CpuIcon,
    title: 'Analyze',
    description: 'Our hybrid AI processes your visuals with multiple specialized models.',
  },
  {
    icon: FileTextIcon,
    title: 'Report',
    description: 'Get structured insights, exportable reports, and actionable data.',
  },
];

const HowItWorks: React.FC = () => {
  return (
    <section className="py-24 px-6" aria-labelledby="how-heading">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 id="how-heading" className="text-3xl sm:text-4xl font-bold text-white mb-4">
            How it works
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Three simple steps to unlock visual intelligence.
          </p>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="flex items-center gap-4 md:gap-4">
                <div className="flex flex-col items-center text-center max-w-[200px]">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                    <Icon size={28} className="text-emerald-400" />
                  </div>
                  <span className="text-xs text-emerald-400 font-medium mb-1">Step {i + 1}</span>
                  <h3 className="text-lg font-semibold text-white mb-1">{step.title}</h3>
                  <p className="text-sm text-slate-400">{step.description}</p>
                </div>
                {i < steps.length - 1 && (
                  <ArrowRightIcon
                    size={20}
                    className="hidden md:block text-slate-500/40 shrink-0"
                    aria-hidden
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
