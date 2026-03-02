/**
 * Batch Results View Component
 * Displays analysis results from completed batch jobs
 * Grid/list view with thumbnails, filtering, export, batch summary, and rich detail modal
 */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import batchService from '../services/batchService';
import type { Detection, JobResults } from '../services/batchService';
import { BatchJobWebSocket, type JobProgressMessage } from '../services/websocketService';
import { getFriendlyName } from '../utils/nameMapper';
import { sanitizeText } from '../utils/sanitize';
import { useBatchJobResults } from '../api/hooks';
import { queryKeys } from '../api/queryKeys';
import {
  GridIcon,
  ListIcon,
  DownloadIcon,
  ImageIcon,
  VideoIcon,
  TargetIcon,
  SearchIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  SpinnerIcon,
  EyeIcon,
  AlertCircleIcon,
  XIcon,
  ChartIcon,
  LeafIcon,
  FileTextIcon,
  ClockIcon,
  CheckCircleIcon,
  RefreshIcon,
} from './icons/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
const BACKEND_BASE = API_URL.replace(/\/api\/v1\/?$/, '');

/**
 * Build the full URL to a detection thumbnail.
 * Returns null if no thumbnail is available.
 */
function getThumbnailUrl(d: Detection): string | null {
  if (!d.thumbnail_path) return null;
  return `${BACKEND_BASE}/thumbnails/${d.thumbnail_path}`;
}

/**
 * Get a meaningful display name for a detection.
 * Falls back through: species -> scene_classification -> top detected object category -> "Analysis"
 */
function getDisplayName(d: Detection): string {
  if (d.species && d.species !== 'None' && d.species !== 'Unknown' && d.species !== 'none') {
    return d.species;
  }
  if (d.scene_classification) {
    return d.scene_classification.charAt(0).toUpperCase() + d.scene_classification.slice(1);
  }
  if (d.detected_objects) {
    const topCategory = Object.entries(d.detected_objects)
      .sort((a, b) => ((b[1] as any).count || 0) - ((a[1] as any).count || 0))[0];
    if (topCategory) {
      return getFriendlyName(topCategory[0]);
    }
  }
  if (d.detected_categories && d.detected_categories.length > 0) {
    return getFriendlyName(d.detected_categories[0]);
  }
  return 'Scene Analysis';
}

/**
 * Get a short filename suitable for display (strip path, truncate)
 */
function shortFilename(name: string | undefined): string {
  if (!name) return 'Unknown file';
  const parts = name.split('/');
  return parts[parts.length - 1];
}

/**
 * Get top 3 detected object categories as display tags
 */
function getTopObjectTags(d: Detection): Array<{ name: string; count: number }> {
  if (!d.detected_objects) return [];
  return Object.entries(d.detected_objects)
    .map(([key, val]) => ({ name: getFriendlyName(key), count: (val as any).count || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

/**
 * Reusable detection card with hover zoom on thumbnails and color-coded confidence
 */
function DetectionCard({
  detection,
  onClick,
  getConfidenceBgColor,
}: {
  detection: Detection;
  onClick: (d: Detection) => void;
  getConfidenceBgColor: (c: number) => string;
}) {
  const displayName = getDisplayName(detection);
  const fname = shortFilename(detection.source_file);
  const objectTags = getTopObjectTags(detection);
  const thumbUrl = getThumbnailUrl(detection);

  return (
    <div
      onClick={() => onClick(detection)}
      className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden hover:border-emerald-500/50 transition-all cursor-pointer group flex flex-col"
    >
      <div className="relative aspect-video bg-gray-700/30 overflow-hidden">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={fname}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {detection.frame_number !== undefined ? (
              <VideoIcon size={32} className="text-purple-400 opacity-40" />
            ) : (
              <ImageIcon size={32} className="text-blue-400 opacity-40" />
            )}
          </div>
        )}
        <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow ${getConfidenceBgColor(detection.confidence)}`}>
          {(detection.confidence * 100).toFixed(0)}%
        </div>
        {detection.frame_number !== undefined && (
          <span className="absolute top-2 left-2 text-[10px] px-1.5 py-0.5 bg-purple-600/80 backdrop-blur-sm rounded text-white shadow">
            Frame #{detection.frame_number}
          </span>
        )}
        <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center gap-1.5">
            {detection.frame_number !== undefined ? (
              <VideoIcon size={12} className="text-purple-300 flex-shrink-0" />
            ) : (
              <ImageIcon size={12} className="text-blue-300 flex-shrink-0" />
            )}
            <span className="text-[11px] text-gray-200 font-medium truncate">{fname}</span>
          </div>
        </div>
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <div className="flex items-center gap-1.5 text-white text-xs font-medium bg-emerald-600/80 px-3 py-1.5 rounded-full">
            <EyeIcon size={14} />
            View Details
          </div>
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col">
        <h4 className="font-bold text-white text-sm leading-snug mb-1">{displayName}</h4>
        {(detection.scene_overview || detection.scene_summary) && (
          <p className="text-xs text-gray-400 line-clamp-2 mb-2 leading-relaxed">
            {sanitizeText(detection.scene_overview || detection.scene_summary || '')}
          </p>
        )}
        <div className="mt-auto" />
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {detection.scene_classification && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-900/30 text-cyan-400 border border-cyan-500/30">
              {detection.scene_classification}
            </span>
          )}
          {objectTags.map(tag => (
            <span key={tag.name} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-700/50 text-gray-300 border border-gray-600/50">
              {tag.name} <span className="text-white font-bold">{tag.count}</span>
            </span>
          ))}
          {detection.count > 0 && objectTags.length === 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-900/30 text-emerald-400 border border-emerald-500/30">
              Objects: {detection.count}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface BatchResultsViewProps {
  jobId: string;
  onDetectionClick?: (detection: Detection) => void;
  showProgress?: boolean;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'confidence' | 'species' | 'timestamp' | 'filename';
type ExportFormat = 'csv' | 'json' | 'pdf';
type ResultTab = 'summary' | 'detections';
type GroupMode = 'none' | 'species';

interface ProgressState {
  status: string;
  progress_percent: number;
  current_file?: string;
  total_files: number;
  processed_files: number;
  failed_files: number;
  detection_count: number;
}

interface FileGroup {
  filename: string;
  detections: Detection[];
  topSpecies: string;
  avgConfidence: number;
  totalObjects: number;
  sceneClassification?: string;
  timeOfDay?: string;
  sceneSummary?: string;
}

const BatchResultsView: React.FC<BatchResultsViewProps> = ({
  jobId,
  onDetectionClick,
  showProgress = true,
}) => {
  const queryClient = useQueryClient();
  const {
    data: results = null,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useBatchJobResults(jobId, true);

  const error = queryError != null ? (queryError instanceof Error ? queryError.message : String(queryError)) : null;

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('confidence');
  const [sortAsc, setSortAsc] = useState(false);
  const [filterSpecies, setFilterSpecies] = useState<string>('');
  const [resultTab, setResultTab] = useState<ResultTab>('summary');

  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [groupMode, setGroupMode] = useState<GroupMode>('none');
  const [retrying, setRetrying] = useState(false);

  // WebSocket: progress updates and refetch results on job_complete
  useEffect(() => {
    if (!showProgress) return;

    const ws = new BatchJobWebSocket(jobId);

    ws.onMessage((message: JobProgressMessage) => {
      if (message.type === 'job_update') {
        setProgress({
          status: message.status || 'unknown',
          progress_percent: message.progress_percent || 0,
          current_file: message.current_file,
          total_files: message.total_files || 0,
          processed_files: message.processed_files || 0,
          failed_files: message.failed_files || 0,
          detection_count: message.detection_count || 0,
        });
        setIsProcessing(message.status === 'processing' || message.status === 'queued');
      } else if (message.type === 'job_complete') {
        setIsProcessing(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.batchJobResults(jobId) });
      }
    });

    ws.onConnect(() => {});
    ws.onDisconnect(() => {});

    ws.connect();

    return () => {
      ws.disconnect();
    };
  }, [jobId, showProgress, queryClient]);

  // Get unique display names for filter
  const uniqueSpecies = useMemo(() => {
    if (!results?.detections) return [];
    const names = new Set(results.detections.map(d => getDisplayName(d)).filter(Boolean));
    return Array.from(names).sort();
  }, [results?.detections]);

  // Filter and sort detections
  const filteredDetections = useMemo(() => {
    if (!results?.detections) return [];

    let filtered = [...results.detections];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(d =>
        d.species?.toLowerCase().includes(term) ||
        d.description?.toLowerCase().includes(term) ||
        d.scene_summary?.toLowerCase().includes(term) ||
        d.scene_overview?.toLowerCase().includes(term) ||
        d.source_file?.toLowerCase().includes(term)
      );
    }

    if (filterSpecies) {
      filtered = filtered.filter(d => getDisplayName(d) === filterSpecies);
    }

    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'confidence':
          comparison = (b.confidence || 0) - (a.confidence || 0);
          break;
        case 'species':
          comparison = (a.species || '').localeCompare(b.species || '');
          break;
        case 'timestamp':
          comparison = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
          break;
        case 'filename':
          comparison = (a.source_file || '').localeCompare(b.source_file || '');
          break;
      }
      return sortAsc ? -comparison : comparison;
    });

    return filtered;
  }, [results?.detections, searchTerm, filterSpecies, sortBy, sortAsc]);

  // Group detections by source file
  const fileGroups = useMemo((): FileGroup[] => {
    if (!results?.detections) return [];

    const groups: Record<string, Detection[]> = {};
    for (const d of results.detections) {
      const key = d.source_file || 'unknown';
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    }

    return Object.entries(groups).map(([filename, dets]) => {
      const speciesCounts: Record<string, number> = {};
      let totalConf = 0;
      let totalObjects = 0;

      for (const d of dets) {
        if (d.species) speciesCounts[d.species] = (speciesCounts[d.species] || 0) + 1;
        totalConf += d.confidence || 0;
        totalObjects += d.count || 0;
      }

      const topSpeciesRaw = Object.entries(speciesCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      const first = dets[0];
      const topSpecies = (topSpeciesRaw && topSpeciesRaw !== 'None' && topSpeciesRaw !== 'none')
        ? topSpeciesRaw
        : getDisplayName(first);

      return {
        filename,
        detections: dets,
        topSpecies,
        avgConfidence: dets.length > 0 ? totalConf / dets.length : 0,
        totalObjects,
        sceneClassification: first?.scene_classification || undefined,
        timeOfDay: first?.time_of_day || undefined,
        sceneSummary: first?.scene_overview || first?.scene_summary || undefined,
      };
    });
  }, [results?.detections]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!results?.detections) return null;

    const detections = results.detections;
    const speciesCounts: Record<string, number> = {};
    let totalObjects = 0;
    let avgConfidence = 0;
    const allCategories = new Set<string>();

    detections.forEach(d => {
      const displayName = getDisplayName(d);
      if (displayName) {
        speciesCounts[displayName] = (speciesCounts[displayName] || 0) + 1;
      }
      totalObjects += d.count || 0;
      avgConfidence += d.confidence || 0;

      if (d.detected_objects) {
        Object.keys(d.detected_objects).forEach(cat => allCategories.add(cat));
      }
      if (d.detected_categories) {
        d.detected_categories.forEach(cat => allCategories.add(cat));
      }
    });

    avgConfidence = detections.length > 0 ? avgConfidence / detections.length : 0;

    const sortedSpecies = Object.entries(speciesCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      totalDetections: detections.length,
      totalObjects,
      avgConfidence,
      uniqueSpeciesCount: Object.keys(speciesCounts).length,
      topSpecies: sortedSpecies,
      totalFiles: fileGroups.length,
      categories: Array.from(allCategories).sort(),
    };
  }, [results?.detections, fileGroups]);

  // Group by species for grouped view
  const speciesGroups = useMemo(() => {
    if (groupMode !== 'species' || !filteredDetections.length) return new Map<string, Detection[]>();
    const groups = new Map<string, Detection[]>();
    for (const d of filteredDetections) {
      const key = getDisplayName(d);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(d);
    }
    return groups;
  }, [filteredDetections, groupMode]);

  // Server-side summary data
  const serverSummary = results?.summary ?? null;
  const serverStats = results?.statistics ?? null;
  const serverCategories = results?.categories_found ?? null;

  const handleRetryAllFailed = useCallback(async () => {
    setRetrying(true);
    try {
      await batchService.retryFailedFiles(jobId);
    } catch {
      // swallow
    } finally {
      setRetrying(false);
    }
  }, [jobId]);

  // Export to CSV
  const exportToCSV = () => {
    if (!filteredDetections.length) return;

    const headers = ['ID', 'Species', 'Count', 'Confidence', 'File', 'Frame', 'Scene Classification', 'Time of Day', 'Scene Summary', 'Description', 'Timestamp'];
    const rows = filteredDetections.map(d => [
      d.id,
      d.species,
      d.count?.toString() || '0',
      (d.confidence * 100).toFixed(1) + '%',
      d.source_file || '',
      d.frame_number?.toString() || '',
      d.scene_classification || '',
      d.time_of_day || '',
      (d.scene_overview || d.scene_summary || '').replace(/,/g, ';'),
      d.description?.replace(/,/g, ';') || '',
      d.timestamp,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batch-results-${jobId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export to JSON
  const exportToJSON = () => {
    if (!filteredDetections.length) return;

    const json = JSON.stringify(filteredDetections, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batch-results-${jobId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export to PDF via backend
  const exportToPDF = async () => {
    setExporting(true);
    setExportError(null);

    try {
      const response = await fetch(`${API_URL}/reports/batch/${jobId}/export?format=pdf`, {
        method: 'GET',
        headers: { 'Accept': 'application/pdf' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to generate PDF');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batch-report-${jobId.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setExportError(err.message);
    } finally {
      setExporting(false);
    }
  };

  // Export handler
  const handleExport = (format: ExportFormat) => {
    switch (format) {
      case 'csv': exportToCSV(); break;
      case 'json': exportToJSON(); break;
      case 'pdf': exportToPDF(); break;
    }
  };

  // Unified click handler for all view modes
  const handleDetectionClick = (detection: Detection) => {
    setSelectedDetection(detection);
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-emerald-400';
    if (confidence >= 0.5) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getConfidenceBgColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'bg-emerald-500';
    if (confidence >= 0.5) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <SpinnerIcon size={32} className="text-blue-400" />
        <span className="ml-3 text-gray-400">Loading results...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-6 text-center">
        <AlertCircleIcon size={32} className="mx-auto mb-3 text-red-400" />
        <p className="text-red-200 mb-4">{error}</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-red-600/50 hover:bg-red-600 text-white rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!results || !results.detections?.length) {
    return (
      <div className="text-center py-12 text-gray-400">
        <TargetIcon size={48} className="mx-auto mb-4 opacity-50" />
        <p>No detections found in this batch job.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Bar (shown during processing) */}
      {showProgress && isProcessing && progress && (
        <div className="bg-blue-900/30 border border-blue-500/50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <SpinnerIcon size={18} className="text-blue-400" />
              <span className="text-blue-200 font-medium">Processing...</span>
            </div>
            <span className="text-blue-200 text-sm">
              {progress.processed_files} / {progress.total_files} files
            </span>
          </div>

          <div className="w-full bg-blue-900/50 rounded-full h-2.5 mb-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${progress.progress_percent}%` }}
            />
          </div>

          <div className="flex justify-between text-xs text-blue-300">
            <span>{progress.progress_percent.toFixed(1)}% complete</span>
            {progress.current_file && (
              <span className="truncate max-w-[300px]">
                Processing: {progress.current_file}
              </span>
            )}
            <span>{progress.detection_count} detections found</span>
          </div>
        </div>
      )}

      {/* Export Error */}
      {exportError && (
        <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircleIcon size={18} className="text-red-400" />
            <span className="text-red-200">{exportError}</span>
          </div>
          <button onClick={() => setExportError(null)} className="text-red-400 hover:text-red-200">
            <XIcon size={18} />
          </button>
        </div>
      )}

      {/* Enhanced Statistics Dashboard */}
      {stats && (
        <div className="space-y-4">
          {/* Main stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <FileTextIcon size={14} className="text-gray-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Files</span>
              </div>
              <div className="text-2xl font-bold text-white">{stats.totalFiles}</div>
              {serverSummary && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-blue-400">{serverSummary.image_count} img</span>
                  <span className="text-[10px] text-purple-400">{serverSummary.video_count} vid</span>
                </div>
              )}
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <TargetIcon size={14} className="text-emerald-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Detections</span>
              </div>
              <div className="text-2xl font-bold text-white">{stats.totalDetections}</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <LeafIcon size={14} className="text-cyan-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Species</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {serverStats?.unique_species_count ?? stats.uniqueSpeciesCount}
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <ChartIcon size={14} className="text-yellow-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Avg Conf.</span>
              </div>
              <div className={`text-2xl font-bold ${getConfidenceColor(serverStats?.avg_confidence ?? stats.avgConfidence)}`}>
                {((serverStats?.avg_confidence ?? stats.avgConfidence) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Success</span>
              </div>
              <div className="text-2xl font-bold text-emerald-400">
                {serverSummary ? `${serverSummary.success_rate}%` : '100%'}
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <ClockIcon size={14} className="text-gray-400" />
                <span className="text-xs text-gray-400 uppercase tracking-wider">Time</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {serverSummary?.processing_time_seconds != null
                  ? batchService.formatDuration(serverSummary.processing_time_seconds)
                  : '-'}
              </div>
            </div>
          </div>

          {/* Confidence distribution */}
          {serverStats?.confidence_distribution && (
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Confidence Distribution</h4>
              <div className="flex items-end gap-3 h-16">
                {(() => {
                  const dist = serverStats.confidence_distribution;
                  const maxVal = Math.max(dist.high, dist.medium, dist.low, 1);
                  const bars = [
                    { label: 'High (80%+)', value: dist.high, color: 'bg-emerald-500' },
                    { label: 'Medium (50-80%)', value: dist.medium, color: 'bg-yellow-500' },
                    { label: 'Low (<50%)', value: dist.low, color: 'bg-red-500' },
                  ];
                  return bars.map((bar) => (
                    <div key={bar.label} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-sm font-bold text-white">{bar.value}</span>
                      <div className="w-full bg-gray-700/50 rounded-full overflow-hidden" style={{ height: '32px' }}>
                        <div
                          className={`w-full ${bar.color} rounded-full transition-all duration-500`}
                          style={{ height: `${(bar.value / maxVal) * 100}%`, marginTop: 'auto' }}
                        />
                      </div>
                      <span className="text-[10px] text-gray-500 text-center leading-tight">{bar.label}</span>
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Failed Files Panel */}
      {results && (results.failed_files ?? 0) > 0 && (
        <div className="bg-red-900/15 border border-red-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertCircleIcon size={18} className="text-red-400" />
              <h4 className="text-sm font-semibold text-red-300">
                {results.failed_files} File{results.failed_files !== 1 ? 's' : ''} Failed
              </h4>
            </div>
            <button
              type="button"
              onClick={handleRetryAllFailed}
              disabled={retrying}
              className="px-4 py-2 bg-red-600/40 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {retrying ? <SpinnerIcon size={16} /> : <RefreshIcon size={16} />}
              Retry All Failed
            </button>
          </div>
          <p className="text-xs text-red-400/70">
            Some files could not be processed. Click "Retry All Failed" to reprocess them.
          </p>
        </div>
      )}

      {/* Result Tabs: Summary / Detections */}
      <div className="flex items-center gap-1 border-b border-gray-700/50">
        <button
          onClick={() => setResultTab('summary')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            resultTab === 'summary'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <ChartIcon size={16} />
          Batch Summary
        </button>
        <button
          onClick={() => setResultTab('detections')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            resultTab === 'detections'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <TargetIcon size={16} />
          All Detections ({filteredDetections.length})
        </button>
      </div>

      {/* ============================================================ */}
      {/* SUMMARY TAB                                                  */}
      {/* ============================================================ */}
      {resultTab === 'summary' && (
        <div className="space-y-6">
          {/* Top Species / Categories Bar Chart - prefer server-side data */}
          {(() => {
            const speciesData: Array<[string, number]> = serverCategories
              ? Object.entries(serverCategories).sort((a, b) => b[1] - a[1]).slice(0, 10)
              : stats?.topSpecies ?? [];

            if (!speciesData.length) return null;

            const maxCount = speciesData[0][1];

            return (
              <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
                  Top Detected Species / Objects
                </h4>
                <div className="space-y-3">
                  {speciesData.map(([species, count]) => {
                    const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
                    return (
                      <button
                        key={species}
                        type="button"
                        onClick={() => {
                          setFilterSpecies(filterSpecies === species ? '' : species);
                          setResultTab('detections');
                        }}
                        className="flex items-center gap-3 w-full group hover:bg-gray-700/20 rounded-lg px-2 py-1 -mx-2 transition-colors"
                      >
                        <span className="text-sm text-gray-300 w-40 truncate font-medium text-left group-hover:text-emerald-400 transition-colors">
                          {species}
                        </span>
                        <div className="flex-1 h-3 bg-gray-700/50 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-sm text-white font-bold w-8 text-right">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Detected Categories */}
          {stats?.categories && stats.categories.length > 0 && (
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">Detected Categories Across All Files</h4>
              <div className="flex flex-wrap gap-2">
                {stats.categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setFilterSpecies(filterSpecies === getFriendlyName(cat) ? '' : getFriendlyName(cat));
                      setResultTab('detections');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      filterSpecies === getFriendlyName(cat)
                        ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/50'
                        : 'bg-gray-700/50 text-gray-300 border-gray-600/50 hover:border-emerald-500/30'
                    }`}
                  >
                    {getFriendlyName(cat)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* File-by-File Summary */}
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-700/50">
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                File-by-File Analysis ({fileGroups.length} files)
              </h4>
            </div>
            <div className="divide-y divide-gray-700/50">
              {fileGroups.map((group) => (
                <div
                  key={group.filename}
                  className="px-5 py-4 hover:bg-gray-700/20 transition-colors cursor-pointer"
                  onClick={() => {
                    setFilterSpecies('');
                    setSearchTerm(group.filename);
                    setResultTab('detections');
                  }}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {(() => {
                        const groupThumb = getThumbnailUrl(group.detections[0]);
                        return groupThumb ? (
                          <img
                            src={groupThumb}
                            alt={shortFilename(group.filename)}
                            className="mt-0.5 w-14 h-10 rounded-lg object-cover flex-shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="mt-0.5 w-14 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center flex-shrink-0">
                            {group.filename.match(/\.(mp4|mov|avi|webm|mkv)$/i)
                              ? <VideoIcon size={18} className="text-purple-400" />
                              : <ImageIcon size={18} className="text-blue-400" />
                            }
                          </div>
                        );
                      })()}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-white truncate">{shortFilename(group.filename)}</p>
                          {group.sceneClassification && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-cyan-900/40 text-cyan-300 border border-cyan-500/30 flex-shrink-0">
                              {group.sceneClassification}
                            </span>
                          )}
                          {group.timeOfDay && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-purple-900/40 text-purple-300 border border-purple-500/30 flex-shrink-0">
                              {group.timeOfDay.replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-emerald-400 font-medium mt-0.5">{group.topSpecies}</p>
                        {group.sceneSummary && (
                          <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">{group.sceneSummary}</p>
                        )}
                        <p className="text-[10px] text-gray-500 mt-1">
                          {group.detections.length} detection{group.detections.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-5 flex-shrink-0 pt-1">
                      <div className="text-center">
                        <p className="text-xs text-gray-500 mb-0.5">Objects</p>
                        <p className="text-lg font-bold text-white">{group.totalObjects}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-gray-500 mb-0.5">Conf.</p>
                        <p className={`text-lg font-bold ${getConfidenceColor(group.avgConfidence)}`}>
                          {(group.avgConfidence * 100).toFixed(0)}%
                        </p>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-gray-700/30 flex items-center justify-center">
                        <EyeIcon size={14} className="text-gray-500" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* DETECTIONS TAB                                               */}
      {/* ============================================================ */}
      {resultTab === 'detections' && (
        <div className="space-y-4">
          {/* Top Species Pill Filter */}
          {stats?.topSpecies && stats.topSpecies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setFilterSpecies('')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  !filterSpecies
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                }`}
              >
                All
              </button>
              {stats.topSpecies.map(([species]) => (
                <button
                  key={species}
                  onClick={() => setFilterSpecies(filterSpecies === species ? '' : species)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    filterSpecies === species
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {species}
                </button>
              ))}
            </div>
          )}

          {/* Filters and Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search detections..."
                className="w-full pl-10 pr-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-emerald-500 focus:outline-none"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <XIcon size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-emerald-500 focus:outline-none text-sm"
              >
                <option value="confidence">Sort by Confidence</option>
                <option value="species">Sort by Species</option>
                <option value="filename">Sort by File</option>
                <option value="timestamp">Sort by Time</option>
              </select>

              <button
                onClick={() => setSortAsc(!sortAsc)}
                className="p-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                title={sortAsc ? 'Ascending' : 'Descending'}
              >
                {sortAsc ? <ChevronUpIcon size={18} /> : <ChevronDownIcon size={18} />}
              </button>

              {/* Group toggle */}
              <button
                onClick={() => setGroupMode(groupMode === 'species' ? 'none' : 'species')}
                className={`px-3 py-2 text-sm rounded-lg border transition-colors flex items-center gap-1.5 ${
                  groupMode === 'species'
                    ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-400'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-emerald-500/30'
                }`}
                title="Group by species"
              >
                <LeafIcon size={14} />
                Group
              </button>

              {/* View Toggle */}
              <div className="flex rounded-lg overflow-hidden border border-gray-600">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${viewMode === 'grid' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                  title="Grid View"
                >
                  <GridIcon size={18} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${viewMode === 'list' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                  title="List View"
                >
                  <ListIcon size={18} />
                </button>
              </div>

              {/* Export */}
              <div className="relative group">
                <button
                  className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2 disabled:opacity-50"
                  disabled={exporting}
                >
                  {exporting ? <SpinnerIcon size={18} /> : <DownloadIcon size={18} />}
                  {exporting ? 'Exporting...' : 'Export'}
                </button>
                <div className="absolute right-0 top-full mt-1 w-48 bg-gray-800 rounded-lg shadow-xl border border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button
                    onClick={() => handleExport('csv')}
                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2 rounded-t-lg"
                  >
                    <DownloadIcon size={14} />
                    Export as CSV
                  </button>
                  <button
                    onClick={() => handleExport('json')}
                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                  >
                    <DownloadIcon size={14} />
                    Export as JSON
                  </button>
                  <hr className="border-gray-700 my-1" />
                  <button
                    onClick={() => handleExport('pdf')}
                    className="w-full px-4 py-2 text-left text-sm text-emerald-300 hover:bg-gray-700 flex items-center gap-2 rounded-b-lg"
                  >
                    <DownloadIcon size={14} />
                    Download PDF Report
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Results Count */}
          <div className="text-sm text-gray-400">
            Showing {filteredDetections.length} of {results.detections.length} detections
            {filterSpecies && <span className="ml-2 text-emerald-400">(filtered: {filterSpecies})</span>}
            {searchTerm && <span className="ml-2 text-cyan-400">(search: "{searchTerm}")</span>}
          </div>

          {/* Grid View */}
          {viewMode === 'grid' ? (
            <>
              {/* Grouped by species */}
              {groupMode === 'species' && speciesGroups.size > 0 ? (
                <div className="space-y-6">
                  {Array.from(speciesGroups.entries()).map(([species, dets]) => (
                    <div key={species}>
                      <div className="flex items-center gap-2 mb-3">
                        <LeafIcon size={16} className="text-emerald-400" />
                        <h4 className="text-sm font-semibold text-white">{species}</h4>
                        <span className="text-xs text-gray-500">({dets.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {dets.map((detection) => (
                          <DetectionCard
                            key={detection.id}
                            detection={detection}
                            onClick={handleDetectionClick}
                            getConfidenceBgColor={getConfidenceBgColor}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredDetections.map((detection) => (
                    <DetectionCard
                      key={detection.id}
                      detection={detection}
                      onClick={handleDetectionClick}
                      getConfidenceBgColor={getConfidenceBgColor}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            /* List View */
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-700/30">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      File / Detection
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">
                      Scene
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Objects
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Confidence
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {filteredDetections.map((detection) => {
                    const displayName = getDisplayName(detection);
                    const fname = shortFilename(detection.source_file);
                    const thumbUrl = getThumbnailUrl(detection);
                    return (
                      <tr
                        key={detection.id}
                        onClick={() => handleDetectionClick(detection)}
                        className="hover:bg-gray-700/30 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={fname}
                                className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center flex-shrink-0">
                                {detection.frame_number !== undefined ? (
                                  <VideoIcon size={16} className="text-purple-400" />
                                ) : (
                                  <ImageIcon size={16} className="text-blue-400" />
                                )}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-white font-medium text-sm truncate">{fname}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-emerald-400 font-medium">{displayName}</span>
                                {detection.frame_number !== undefined && (
                                  <span className="text-[10px] text-purple-400">Frame #{detection.frame_number}</span>
                                )}
                                {detection.scene_classification && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-900/30 text-cyan-400 border border-cyan-500/30">
                                    {detection.scene_classification}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs hidden lg:table-cell">
                          <span className="line-clamp-2 max-w-[300px] leading-relaxed">
                            {sanitizeText(detection.scene_overview || detection.scene_summary || '') || '-'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-white text-sm font-medium">
                          {detection.count || 0}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-medium text-sm ${getConfidenceColor(detection.confidence)}`}>
                            {(detection.confidence * 100).toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button className="p-1.5 rounded-lg bg-gray-700/50 hover:bg-emerald-600/50 text-gray-400 hover:text-white transition-colors">
                            <EyeIcon size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* UNIFIED DETAIL MODAL — Works for all view modes              */}
      {/* ============================================================ */}
      {selectedDetection && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-center p-4 pt-[5vh] overflow-y-auto"
          onClick={() => setSelectedDetection(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700/50 rounded-2xl max-w-3xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/50">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  selectedDetection.frame_number !== undefined
                    ? 'bg-purple-600/20'
                    : 'bg-blue-600/20'
                }`}>
                  {selectedDetection.frame_number !== undefined
                    ? <VideoIcon size={20} className="text-purple-400" />
                    : <ImageIcon size={20} className="text-blue-400" />
                  }
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-300 truncate">
                    {shortFilename(selectedDetection.source_file)}
                    {selectedDetection.frame_number !== undefined && (
                      <span className="ml-2 text-purple-400">Frame #{selectedDetection.frame_number}</span>
                    )}
                  </p>
                  <h3 className="text-lg font-bold text-white">
                    {getDisplayName(selectedDetection)}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetection(null)}
                className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
              >
                <XIcon size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
              {/* Image Preview */}
              {(() => {
                const modalThumbUrl = getThumbnailUrl(selectedDetection);
                return modalThumbUrl ? (
                  <div className="rounded-xl overflow-hidden bg-gray-800">
                    <img
                      src={modalThumbUrl}
                      alt={shortFilename(selectedDetection.source_file)}
                      className="w-full max-h-64 object-contain"
                    />
                  </div>
                ) : null;
              })()}

              {/* Key Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-gray-800/50 rounded-lg p-3">
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Confidence</div>
                  <div className={`text-xl font-bold ${getConfidenceColor(selectedDetection.confidence)}`}>
                    {(selectedDetection.confidence * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-3">
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Object Count</div>
                  <div className="text-xl font-bold text-white">{selectedDetection.count || 0}</div>
                </div>
                {selectedDetection.scene_classification && (
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Scene Type</div>
                    <div className="text-sm font-bold text-cyan-400">{selectedDetection.scene_classification}</div>
                  </div>
                )}
                {selectedDetection.time_of_day && (
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Time of Day</div>
                    <div className="text-sm font-bold text-purple-400">{selectedDetection.time_of_day.replace(/_/g, ' ')}</div>
                  </div>
                )}
                {selectedDetection.analysis_mode && (
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Analysis Mode</div>
                    <div className="text-sm font-bold text-amber-400 capitalize">{selectedDetection.analysis_mode}</div>
                  </div>
                )}
                {selectedDetection.decision_method && (
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Method</div>
                    <div className="text-sm font-bold text-gray-300 uppercase">{selectedDetection.decision_method}</div>
                  </div>
                )}
              </div>

              {/* Scene Overview */}
              {(selectedDetection.scene_overview || selectedDetection.scene_summary) && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <FileTextIcon size={14} />
                    Scene Overview
                  </h4>
                  <p className="text-gray-200 text-sm leading-relaxed">
                    {sanitizeText(selectedDetection.scene_overview || selectedDetection.scene_summary || '')}
                  </p>
                </div>
              )}

              {/* Scene Explanation (if different from overview) */}
              {selectedDetection.scene_explanation &&
                selectedDetection.scene_explanation !== selectedDetection.scene_overview && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Detailed Explanation
                  </h4>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {sanitizeText(selectedDetection.scene_explanation || '')}
                  </p>
                </div>
              )}

              {/* Detected Objects */}
              {selectedDetection.detected_objects && Object.keys(selectedDetection.detected_objects).length > 0 && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <TargetIcon size={14} />
                    Detected Objects
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Object.entries(selectedDetection.detected_objects).map(([category, data]) => {
                      const info = data as { count?: number; confidence?: number; types?: string[] };
                      return (
                        <div key={category} className="bg-gray-700/30 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-gray-300">{getFriendlyName(category)}</span>
                            <span className="text-sm font-bold text-white">{info.count ?? 0}</span>
                          </div>
                          {info.confidence !== undefined && (
                            <div className="w-full h-1.5 bg-gray-600/50 rounded-full overflow-hidden mb-1">
                              <div
                                className={`h-full rounded-full ${getConfidenceBgColor(info.confidence)}`}
                                style={{ width: `${(info.confidence * 100)}%` }}
                              />
                            </div>
                          )}
                          {info.types && info.types.length > 0 && (
                            <p className="text-[10px] text-gray-500 truncate">
                              {info.types.join(', ')}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* High Confidence Counts */}
              {selectedDetection.high_confidence_counts && Object.keys(selectedDetection.high_confidence_counts).length > 0 && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    High Confidence Counts (90%+)
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(selectedDetection.high_confidence_counts).map(([key, count]) => (
                      <span key={key} className="px-3 py-1.5 rounded-lg bg-emerald-900/30 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
                        {getFriendlyName(key)}: <span className="font-bold">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Environment */}
              {selectedDetection.environment && Object.keys(selectedDetection.environment).length > 0 && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <LeafIcon size={14} />
                    Environment
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(selectedDetection.environment).map(([key, value]) => (
                      <div key={key}>
                        <span className="text-[10px] text-gray-500 uppercase">{key.replace(/_/g, ' ')}</span>
                        <p className="text-sm text-gray-300">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ecological Assessment */}
              {selectedDetection.ecological_assessment && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <LeafIcon size={14} />
                    Ecological Assessment
                  </h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{selectedDetection.ecological_assessment}</p>
                </div>
              )}

              {/* Notable Features */}
              {selectedDetection.notable_features && selectedDetection.notable_features.length > 0 && (
                <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Notable Features</h4>
                  <ul className="space-y-1">
                    {selectedDetection.notable_features.map((feature, idx) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                        <span className="text-emerald-400 mt-1 flex-shrink-0">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Anomalies */}
              {selectedDetection.anomalies_detected && selectedDetection.anomalies_detected.length > 0 && (
                <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <AlertCircleIcon size={14} />
                    Anomalies Detected
                  </h4>
                  <div className="space-y-2">
                    {selectedDetection.anomalies_detected.map((anomaly, idx) => (
                      <div key={idx} className="bg-red-900/20 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            anomaly.severity === 'critical' ? 'bg-red-600 text-white'
                            : anomaly.severity === 'high' ? 'bg-orange-600 text-white'
                            : anomaly.severity === 'medium' ? 'bg-yellow-600 text-white'
                            : 'bg-gray-600 text-white'
                          }`}>
                            {anomaly.severity}
                          </span>
                          <span className="text-xs text-gray-400 capitalize">{anomaly.anomaly_type.replace(/_/g, ' ')}</span>
                        </div>
                        <p className="text-sm text-gray-300">{sanitizeText(anomaly.description || '')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-700/50 flex items-center justify-between">
              <p className="text-[10px] text-gray-500">
                ID: {selectedDetection.id.slice(0, 12)}...
                {selectedDetection.created_at && ` • ${new Date(selectedDetection.created_at).toLocaleString()}`}
              </p>
              <button
                onClick={() => setSelectedDetection(null)}
                className="px-4 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchResultsView;
