/**
 * Reports Module Component
 * View and export detection history and analysis reports
 */
import React, { useState, useEffect } from 'react';
import { mangroveService } from '../services/mangroveService';
import type { MangroveDetection } from '../types/mangrove';
import {
  ChartIcon,
  SpinnerIcon,
  FileTextIcon,
  CheckCircleIcon,
  AlertCircleIcon,
} from './icons/Icons';

// Download icon component
const DownloadIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const ReportsModule: React.FC = () => {
  const [detections, setDetections] = useState<MangroveDetection[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    healthStatus: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    loadDetections();
  }, []);

  const loadDetections = async () => {
    setLoading(true);
    try {
      const response = await mangroveService.getDetections({
        health_status: filters.healthStatus || undefined,
        start_date: filters.startDate || undefined,
        end_date: filters.endDate || undefined,
        limit: 100
      });
      setDetections(response.detections);
    } catch (error) {
      console.error('Failed to load detections:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Tree Count', 'Health Score', 'Health Status', 'Canopy Density', 'Defoliation', 'Diseases'];
    const rows = detections.map(d => [
      new Date(d.timestamp).toLocaleString(),
      d.tree_count,
      d.health_score.toFixed(1),
      d.health_status,
      d.canopy_density.toFixed(1),
      d.defoliation_percentage.toFixed(1),
      d.diseases_detected.join('; ')
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mangrove-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const exportToJSON = () => {
    const json = JSON.stringify(detections, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mangrove-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
            <ChartIcon size={26} />
          </div>
          Reports & History
        </h2>
        <p className="text-gray-400">View detection history and export reports</p>
      </div>

      {/* Filters & Export */}
      <div className="glass-panel rounded-xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          {/* Filter by Health Status */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Health Status</label>
            <select
              value={filters.healthStatus}
              onChange={(e) => setFilters({...filters, healthStatus: e.target.value})}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2"
            >
              <option value="">All</option>
              <option value="healthy">Healthy</option>
              <option value="stressed">Stressed</option>
              <option value="declining">Declining</option>
              <option value="dead">Dead</option>
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2"
            />
          </div>

          {/* Apply Filters */}
          <div className="flex items-end">
            <button
              onClick={loadDetections}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 px-4 rounded-lg transition-all"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex gap-3">
          <button
            onClick={exportToCSV}
            disabled={detections.length === 0}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-lg transition-all flex items-center gap-2"
          >
            <DownloadIcon size={16} />
            Export CSV
          </button>
          <button
            onClick={exportToJSON}
            disabled={detections.length === 0}
            className="px-6 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-lg transition-all flex items-center gap-2"
          >
            <FileTextIcon size={16} />
            Export JSON
          </button>
        </div>
      </div>

      {/* Detections Table */}
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">
          Detection History ({detections.length} records)
        </h3>

        {loading && (
          <div className="text-center py-12">
            <SpinnerIcon size={32} className="text-emerald-500 mx-auto" />
            <p className="text-gray-400 mt-4">Loading...</p>
          </div>
        )}

        {!loading && detections.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No detections found. Try analyzing some mangrove images first!
          </div>
        )}

        {!loading && detections.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-800 border-b border-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Date</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Trees</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Health Score</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Canopy</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Diseases</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {detections.map((detection) => (
                  <tr key={detection.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-3 text-gray-300">
                      {new Date(detection.timestamp).toLocaleDateString()}
                      <br />
                      <span className="text-xs text-gray-500">
                        {new Date(detection.timestamp).toLocaleTimeString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white font-bold">{detection.tree_count}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${
                        detection.health_score >= 80 ? 'text-green-400' :
                        detection.health_score >= 60 ? 'text-yellow-400' :
                        detection.health_score >= 30 ? 'text-orange-400' : 'text-red-400'
                      }`}>
                        {detection.health_score.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        detection.health_status === 'healthy' ? 'bg-green-600 text-white' :
                        detection.health_status === 'stressed' ? 'bg-yellow-600 text-white' :
                        detection.health_status === 'declining' ? 'bg-orange-600 text-white' :
                        'bg-red-600 text-white'
                      }`}>
                        {detection.health_status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{detection.canopy_density.toFixed(1)}%</td>
                    <td className="px-4 py-3">
                      {detection.diseases_detected.length > 0 ? (
                        <span className="text-red-400 font-medium flex items-center gap-1">
                          <AlertCircleIcon size={14} />
                          {detection.diseases_detected.length} detected
                        </span>
                      ) : (
                        <span className="text-green-400 flex items-center gap-1">
                          <CheckCircleIcon size={14} />
                          None
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs max-w-md truncate">
                      {detection.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsModule;
