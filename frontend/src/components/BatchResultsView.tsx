/**
 * Batch Results View Component
 * Displays analysis results from completed batch jobs
 * Grid/list view with thumbnails, filtering, export, and real-time progress
 */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import batchService from '../services/batchService';
import type { Detection, JobResults } from '../services/batchService';
import { BatchJobWebSocket, type JobProgressMessage } from '../services/websocketService';
import {
  GridIcon,
  ListIcon,
  FilterIcon,
  DownloadIcon,
  ImageIcon,
  VideoIcon,
  TargetIcon,
  SearchIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  SpinnerIcon,
  EyeIcon,
  AlertCircleIcon,
  XIcon,
} from './icons/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

interface BatchResultsViewProps {
  jobId: string;
  onDetectionClick?: (detection: Detection) => void;
  showProgress?: boolean;
}

type ViewMode = 'grid' | 'list' | 'gallery';
type SortBy = 'confidence' | 'species' | 'timestamp' | 'filename';
type ExportFormat = 'csv' | 'json' | 'pdf';

interface ProgressState {
  status: string;
  progress_percent: number;
  current_file?: string;
  total_files: number;
  processed_files: number;
  failed_files: number;
  detection_count: number;
}

const BatchResultsView: React.FC<BatchResultsViewProps> = ({
  jobId,
  onDetectionClick,
  showProgress = true,
}) => {
  const [results, setResults] = useState<JobResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('confidence');
  const [sortAsc, setSortAsc] = useState(false);
  const [filterSpecies, setFilterSpecies] = useState<string>('');
  const [expandedDetection, setExpandedDetection] = useState<string | null>(null);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  
  // Progress tracking state
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  
  // Export state
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  
  // WebSocket connection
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
        // Reload results when job completes
        loadResults();
      }
    });
    
    ws.onConnect(() => setWsConnected(true));
    ws.onDisconnect(() => setWsConnected(false));
    
    ws.connect();
    
    return () => {
      ws.disconnect();
    };
  }, [jobId, showProgress]);
  
  // Load results
  useEffect(() => {
    loadResults();
  }, [jobId]);
  
  const loadResults = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await batchService.getJobResults(jobId, true);
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  // Get unique species for filter
  const uniqueSpecies = useMemo(() => {
    if (!results?.detections) return [];
    const species = new Set(results.detections.map(d => d.species).filter(Boolean));
    return Array.from(species).sort();
  }, [results?.detections]);
  
  // Filter and sort detections
  const filteredDetections = useMemo(() => {
    if (!results?.detections) return [];
    
    let filtered = [...results.detections];
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(d => 
        d.species?.toLowerCase().includes(term) ||
        d.description?.toLowerCase().includes(term) ||
        d.scene_summary?.toLowerCase().includes(term) ||
        d.source_file?.toLowerCase().includes(term)
      );
    }
    
    // Species filter
    if (filterSpecies) {
      filtered = filtered.filter(d => d.species === filterSpecies);
    }
    
    // Sort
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
  
  // Calculate statistics
  const stats = useMemo(() => {
    if (!results?.detections) return null;
    
    const detections = results.detections;
    const speciesCounts: Record<string, number> = {};
    let totalObjects = 0;
    let avgConfidence = 0;
    
    detections.forEach(d => {
      if (d.species) {
        speciesCounts[d.species] = (speciesCounts[d.species] || 0) + 1;
      }
      totalObjects += d.count || 0;
      avgConfidence += d.confidence || 0;
    });
    
    avgConfidence = detections.length > 0 ? avgConfidence / detections.length : 0;
    
    // Sort species by count
    const sortedSpecies = Object.entries(speciesCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    return {
      totalDetections: detections.length,
      totalObjects,
      avgConfidence,
      uniqueSpeciesCount: Object.keys(speciesCounts).length,
      topSpecies: sortedSpecies,
    };
  }, [results?.detections]);
  
  // Export to CSV
  const exportToCSV = () => {
    if (!filteredDetections.length) return;
    
    const headers = ['ID', 'Species', 'Count', 'Confidence', 'File', 'Frame', 'Description', 'Timestamp'];
    const rows = filteredDetections.map(d => [
      d.id,
      d.species,
      d.count?.toString() || '0',
      (d.confidence * 100).toFixed(1) + '%',
      d.source_file || '',
      d.frame_number?.toString() || '',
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
        headers: {
          'Accept': 'application/pdf',
        },
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to generate PDF');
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
      case 'csv':
        exportToCSV();
        break;
      case 'json':
        exportToJSON();
        break;
      case 'pdf':
        exportToPDF();
        break;
    }
  };
  
  // Handle detection click with gallery view
  const handleDetectionClick = (detection: Detection) => {
    if (viewMode === 'gallery') {
      setSelectedDetection(detection);
    } else {
      onDetectionClick?.(detection);
    }
  };
  
  const toggleSort = (field: SortBy) => {
    if (sortBy === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(field);
      setSortAsc(false);
    }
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
        <p className="text-red-200">{error}</p>
        <button
          onClick={loadResults}
          className="mt-4 px-4 py-2 bg-red-600/50 hover:bg-red-600 text-white rounded-lg"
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
          
          {/* Progress bar */}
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
      
      {/* Statistics Summary */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Total Detections</div>
            <div className="text-2xl font-bold text-white">{stats.totalDetections}</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Total Objects</div>
            <div className="text-2xl font-bold text-white">{stats.totalObjects}</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Unique Species</div>
            <div className="text-2xl font-bold text-white">{stats.uniqueSpeciesCount}</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-1">Avg Confidence</div>
            <div className={`text-2xl font-bold ${getConfidenceColor(stats.avgConfidence)}`}>
              {(stats.avgConfidence * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      )}
      
      {/* Top Species */}
      {stats?.topSpecies && stats.topSpecies.length > 0 && (
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">Top Detected Species</h4>
          <div className="flex flex-wrap gap-2">
            {stats.topSpecies.map(([species, count]) => (
              <button
                key={species}
                onClick={() => setFilterSpecies(filterSpecies === species ? '' : species)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  filterSpecies === species
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {species} <span className="ml-1 opacity-70">({count})</span>
              </button>
            ))}
          </div>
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
        </div>
        
        <div className="flex items-center gap-2">
          {/* Species Filter */}
          <select
            value={filterSpecies}
            onChange={(e) => setFilterSpecies(e.target.value)}
            className="bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-emerald-500 focus:outline-none text-sm"
          >
            <option value="">All Species</option>
            {uniqueSpecies.map(species => (
              <option key={species} value={species}>{species}</option>
            ))}
          </select>
          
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
            <button
              onClick={() => setViewMode('gallery')}
              className={`p-2 ${viewMode === 'gallery' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300'}`}
              title="Gallery View"
            >
              <ImageIcon size={18} />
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
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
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
                className="w-full px-4 py-2 text-left text-sm text-emerald-300 hover:bg-gray-700 flex items-center gap-2"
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
        {filterSpecies && <span className="ml-2 text-emerald-400">(filtered by: {filterSpecies})</span>}
      </div>
      
      {/* Gallery Modal */}
      {selectedDetection && viewMode === 'gallery' && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedDetection(null)}
        >
          <div 
            className="bg-gray-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">
                  {selectedDetection.species || 'Detection Details'}
                </h3>
                <button 
                  onClick={() => setSelectedDetection(null)}
                  className="text-gray-400 hover:text-white"
                >
                  <XIcon size={24} />
                </button>
              </div>
              
              {/* Image placeholder */}
              <div className="aspect-video bg-gray-800 rounded-xl mb-4 flex items-center justify-center">
                {selectedDetection.frame_number !== undefined ? (
                  <VideoIcon size={64} className="text-purple-400 opacity-50" />
                ) : (
                  <ImageIcon size={64} className="text-blue-400 opacity-50" />
                )}
              </div>
              
              {/* Details grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-gray-800 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">Confidence</div>
                  <div className={`text-lg font-bold ${getConfidenceColor(selectedDetection.confidence)}`}>
                    {(selectedDetection.confidence * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">Count</div>
                  <div className="text-lg font-bold text-white">{selectedDetection.count || 0}</div>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">File</div>
                  <div className="text-sm text-white truncate">{selectedDetection.source_file || '-'}</div>
                </div>
                {selectedDetection.frame_number !== undefined && (
                  <div className="bg-gray-800 rounded-lg p-3">
                    <div className="text-xs text-gray-400 mb-1">Frame</div>
                    <div className="text-lg font-bold text-purple-400">#{selectedDetection.frame_number}</div>
                  </div>
                )}
              </div>
              
              {/* Description */}
              {selectedDetection.scene_summary && (
                <div className="bg-gray-800 rounded-lg p-4 mb-4">
                  <h4 className="text-sm font-semibold text-gray-300 mb-2">Scene Summary</h4>
                  <p className="text-gray-200 text-sm">{selectedDetection.scene_summary}</p>
                </div>
              )}
              
              {selectedDetection.ecological_assessment && (
                <div className="bg-gray-800 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-300 mb-2">Ecological Assessment</h4>
                  <p className="text-gray-200 text-sm">{selectedDetection.ecological_assessment}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Results Grid */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDetections.map((detection) => (
            <div
              key={detection.id}
              onClick={() => handleDetectionClick(detection)}
              className="bg-gray-800/50 rounded-lg overflow-hidden hover:bg-gray-800 transition-colors cursor-pointer group"
            >
              {/* Thumbnail placeholder */}
              <div className="aspect-video bg-gray-700/50 flex items-center justify-center relative">
                {detection.frame_number !== undefined ? (
                  <VideoIcon size={32} className="text-purple-400 opacity-50" />
                ) : (
                  <ImageIcon size={32} className="text-blue-400 opacity-50" />
                )}
                {/* Confidence badge */}
                <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium text-white ${getConfidenceBgColor(detection.confidence)}`}>
                  {(detection.confidence * 100).toFixed(0)}%
                </div>
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <EyeIcon size={24} className="text-white" />
                </div>
              </div>
              
              <div className="p-3">
                <h4 className="font-semibold text-white truncate">
                  {detection.species || 'Unknown'}
                </h4>
                <p className="text-sm text-gray-400 truncate">
                  {detection.source_file || 'Unknown file'}
                  {detection.frame_number !== undefined && (
                    <span className="ml-1 text-purple-400">#{detection.frame_number}</span>
                  )}
                </p>
                {detection.count > 0 && (
                  <p className="text-xs text-emerald-400 mt-1">
                    Count: {detection.count}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'gallery' ? (
        /* Gallery View - Larger cards with more details */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDetections.map((detection) => (
            <div
              key={detection.id}
              onClick={() => handleDetectionClick(detection)}
              className="bg-gray-800/50 rounded-xl overflow-hidden hover:bg-gray-800 transition-all cursor-pointer group hover:scale-[1.02] hover:shadow-xl"
            >
              {/* Large thumbnail */}
              <div className="aspect-[4/3] bg-gray-700/50 flex items-center justify-center relative overflow-hidden">
                {detection.frame_number !== undefined ? (
                  <VideoIcon size={48} className="text-purple-400 opacity-50" />
                ) : (
                  <ImageIcon size={48} className="text-blue-400 opacity-50" />
                )}
                {/* Confidence badge */}
                <div className={`absolute top-3 right-3 px-3 py-1.5 rounded-full text-sm font-semibold text-white shadow-lg ${getConfidenceBgColor(detection.confidence)}`}>
                  {(detection.confidence * 100).toFixed(0)}%
                </div>
                {/* Type badge */}
                {detection.frame_number !== undefined && (
                  <div className="absolute top-3 left-3 px-2 py-1 bg-purple-600 rounded-full text-xs text-white">
                    Frame #{detection.frame_number}
                  </div>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
                  <span className="text-white text-sm font-medium">Click to view details</span>
                </div>
              </div>
              
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-lg text-white">
                    {detection.species || 'Unknown'}
                  </h4>
                  {detection.count > 0 && (
                    <span className="px-2 py-1 bg-emerald-600/50 text-emerald-200 text-xs rounded-full">
                      Count: {detection.count}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-400 mb-3 truncate">
                  {detection.source_file || 'Unknown file'}
                </p>
                {detection.scene_summary && (
                  <p className="text-sm text-gray-300 line-clamp-2">
                    {detection.scene_summary}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="bg-gray-800/50 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  Species
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  File
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  Count
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  Confidence
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredDetections.map((detection) => (
                <tr
                  key={detection.id}
                  onClick={() => handleDetectionClick(detection)}
                  className="hover:bg-gray-700/50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {detection.frame_number !== undefined ? (
                        <VideoIcon size={16} className="text-purple-400" />
                      ) : (
                        <ImageIcon size={16} className="text-blue-400" />
                      )}
                      <span className="text-white font-medium">
                        {detection.species || 'Unknown'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-sm">
                    <span className="truncate max-w-[200px] inline-block">
                      {detection.source_file || '-'}
                    </span>
                    {detection.frame_number !== undefined && (
                      <span className="ml-1 text-purple-400">#{detection.frame_number}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-white">
                    {detection.count || 0}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-medium ${getConfidenceColor(detection.confidence)}`}>
                      {(detection.confidence * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400 text-sm">
                    {new Date(detection.timestamp).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default BatchResultsView;
