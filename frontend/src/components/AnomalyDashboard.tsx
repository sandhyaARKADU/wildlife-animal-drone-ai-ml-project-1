/**
 * Anomaly Dashboard Component
 * Displays detected anomalies from survey and CCTV analysis
 * Provides filtering, timeline view, and severity-based organization
 */
import React, { useState, useMemo } from 'react';
import {
  TargetIcon,
  ChartIcon,
  MapPinIcon,
  FileTextIcon,
} from './icons/Icons';
import type { DetectedAnomaly, AnomalySeverity, AnomalyType } from '../types/analysis';
import { sanitizeText } from '../utils/sanitize';

interface AnomalyDashboardProps {
  anomalies: DetectedAnomaly[];
  title?: string;
  showFilters?: boolean;
}

// Severity configuration
const severityConfig: Record<AnomalySeverity, { color: string; bgColor: string; label: string }> = {
  critical: { color: 'text-red-400', bgColor: 'bg-red-900/50 border-red-500', label: 'Critical' },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-900/50 border-orange-500', label: 'High' },
  medium: { color: 'text-yellow-400', bgColor: 'bg-yellow-900/50 border-yellow-500', label: 'Medium' },
  low: { color: 'text-blue-400', bgColor: 'bg-blue-900/50 border-blue-500', label: 'Low' },
};

// Anomaly type icons and labels
const anomalyTypeLabels: Record<string, string> = {
  obstruction: 'Obstruction',
  damage: 'Damage',
  intrusion: 'Intrusion',
  hazard: 'Hazard',
  unusual_activity: 'Unusual Activity',
  unexpected_object: 'Unexpected Object',
  environmental_change: 'Environmental Change',
};

const AnomalyDashboard: React.FC<AnomalyDashboardProps> = ({
  anomalies,
  title = 'Anomaly Dashboard',
  showFilters = true,
}) => {
  const [severityFilter, setSeverityFilter] = useState<AnomalySeverity | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<AnomalyType | 'all'>('all');

  // Filter anomalies
  const filteredAnomalies = useMemo(() => {
    return anomalies.filter((anomaly) => {
      if (severityFilter !== 'all' && anomaly.severity !== severityFilter) return false;
      if (typeFilter !== 'all' && anomaly.type !== typeFilter) return false;
      return true;
    });
  }, [anomalies, severityFilter, typeFilter]);

  // Get unique types from anomalies
  const uniqueTypes = useMemo(() => {
    const types = new Set(anomalies.map(a => a.type));
    return Array.from(types);
  }, [anomalies]);

  // Count by severity
  const severityCounts = useMemo(() => {
    const counts: Record<AnomalySeverity, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    anomalies.forEach(a => {
      if (a.severity in counts) {
        counts[a.severity]++;
      }
    });
    return counts;
  }, [anomalies]);

  if (anomalies.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <TargetIcon size={20} className="text-emerald-400" />
          {title}
        </h3>
        <div className="text-center py-8 text-gray-500">
          <TargetIcon size={48} className="mx-auto mb-3 opacity-30" />
          <p>No anomalies detected</p>
          <p className="text-xs text-gray-600 mt-1">
            Enable anomaly detection in survey or CCTV mode to see results
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-xl p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <TargetIcon size={20} className="text-red-400" />
          {title}
          <span className="text-sm font-normal text-gray-400">
            ({filteredAnomalies.length} of {anomalies.length})
          </span>
        </h3>
      </div>

      {/* Severity Summary Cards */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {(['critical', 'high', 'medium', 'low'] as AnomalySeverity[]).map((severity) => (
          <button
            key={severity}
            onClick={() => setSeverityFilter(severityFilter === severity ? 'all' : severity)}
            className={`p-2 rounded-lg text-center transition-all cursor-pointer ${
              severityFilter === severity
                ? severityConfig[severity].bgColor + ' border-2'
                : 'bg-gray-800/50 border border-gray-700 hover:border-gray-600'
            }`}
          >
            <div className={`text-xl font-bold ${severityConfig[severity].color}`}>
              {severityCounts[severity]}
            </div>
            <div className="text-xs text-gray-400 capitalize">{severity}</div>
          </button>
        ))}
      </div>

      {/* Type Filter */}
      {showFilters && uniqueTypes.length > 1 && (
        <div className="mb-4">
          <div className="text-xs text-gray-400 mb-2">Filter by Type</div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              All
            </button>
            {uniqueTypes.map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(typeFilter === type ? 'all' : type)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  typeFilter === type
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {anomalyTypeLabels[type] || type}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Anomaly List */}
      <div className="space-y-3 max-h-96 overflow-y-auto scrollbar-thin">
        {filteredAnomalies.map((anomaly, idx) => (
          <div
            key={idx}
            className={`rounded-lg p-3 border ${severityConfig[anomaly.severity].bgColor}`}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold ${severityConfig[anomaly.severity].color}`}>
                  {anomalyTypeLabels[anomaly.type] || anomaly.type}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                    anomaly.severity === 'critical'
                      ? 'bg-red-600 text-white'
                      : anomaly.severity === 'high'
                      ? 'bg-orange-600 text-white'
                      : anomaly.severity === 'medium'
                      ? 'bg-yellow-600 text-black'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {anomaly.severity}
                </span>
              </div>
              <span className="text-xs text-gray-400">
                {(anomaly.confidence * 100).toFixed(0)}% confidence
              </span>
            </div>

            <p className="text-sm text-gray-300 mb-2">{sanitizeText(anomaly.description || '')}</p>

            <div className="flex items-center gap-4 text-xs text-gray-400">
              {anomaly.location && (
                <span className="flex items-center gap-1">
                  <MapPinIcon size={12} />
                  {anomaly.location}
                </span>
              )}
              {anomaly.frame_timestamp !== undefined && (
                <span>@ {anomaly.frame_timestamp.toFixed(1)}s</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      {anomalies.length > 3 && (
        <div className="mt-4 pt-4 border-t border-gray-700/50 flex items-center justify-between text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <ChartIcon size={14} />
            Total: {anomalies.length} anomalies
          </span>
          <span>
            {severityCounts.critical > 0 && (
              <span className="text-red-400 mr-2">{severityCounts.critical} critical</span>
            )}
            {severityCounts.high > 0 && (
              <span className="text-orange-400">{severityCounts.high} high priority</span>
            )}
          </span>
        </div>
      )}
    </div>
  );
};

export default AnomalyDashboard;
