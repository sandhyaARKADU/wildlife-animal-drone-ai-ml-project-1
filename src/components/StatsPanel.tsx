import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { WildlifeDetection } from '../types';

interface StatsPanelProps {
  detections: WildlifeDetection[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const StatsPanel: React.FC<StatsPanelProps> = ({ detections }) => {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    detections.forEach(d => {
      counts[d.species] = (counts[d.species] || 0) + d.count;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [detections]);

  const totalAnimals = useMemo(() => detections.reduce((acc, curr) => acc + curr.count, 0), [detections]);

  return (
    <div className="flex flex-col h-full glass-panel rounded-xl p-4">
      <h3 className="text-lg font-semibold text-emerald-400 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
        Population Stats
      </h3>
      
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
          <p className="text-gray-400 text-xs uppercase tracking-wider">Total Detected</p>
          <p className="text-2xl font-bold text-white">{totalAnimals}</p>
        </div>
        <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
          <p className="text-gray-400 text-xs uppercase tracking-wider">Species Count</p>
          <p className="text-2xl font-bold text-white">{data.length}</p>
        </div>
      </div>

      <div className="flex-1 min-h-[200px]">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                itemStyle={{ color: '#f3f4f6' }}
                cursor={{ fill: '#374151', opacity: 0.4 }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500 text-sm">
            No data available yet
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsPanel;