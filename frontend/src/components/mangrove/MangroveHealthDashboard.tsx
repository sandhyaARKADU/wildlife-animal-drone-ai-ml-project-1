/**
 * Mangrove Health Dashboard Component
 * Displays health metrics, trends, and statistics for mangrove monitoring
 * Fixed layout consistent with other components
 */
import React, { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { mangroveService } from '../../services/mangroveService';
import type { Area, TimelineResponse, HealthSummaryResponse } from '../../types/mangrove';

interface MangroveHealthDashboardProps {
  selectedArea?: Area;
}

const HEALTH_COLORS = {
  healthy: '#10b981',
  stressed: '#fbbf24',
  declining: '#f97316',
  dead: '#ef4444'
};

const DISEASE_COLORS = {
  none: '#10b981',
  mild: '#fbbf24',
  moderate: '#f97316',
  severe: '#ef4444'
};

const MangroveHealthDashboard: React.FC<MangroveHealthDashboardProps> = ({ selectedArea }) => {
  const [healthSummary, setHealthSummary] = useState<HealthSummaryResponse | null>(null);
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [selectedArea]);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const summary = await mangroveService.getHealthSummary(selectedArea?.id);
      setHealthSummary(summary);

      if (selectedArea) {
        const timelineData = await mangroveService.getAreaTimeline(selectedArea.id);
        setTimeline(timelineData);
      } else {
        setTimeline(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to load data');
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data
  const healthDistributionData = healthSummary 
    ? Object.entries(healthSummary.health_distribution).map(([status, count]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count,
        color: HEALTH_COLORS[status as keyof typeof HEALTH_COLORS] || '#6b7280'
      }))
    : [];

  const diseaseDistributionData = healthSummary
    ? Object.entries(healthSummary.disease_distribution).map(([severity, count]) => ({
        name: severity.charAt(0).toUpperCase() + severity.slice(1),
        value: count,
        color: DISEASE_COLORS[severity as keyof typeof DISEASE_COLORS] || '#6b7280'
      }))
    : [];

  return (
    <div className="space-y-4">
      {/* Stats Panel */}
      <div className="glass-panel rounded-xl p-5">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <span className="text-2xl">📈</span>
          Health Dashboard
        </h3>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="inline-block animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="text-red-400 text-center py-4 text-sm">{error}</div>
        ) : !healthSummary ? (
          <div className="text-center text-gray-500 py-8">
            <p className="text-sm">No data available</p>
            <p className="text-xs text-gray-600 mt-1">Analyze some images first</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Total Detections</div>
              <div className="text-2xl font-bold text-white">{healthSummary.total_detections}</div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Total Trees</div>
              <div className="text-2xl font-bold text-emerald-400">{healthSummary.total_trees.toLocaleString()}</div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Avg Health Score</div>
              <div className={`text-2xl font-bold ${
                healthSummary.average_health_score >= 80 ? 'text-green-400' :
                healthSummary.average_health_score >= 60 ? 'text-yellow-400' :
                healthSummary.average_health_score >= 30 ? 'text-orange-400' : 'text-red-400'
              }`}>
                {healthSummary.average_health_score.toFixed(1)}
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs text-gray-400">Primary Status</div>
              <div className="text-lg font-bold text-white capitalize">
                {Object.entries(healthSummary.health_distribution).length > 0 
                  ? Object.entries(healthSummary.health_distribution).reduce((a, b) => a[1] > b[1] ? a : b)[0]
                  : 'N/A'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charts Panel - Scrollable */}
      <div 
        className="glass-panel rounded-xl p-5 overflow-y-auto scrollbar-thin"
        style={{ maxHeight: '600px' }}
      >
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <span className="text-2xl">📊</span>
          Analytics
        </h3>

        {!healthSummary ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mb-4 opacity-40">
              <path d="M21 21H4.6c-.6 0-.9 0-1.1-.1a1 1 0 0 1-.4-.4c-.1-.2-.1-.5-.1-1.1V3"></path>
              <path d="m7 14 4-4 4 4 6-6"></path>
            </svg>
            <p className="text-sm">Charts will appear here</p>
            <p className="text-xs text-gray-600 mt-1">After analyzing images</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Health Distribution */}
            {healthDistributionData.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-white mb-3">Health Status Distribution</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={healthDistributionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                      outerRadius={65}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {healthDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Disease Distribution */}
            {diseaseDistributionData.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-white mb-3">Disease Severity</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={diseaseDistributionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                      outerRadius={65}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {diseaseDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Timeline (if area selected) */}
            {timeline && timeline.timeline.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-white mb-3">
                  Health Trend - {timeline.area_name}
                </h4>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={timeline.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="timestamp"
                      stroke="#9ca3af"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis stroke="#9ca3af" domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', fontSize: 12 }}
                      labelFormatter={(value) => new Date(value).toLocaleString()}
                    />
                    <Line
                      type="monotone"
                      dataKey="health_score"
                      stroke="#10b981"
                      strokeWidth={2}
                      name="Health Score"
                      dot={{ fill: '#10b981', r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>

                {/* Tree Count */}
                <h4 className="text-sm font-bold text-white mt-4 mb-3">Tree Count Over Time</h4>
                <ResponsiveContainer width="100%" height={150}>
                  <BarChart data={timeline.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="timestamp"
                      stroke="#9ca3af"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis stroke="#9ca3af" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', fontSize: 12 }}
                      labelFormatter={(value) => new Date(value).toLocaleString()}
                    />
                    <Bar dataKey="tree_count" fill="#06b6d4" name="Tree Count" />
                  </BarChart>
                </ResponsiveContainer>

                {/* Survey Info */}
                <div className="mt-4 p-3 bg-gray-800/50 rounded-lg">
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="text-gray-400">Total Surveys</div>
                      <div className="text-lg font-bold text-white">{timeline.total_surveys}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">First Survey</div>
                      <div className="text-sm font-medium text-white">
                        {timeline.date_range.first ? new Date(timeline.date_range.first).toLocaleDateString() : 'N/A'}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-400">Latest</div>
                      <div className="text-sm font-medium text-white">
                        {timeline.date_range.last ? new Date(timeline.date_range.last).toLocaleDateString() : 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Refresh Button */}
      <div className="glass-panel rounded-xl p-4">
        <button
          onClick={loadData}
          disabled={loading}
          className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={loading ? 'animate-spin' : ''}>
            <polyline points="23 4 23 10 17 10"></polyline>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>
    </div>
  );
};

export default MangroveHealthDashboard;
