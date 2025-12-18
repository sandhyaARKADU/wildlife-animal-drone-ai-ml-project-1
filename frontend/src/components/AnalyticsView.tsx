import React, { useState, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend, BarChart, Bar
} from 'recharts';
import type { WildlifeDetection } from '../types';

interface AnalyticsViewProps {
  detections: WildlifeDetection[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ detections }) => {
  const [timeRange, setTimeRange] = useState<'1h' | '24h' | '7d' | 'all'>('all');

  // Filter Data based on Time Range
  const filteredData = useMemo(() => {
    const now = Date.now();
    let cutoff = 0;
    
    switch (timeRange) {
      case '1h': cutoff = now - 60 * 60 * 1000; break;
      case '24h': cutoff = now - 24 * 60 * 60 * 1000; break;
      case '7d': cutoff = now - 7 * 24 * 60 * 60 * 1000; break;
      default: cutoff = 0;
    }

    return detections.filter(d => d.timestamp >= cutoff);
  }, [detections, timeRange]);

  // 1. Activity Over Time (Area Chart)
  const timeSeriesData = useMemo(() => {
    if (filteredData.length === 0) return [];
    
    // Group by time bucket
    const buckets: Record<string, number> = {};
    const formatOptions: Intl.DateTimeFormatOptions = 
      timeRange === '1h' ? { hour: '2-digit', minute: '2-digit' } :
      timeRange === '24h' ? { hour: '2-digit', minute: '2-digit' } :
      { month: 'short', day: 'numeric', hour: '2-digit' };

    filteredData.forEach(d => {
      const timeKey = new Date(d.timestamp).toLocaleTimeString([], formatOptions);
      buckets[timeKey] = (buckets[timeKey] || 0) + d.count;
    });

    return Object.entries(buckets).map(([time, count]) => ({ time, count }));
  }, [filteredData, timeRange]);

  // 2. Species Distribution (Pie Chart)
  const speciesDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredData.forEach(d => {
      counts[d.species] = (counts[d.species] || 0) + d.count;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  // 3. Spatial Heatmap Data (Scatter Chart)
  const spatialData = useMemo(() => {
    return filteredData.map(d => ({
      x: d.coordinates.x,
      y: d.coordinates.y,
      z: d.count, // Size of bubble based on count
      species: d.species
    }));
  }, [filteredData]);

  // 4. Summary Stats
  const stats = useMemo(() => {
    const total = filteredData.reduce((acc, curr) => acc + curr.count, 0);
    const topSpecies = speciesDistribution.length > 0 ? speciesDistribution[0].name : 'N/A';
    
    // Find peak time
    let maxCount = 0;
    let peakTime = 'N/A';
    timeSeriesData.forEach(d => {
      if (d.count > maxCount) {
        maxCount = d.count;
        peakTime = d.time;
      }
    });

    return { total, topSpecies, peakTime };
  }, [filteredData, speciesDistribution, timeSeriesData]);

  return (
    <div className="flex flex-col h-full overflow-y-auto space-y-4 md:space-y-6 pb-6 scrollbar-thin">
      
      {/* Header & Controls */}
      <div className="flex-shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            Analytics Dashboard
          </h2>
          <p className="text-gray-400 text-sm mt-1">Deep dive into detection trends and spatial data.</p>
        </div>

        <div className="bg-gray-800 p-1 rounded-lg border border-gray-700 flex">
          {(['1h', '24h', '7d', 'all'] as const).map((r) => (
             <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1 text-xs font-bold uppercase rounded transition-all cursor-pointer ${
                  timeRange === r ? 'bg-emerald-600 text-white shadow' : 'text-gray-400 hover:text-white'
                }`}
             >
               {r === 'all' ? 'All Time' : r}
             </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        <div className="glass-panel p-4 rounded-xl border-l-4 border-emerald-500">
           <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Total Animals Detected</div>
           <div className="text-3xl font-bold text-white">{stats.total}</div>
        </div>
        <div className="glass-panel p-4 rounded-xl border-l-4 border-blue-500">
           <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Most Common Species</div>
           <div className="text-3xl font-bold text-white truncate">{stats.topSpecies}</div>
        </div>
        <div className="glass-panel p-4 rounded-xl border-l-4 border-amber-500">
           <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Peak Activity Time</div>
           <div className="text-3xl font-bold text-white truncate">{stats.peakTime}</div>
        </div>
      </div>

      {/* Row 1: Charts */}
      <div className="flex-shrink-0 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 h-[320px] md:h-80">
        
        {/* Activity Trend */}
        <div className="lg:col-span-2 glass-panel p-4 rounded-xl flex flex-col">
          <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            Activity Volume Over Time
          </h3>
          <div className="flex-1 min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={timeSeriesData}>
                 <defs>
                   <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                 <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} minTickGap={30} />
                 <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                 <Tooltip 
                   contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#f3f4f6' }}
                   itemStyle={{ color: '#10b981' }}
                 />
                 <Area type="monotone" dataKey="count" stroke="#10b981" fillOpacity={1} fill="url(#colorCount)" strokeWidth={2} />
               </AreaChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Species Distribution */}
        <div className="glass-panel p-4 rounded-xl flex flex-col">
          <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path></svg>
            Species Composition
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={speciesDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {speciesDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(0,0,0,0.5)" />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#f3f4f6' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="h-20 overflow-y-auto mt-2 space-y-1 scrollbar-none">
              {speciesDistribution.map((entry, index) => (
                  <div key={entry.name} className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                          <span className="text-gray-300">{entry.name}</span>
                      </div>
                      <span className="font-mono text-gray-500">{entry.value}</span>
                  </div>
              ))}
          </div>
        </div>
      </div>

      {/* Row 2: Heatmap & Detailed Stats */}
      <div className="flex-shrink-0 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 h-[320px] md:h-80">
         
         {/* Spatial Heatmap */}
         <div className="glass-panel p-4 rounded-xl flex flex-col relative overflow-hidden">
            <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2 z-10">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><circle cx="12" cy="12" r="10"></circle><line x1="22" y1="12" x2="18" y2="12"></line><line x1="6" y1="12" x2="2" y2="12"></line><line x1="12" y1="6" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="18"></line></svg>
                Spatial Distribution (Heatmap)
            </h3>
            
            {/* Background Radar Grid Effect */}
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <div className="w-[80%] h-[80%] rounded-full border border-gray-400"></div>
                <div className="w-[40%] h-[40%] rounded-full border border-gray-400 absolute"></div>
                <div className="w-full h-[1px] bg-gray-400 absolute"></div>
                <div className="h-full w-[1px] bg-gray-400 absolute"></div>
            </div>

            <div className="flex-1 min-h-0 z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <XAxis type="number" dataKey="x" name="X" hide domain={[-100, 100]} />
                        <YAxis type="number" dataKey="y" name="Y" hide domain={[-100, 100]} />
                        <ZAxis type="number" dataKey="z" range={[50, 400]} />
                        <Tooltip 
                            cursor={{ strokeDasharray: '3 3' }} 
                            content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                    <div className="bg-gray-900 border border-gray-700 p-2 rounded text-xs text-gray-200">
                                    <p className="font-bold text-emerald-400">{data.species}</p>
                                    <p>Count: {data.z}</p>
                                    <p className="font-mono opacity-70">Pos: {Math.round(data.x)}, {Math.round(data.y)}</p>
                                    </div>
                                );
                                }
                                return null;
                            }}
                        />
                        <Scatter name="Detections" data={spatialData} fill="#ef4444" fillOpacity={0.6} stroke="#fff" strokeWidth={1} />
                    </ScatterChart>
                </ResponsiveContainer>
            </div>
            <p className="absolute bottom-2 right-2 text-[10px] text-gray-600 z-10">Center = Drone Position</p>
         </div>

         {/* Behavior/Detailed Bar Chart */}
         <div className="glass-panel p-4 rounded-xl flex flex-col">
            <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                Detection Counts by Species
            </h3>
            <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={speciesDistribution} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                        <XAxis type="number" stroke="#9ca3af" fontSize={10} hide />
                        <YAxis dataKey="name" type="category" stroke="#9ca3af" fontSize={10} width={80} tickLine={false} axisLine={false} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#f3f4f6' }}
                            cursor={{ fill: '#374151', opacity: 0.2 }}
                        />
                        <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20}>
                            {speciesDistribution.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
         </div>
      </div>
    </div>
  );
};

export default AnalyticsView;