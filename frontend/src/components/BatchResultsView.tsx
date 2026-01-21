/**
 * Batch Results View Component
 * Displays analysis results from completed batch jobs
 * Grid/list view with thumbnails, filtering, and export
 */
import React, { useState, useEffect, useMemo } from 'react';
import batchService from '../services/batchService';
import type { Detection, JobResults } from '../services/batchService';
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
} from './icons/Icons';

interface BatchResultsViewProps {
  jobId: string;
  onDetectionClick?: (detection: Detection) => void;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'confidence' | 'species' | 'timestamp' | 'filename';

const BatchResultsView: React.FC<BatchResultsViewProps> = ({
  jobId,
  onDetectionClick,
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
            >
              <GridIcon size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 ${viewMode === 'list' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300'}`}
            >
              <ListIcon size={18} />
            </button>
          </div>
          
          {/* Export */}
          <div className="relative group">
            <button className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2">
              <DownloadIcon size={18} />
              Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-gray-800 rounded-lg shadow-xl border border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={exportToCSV}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700"
              >
                Export as CSV
              </button>
              <button
                onClick={exportToJSON}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700"
              >
                Export as JSON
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
      
      {/* Results Grid */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDetections.map((detection) => (
            <div
              key={detection.id}
              onClick={() => onDetectionClick?.(detection)}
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
                  onClick={() => onDetectionClick?.(detection)}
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
