/**
 * Mangrove Health Dashboard Component
 * Displays health metrics, trends, and statistics for mangrove monitoring
 */
import React, { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { mangroveService } from '../../services/mangroveService';
import type { MangroveDetection, Area, TimelineResponse, HealthSummaryResponse } from '../../types/mangrove';

interface MangroveHealthDashboardProps {
  selectedArea?: Area;
}

const HEALTH_COLORS = {
  healthy: '#10b981',    // green
  stressed: '#fbbf24',   // yellow
  declining: '#f97316',  // orange
  dead: '#ef4444'        // red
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
      // Load health summary
      const summary = await mangroveService.getHealthSummary(selectedArea?.id);
      setHealthSummary(summary);

      // Load timeline if area selected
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

  if (loading) {
    return (
      <div className="glass-panel rounded-xl p-8 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-12 w-12 text-emerald-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel rounded-xl p-8">
        <div className="text-red-400 text-center">{error}</div>
      </div>
    );
  }

  if (!healthSummary) {
    return (
      <div className="glass-panel rounded-xl p-8 text-center text-gray-400">
        <p>No data available. Analyze some mangrove images first!</p>
      </div>
    );
  }

  // Prepare chart data
  const healthDistributionData = Object.entries(healthSummary.health_distribution).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: count,
    color: HEALTH_COLORS[status as keyof typeof HEALTH_COLORS] || '#6b7280'
  }));

  const diseaseDistributionData = Object.entries(healthSummary.disease_distribution).map(([severity, count]) => ({
    name: severity.charAt(0).toUpperCase() + severity.slice(1),
    value: count,
    color: DISEASE_COLORS[severity as keyof typeof DISEASE_COLORS] || '#6b7280'
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3 mb-2">
          <span className="text-3xl">📊</span>
          Mangrove Health Dashboard
        </h2>
        {selectedArea && (
          <p className="text-gray-400">Monitoring Area: <span className="text-emerald-400 font-medium">{selectedArea.name}</span></p>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-6">
          <div className="text-sm text-gray-400 mb-1">Total Detections</div>
          <div className="text-3xl font-bold text-white">{healthSummary.total_detections}</div>
        </div>
        
        <div className="glass-panel rounded-xl p-6">
          <div className="text-sm text-gray-400 mb-1">Total Trees</div>
          <div className="text-3xl font-bold text-emerald-400">{healthSummary.total_trees.toLocaleString()}</div>
        </div>
        
        <div className="glass-panel rounded-xl p-6">
          <div className="text-sm text-gray-400 mb-1">Avg Health Score</div>
          <div className={`text-3xl font-bold ${
            healthSummary.average_health_score >= 80 ? 'text-green-400' :
            healthSummary.average_health_score >= 60 ? 'text-yellow-400' :
            healthSummary.average_health_score >= 30 ? 'text-orange-400' : 'text-red-400'
          }`}>
            {healthSummary.average_health_score.toFixed(1)}
          </div>
        </div>
        
        <div className="glass-panel rounded-xl p-6">
          <div className="text-sm text-gray-400 mb-1">Status</div>
          <div className="text-lg font-bold text-white">
            {Object.entries(healthSummary.health_distribution).length > 0 
              ? Object.entries(healthSummary.health_distribution).reduce((a, b) => a[1] > b[1] ? a : b)[0].toUpperCase()
              : 'N/A'}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Health Status Distribution */}
        <div className="glass-panel rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Health Status Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={healthDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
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

        {/* Disease Severity Distribution */}
        <div className="glass-panel rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Disease Severity</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={diseaseDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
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
      </div>

      {/* Timeline Chart (if area selected) */}
      {timeline && timeline.timeline.length > 0 && (
        <div className="glass-panel rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">
            Health Trend Over Time - {timeline.area_name}
          </h3>
          
          {/* Health Score Timeline */}
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeline.timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="timestamp"
                stroke="#9ca3af"
                tickFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <YAxis stroke="#9ca3af" domain={[0, 100]} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                labelFormatter={(value) => new Date(value).toLocaleString()}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="health_score"
                stroke="#10b981"
                strokeWidth={3}
                name="Health Score"
                dot={{ fill: '#10b981', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>

          {/* Tree Count Timeline */}
          <div className="mt-6">
            <h4 className="text-md font-bold text-white mb-3">Tree Count Over Time</h4>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={timeline.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="timestamp"
                  stroke="#9ca3af"
                  tickFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                  labelFormatter={(value) => new Date(value).toLocaleString()}
                />
                <Bar dataKey="tree_count" fill="#06b6d4" name="Tree Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Survey Summary */}
          <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-gray-400">Total Surveys</div>
                <div className="text-xl font-bold text-white">{timeline.total_surveys}</div>
              </div>
              <div>
                <div className="text-gray-400">First Survey</div>
                <div className="text-sm font-medium text-white">
                  {timeline.date_range.first ? new Date(timeline.date_range.first).toLocaleDateString() : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Latest Survey</div>
                <div className="text-sm font-medium text-white">
                  {timeline.date_range.last ? new Date(timeline.date_range.last).toLocaleDateString() : 'N/A'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="glass-panel rounded-xl p-4">
        <div className="flex gap-4">
          <button
            onClick={loadData}
            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-all flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
            Refresh Data
          </button>
          
          <button
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-all"
            disabled
          >
            Export Report (Coming Soon)
          </button>
        </div>
      </div>
    </div>
  );
};

export default MangroveHealthDashboard;

