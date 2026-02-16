/**
 * Landing stats with count-up animation on scroll
 */
import React, { useEffect, useRef, useState } from 'react';

const stats = [
  { value: 1000000, label: 'Images analyzed', suffix: '+' },
  { value: 99.9, label: 'Uptime', suffix: '%' },
  { value: 50, label: 'Integrations', suffix: '+' },
  { value: 10, label: 'Seconds avg. response', suffix: 's' },
];

function useCountUp(target: number, duration = 2000, start = false): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;
    let startTime: number;
    const step = (ts: number) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, target, duration]);

  return value;
}

function formatNumber(n: number, target: number): string {
  if (target >= 1000000) return `${(n / 1000000).toFixed(n >= target ? 0 : 1)}M`;
  if (target >= 1000) return `${(n / 1000).toFixed(0)}K`;
  if (Number.isInteger(target)) return Math.floor(n).toString();
  return n.toFixed(1);
}

const StatItem: React.FC<{
  value: number;
  label: string;
  suffix: string;
}> = ({ value, label, suffix }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const count = useCountUp(value, 2000, visible);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="text-center">
      <div className="text-4xl sm:text-5xl font-bold text-white mb-1">
        {formatNumber(count, value)}
        {suffix}
      </div>
      <div className="text-sm text-slate-400">{label}</div>
    </div>
  );
};

const Stats: React.FC = () => {
  return (
    <section className="py-24 px-6" aria-labelledby="stats-heading">
      <div className="max-w-5xl mx-auto">
        <div className="rounded-2xl p-12 sm:p-16 border border-slate-700/50 bg-slate-900/60 backdrop-blur-xl glass-panel">
          <h2 id="stats-heading" className="sr-only">
            Platform statistics
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-10">
            {stats.map((s) => (
              <StatItem key={s.label} {...s} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Stats;
