/**
 * Reports Module Component
 * Comprehensive reporting dashboard with analytics, history, and exports
 */
import React, { useState, useEffect } from 'react';
import { reportsService } from '../services/reportsService';
import type { DashboardStats, Detection, Mission, Comparison, ReportFilters } from '../services/reportsService';
import {
  ChartIcon,
  SpinnerIcon,
  FileTextIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SearchIcon,
  BoxIcon,
  CompareIcon,
  BrainIcon,
  CpuIcon,
  ZapIcon,
  CalendarIcon,
  RefreshIcon,
} from './icons/Icons';

// Download icon component
const DownloadIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

// Folder icon
const FolderIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = '' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
  </svg>
);

type TabType = 'dashboard' | 'detections' | 'missions' | 'comparisons';

const ReportsModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Dashboard state
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [dashboardDays, setDashboardDays] = useState(30);
  
  // Detections state
  const [detections, setDetections] = useState<Detection[]>([]);
  const [detectionsTotal, setDetectionsTotal] = useState(0);
  const [detectionsPage, setDetectionsPage] = useState(0);
  
  // Missions state
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionsTotal, setMissionsTotal] = useState(0);
  const [missionsPage, setMissionsPage] = useState(0);
  
  // Comparisons state
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [comparisonsTotal, setComparisonsTotal] = useState(0);
  const [comparisonsPage, setComparisonsPage] = useState(0);
  
  // Filters
  const [filters, setFilters] = useState<ReportFilters>({
    limit: 20,
    analysis_mode: '',
    start_date: '',
    end_date: '',
  });

  // Load data on tab change
  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboard();
    } else if (activeTab === 'detections') {
      loadDetections();
    } else if (activeTab === 'missions') {
      loadMissions();
    } else if (activeTab === 'comparisons') {
      loadComparisons();
    }
  }, [activeTab, detectionsPage, missionsPage, comparisonsPage, dashboardDays]);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const stats = await reportsService.getDashboardStats(dashboardDays);
      setDashboardStats(stats);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadDetections = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportsService.getDetections({
        ...filters,
        offset: detectionsPage * (filters.limit || 20),
      });
      setDetections(response.detections);
      setDetectionsTotal(response.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load detections');
    } finally {
      setLoading(false);
    }
  };

  const loadMissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportsService.getMissions({
        limit: filters.limit,
        offset: missionsPage * (filters.limit || 20),
        start_date: filters.start_date,
        end_date: filters.end_date,
      });
      setMissions(response.missions);
      setMissionsTotal(response.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load missions');
    } finally {
      setLoading(false);
    }
  };

  const loadComparisons = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportsService.getComparisons({
        limit: filters.limit,
        offset: comparisonsPage * (filters.limit || 20),
        start_date: filters.start_date,
        end_date: filters.end_date,
      });
      setComparisons(response.comparisons);
      setComparisonsTotal(response.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load comparisons');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      await reportsService.exportDetectionsCSV(filters);
    } catch (err: any) {
      setError(err.message || 'Export failed');
    }
  };

  const handleExportJSON = async () => {
    try {
      await reportsService.exportDetectionsJSON(filters);
    } catch (err: any) {
      setError(err.message || 'Export failed');
    }
  };

  const handleExportSummary = async () => {
    try {
      await reportsService.exportSummaryReport(dashboardDays);
    } catch (err: any) {
      setError(err.message || 'Export failed');
    }
  };

  const applyFilters = () => {
    setDetectionsPage(0);
    setMissionsPage(0);
    setComparisonsPage(0);
    if (activeTab === 'detections') loadDetections();
    else if (activeTab === 'missions') loadMissions();
    else if (activeTab === 'comparisons') loadComparisons();
  };

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: <ChartIcon size={18} /> },
    { id: 'detections' as TabType, label: 'Detections', icon: <SearchIcon size={18} /> },
    { id: 'missions' as TabType, label: 'Missions', icon: <FolderIcon size={18} /> },
    { id: 'comparisons' as TabType, label: 'Comparisons', icon: <CompareIcon size={18} /> },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
              <ChartIcon size={26} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Reports & Analytics</h2>
              <p className="text-gray-400 text-sm">View detection history, statistics, and export reports</p>
            </div>
          </div>
          
          {/* Export Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2"
            >
              <DownloadIcon size={16} />
              CSV
            </button>
            <button
              onClick={handleExportJSON}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2"
            >
              <FileTextIcon size={16} />
              JSON
            </button>
            <button
              onClick={handleExportSummary}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2"
            >
              <ChartIcon size={16} />
              Summary
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="glass-panel rounded-xl p-2">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500 rounded-lg text-red-200 flex items-center gap-2">
          <AlertCircleIcon size={20} />
          {error}
        </div>
      )}

      {/* Content Area */}
      <div className="glass-panel rounded-xl p-6">
        {loading ? (
          <div className="text-center py-12">
            <SpinnerIcon size={40} className="text-emerald-500 mx-auto" />
            <p className="text-gray-400 mt-4">Loading...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView 
                stats={dashboardStats} 
                days={dashboardDays}
                onDaysChange={setDashboardDays}
                onRefresh={loadDashboard}
              />
            )}
            
            {activeTab === 'detections' && (
              <DetectionsView
                detections={detections}
                total={detectionsTotal}
                page={detectionsPage}
                limit={filters.limit || 20}
                filters={filters}
                onFiltersChange={setFilters}
                onApplyFilters={applyFilters}
                onPageChange={setDetectionsPage}
              />
            )}
            
            {activeTab === 'missions' && (
              <MissionsView
                missions={missions}
                total={missionsTotal}
                page={missionsPage}
                limit={filters.limit || 20}
                onPageChange={setMissionsPage}
              />
            )}
            
            {activeTab === 'comparisons' && (
              <ComparisonsView
                comparisons={comparisons}
                total={comparisonsTotal}
                page={comparisonsPage}
                limit={filters.limit || 20}
                onPageChange={setComparisonsPage}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

// Dashboard View Component
const DashboardView: React.FC<{
  stats: DashboardStats | null;
  days: number;
  onDaysChange: (days: number) => void;
  onRefresh: () => void;
}> = ({ stats, days, onDaysChange, onRefresh }) => {
  if (!stats) {
    return (
      <div className="text-center py-12 text-gray-500">
        <ChartIcon size={48} className="mx-auto mb-4 opacity-50" />
        <p>No statistics available. Start analyzing images to see reports.</p>
      </div>
    );
  }

  const summary = stats.summary;

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-white">Analytics Overview</h3>
        <div className="flex items-center gap-3">
          <select
            value={days}
            onChange={(e) => onDaysChange(parseInt(e.target.value))}
            className="bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
          <button
            onClick={onRefresh}
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 rounded-lg transition-all"
          >
            <RefreshIcon size={18} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Detections"
          value={summary.total_detections}
          subtitle={`${summary.recent_detections} recent`}
          color="blue"
          icon={<SearchIcon size={24} />}
        />
        <StatCard
          title="Total Missions"
          value={summary.total_missions}
          subtitle={`${summary.recent_missions} recent`}
          color="green"
          icon={<FolderIcon size={24} />}
        />
        <StatCard
          title="Comparisons"
          value={summary.total_comparisons}
          color="purple"
          icon={<CompareIcon size={24} />}
        />
        <StatCard
          title="Avg Confidence"
          value={`${summary.average_confidence}%`}
          color="orange"
          icon={<ChartIcon size={24} />}
        />
      </div>

      {/* Analysis Mode Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800/50 rounded-xl p-5">
          <h4 className="text-lg font-semibold text-white mb-4">Analysis by Mode</h4>
          <div className="space-y-3">
            {Object.entries(stats.by_analysis_mode).map(([mode, count]) => (
              <div key={mode} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                  {mode === 'llm' && <BrainIcon size={20} className="text-blue-400" />}
                  {mode === 'ml' && <CpuIcon size={20} className="text-green-400" />}
                  {mode === 'hybrid' && <ZapIcon size={20} className="text-purple-400" />}
                  {!['llm', 'ml', 'hybrid'].includes(mode) && <BoxIcon size={20} className="text-gray-400" />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-gray-300 uppercase">{mode}</span>
                    <span className="text-sm font-bold text-white">{count}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        mode === 'llm' ? 'bg-blue-500' :
                        mode === 'ml' ? 'bg-green-500' :
                        mode === 'hybrid' ? 'bg-purple-500' : 'bg-gray-500'
                      }`}
                      style={{ width: `${(count / summary.total_detections) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Detected */}
        <div className="bg-gray-800/50 rounded-xl p-5">
          <h4 className="text-lg font-semibold text-white mb-4">Top Detected Objects</h4>
          {stats.top_detected.length > 0 ? (
            <div className="space-y-2">
              {stats.top_detected.slice(0, 8).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-700/50 last:border-0">
                  <span className="text-gray-300">{item.species}</span>
                  <span className="text-white font-bold">{item.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No detections yet</p>
          )}
        </div>
      </div>

      {/* Daily Trend */}
      {stats.daily_trend.length > 0 && (
        <div className="bg-gray-800/50 rounded-xl p-5">
          <h4 className="text-lg font-semibold text-white mb-4">Detection Trend</h4>
          <div className="flex items-end gap-1 h-32">
            {stats.daily_trend.map((day, idx) => {
              const maxCount = Math.max(...stats.daily_trend.map(d => d.count));
              const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
              return (
                <div
                  key={idx}
                  className="flex-1 bg-emerald-500/80 hover:bg-emerald-400 rounded-t transition-all cursor-pointer group relative"
                  style={{ height: `${Math.max(height, 4)}%` }}
                  title={`${day.date}: ${day.count} detections`}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:block bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    {day.count}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>{stats.daily_trend[0]?.date}</span>
            <span>{stats.daily_trend[stats.daily_trend.length - 1]?.date}</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Stat Card Component
const StatCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
  icon: React.ReactNode;
}> = ({ title, value, subtitle, color, icon }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-700',
    green: 'from-emerald-500 to-emerald-700',
    purple: 'from-purple-500 to-purple-700',
    orange: 'from-orange-500 to-orange-700',
  };

  return (
    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700/50">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400 mb-1">{title}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center text-white`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

// Detections View Component
const DetectionsView: React.FC<{
  detections: Detection[];
  total: number;
  page: number;
  limit: number;
  filters: ReportFilters;
  onFiltersChange: (filters: ReportFilters) => void;
  onApplyFilters: () => void;
  onPageChange: (page: number) => void;
}> = ({ detections, total, page, limit, filters, onFiltersChange, onApplyFilters, onPageChange }) => {
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 bg-gray-800/30 rounded-lg">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Analysis Mode</label>
          <select
            value={filters.analysis_mode || ''}
            onChange={(e) => onFiltersChange({ ...filters, analysis_mode: e.target.value })}
            className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Modes</option>
            <option value="llm">LLM</option>
            <option value="ml">ML</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Start Date</label>
          <input
            type="date"
            value={filters.start_date || ''}
            onChange={(e) => onFiltersChange({ ...filters, start_date: e.target.value })}
            className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">End Date</label>
          <input
            type="date"
            value={filters.end_date || ''}
            onChange={(e) => onFiltersChange({ ...filters, end_date: e.target.value })}
            className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Search</label>
          <input
            type="text"
            placeholder="Species/object..."
            value={filters.species || ''}
            onChange={(e) => onFiltersChange({ ...filters, species: e.target.value })}
            className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={onApplyFilters}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 px-4 rounded-lg transition-all text-sm"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          Showing {detections.length} of {total} detections
        </p>
      </div>

      {/* Table */}
      {detections.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <SearchIcon size={48} className="mx-auto mb-4 opacity-50" />
          <p>No detections found. Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800/80 border-b border-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Timestamp</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Object/Species</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Count</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Confidence</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Mode</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Source</th>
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
                  <td className="px-4 py-3 text-white font-medium">{detection.species}</td>
                  <td className="px-4 py-3 text-white">{detection.count}</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${
                      detection.confidence >= 0.8 ? 'text-green-400' :
                      detection.confidence >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {(detection.confidence * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      detection.analysis_mode === 'llm' ? 'bg-blue-600 text-white' :
                      detection.analysis_mode === 'ml' ? 'bg-green-600 text-white' :
                      detection.analysis_mode === 'hybrid' ? 'bg-purple-600 text-white' :
                      'bg-gray-600 text-white'
                    }`}>
                      {detection.analysis_mode?.toUpperCase() || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs max-w-[150px] truncate">
                    {detection.source_file || 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => onPageChange(Math.max(0, page - 1))}
            disabled={page === 0}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-gray-400 text-sm">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

// Missions View Component
const MissionsView: React.FC<{
  missions: Mission[];
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}> = ({ missions, total, page, limit, onPageChange }) => {
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Analysis Missions</h3>
        <p className="text-sm text-gray-400">{total} missions total</p>
      </div>

      {missions.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <FolderIcon size={48} className="mx-auto mb-4 opacity-50" />
          <p>No missions found.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {missions.map((mission) => (
            <div key={mission.id} className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50 hover:border-gray-600 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-white font-medium">{mission.name}</h4>
                  <p className="text-sm text-gray-400 mt-1">
                    {new Date(mission.created_at).toLocaleString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  mission.status === 'completed' ? 'bg-green-600 text-white' :
                  mission.status === 'processing' ? 'bg-blue-600 text-white' :
                  mission.status === 'failed' ? 'bg-red-600 text-white' :
                  'bg-gray-600 text-white'
                }`}>
                  {mission.status.toUpperCase()}
                </span>
              </div>
              <div className="flex gap-6 mt-3 text-sm">
                <div>
                  <span className="text-gray-500">Detections:</span>{' '}
                  <span className="text-white font-bold">{mission.detection_count || 0}</span>
                </div>
                <div>
                  <span className="text-gray-500">Source:</span>{' '}
                  <span className="text-gray-300">{mission.source_type}</span>
                </div>
                <div>
                  <span className="text-gray-500">Frames:</span>{' '}
                  <span className="text-gray-300">{mission.processed_frames}/{mission.total_frames || '?'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => onPageChange(Math.max(0, page - 1))}
            disabled={page === 0}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-gray-400 text-sm">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

// Comparisons View Component
const ComparisonsView: React.FC<{
  comparisons: Comparison[];
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}> = ({ comparisons, total, page, limit, onPageChange }) => {
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Image Comparisons</h3>
        <p className="text-sm text-gray-400">{total} comparisons total</p>
      </div>

      {comparisons.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <CompareIcon size={48} className="mx-auto mb-4 opacity-50" />
          <p>No comparisons found. Compare images to see change analysis here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {comparisons.map((comparison) => (
            <div key={comparison.id} className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">{comparison.label1}</span>
                  <span className="text-gray-500">→</span>
                  <span className="text-gray-400">{comparison.label2}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(comparison.created_at).toLocaleString()}
                </span>
              </div>
              
              <p className="text-sm text-gray-300 mb-3">{comparison.summary}</p>
              
              <div className="flex gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Change Score:</span>{' '}
                  <span className={`font-bold ${
                    comparison.overall_change_score > 0.5 ? 'text-red-400' :
                    comparison.overall_change_score > 0.2 ? 'text-yellow-400' : 'text-green-400'
                  }`}>
                    {((comparison.overall_change_score || 0) * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Changes:</span>{' '}
                  <span className="text-white">{comparison.changes?.length || 0}</span>
                </div>
              </div>
              
              <div className="flex gap-2 mt-3 text-xs">
                <span className="px-2 py-1 bg-gray-700 rounded text-gray-300 truncate max-w-[200px]">
                  {comparison.source_file1}
                </span>
                <span className="text-gray-500">vs</span>
                <span className="px-2 py-1 bg-gray-700 rounded text-gray-300 truncate max-w-[200px]">
                  {comparison.source_file2}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => onPageChange(Math.max(0, page - 1))}
            disabled={page === 0}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-gray-400 text-sm">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 bg-gray-800 text-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ReportsModule;
