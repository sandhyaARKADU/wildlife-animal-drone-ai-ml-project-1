/**
 * Batch Upload Page
 * Main page for bulk file uploads, job tracking, and viewing results
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BulkUploadComponent from '../components/BulkUploadComponent';
import JobProgressTracker from '../components/JobProgressTracker';
import BatchResultsView from '../components/BatchResultsView';
import batchService from '../services/batchService';
import type { BatchJob, BatchJobSummary, Detection } from '../services/batchService';
import {
  UploadIcon,
  LayersIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SpinnerIcon,
  LeafIcon,
  ArrowLeftIcon,
  RefreshIcon,
  TrashIcon,
  EyeIcon,
} from '../components/icons/Icons';

type TabType = 'upload' | 'active' | 'history' | 'results';

const BatchUploadPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('upload');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [completedJobId, setCompletedJobId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<BatchJobSummary[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  
  // Load job history
  useEffect(() => {
    if (activeTab === 'history' || activeTab === 'active') {
      loadJobs();
    }
  }, [activeTab]);
  
  const loadJobs = async () => {
    setLoadingJobs(true);
    try {
      const result = await batchService.listJobs({ limit: 50 });
      setJobs(result.jobs);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingJobs(false);
    }
  };
  
  const handleJobSubmitted = (jobId: string) => {
    setActiveJobId(jobId);
    setActiveTab('active');
    setError(null);
  };
  
  const handleJobComplete = (job: BatchJob) => {
    if (job.status === 'completed') {
      setCompletedJobId(job.job_id);
      // Auto-switch to results tab
      setTimeout(() => {
        setActiveTab('results');
        setActiveJobId(null);
      }, 1500);
    }
  };
  
  const handleViewResults = (jobId: string) => {
    setCompletedJobId(jobId);
    setActiveTab('results');
  };
  
  const handleError = (errorMsg: string) => {
    setError(errorMsg);
  };
  
  const handleDetectionClick = (detection: Detection) => {
    setSelectedDetection(detection);
    // Could open a modal or side panel with detection details
  };
  
  const activeJobs = jobs.filter(j => ['pending', 'queued', 'processing'].includes(j.status));
  const completedJobs = jobs.filter(j => ['completed', 'failed', 'cancelled'].includes(j.status));
  
  const tabs: { id: TabType; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'upload', label: 'Upload', icon: <UploadIcon size={18} /> },
    { id: 'active', label: 'Active Jobs', icon: <SpinnerIcon size={18} />, badge: activeJobs.length },
    { id: 'history', label: 'History', icon: <ClockIcon size={18} /> },
    { id: 'results', label: 'Results', icon: <LayersIcon size={18} />, badge: completedJobId ? 1 : 0 },
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.1) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)`
        }}></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link 
                  to="/"
                  className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeftIcon size={20} />
                  <span className="hidden sm:inline">Back</span>
                </Link>
                
                <div className="h-6 w-px bg-gray-700"></div>
                
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                    <LeafIcon size={22} />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-white">Batch Upload</h1>
                    <p className="text-xs text-gray-400">Bulk file processing with progress tracking</p>
                  </div>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700/50">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs text-emerald-400 font-semibold tracking-wide">READY</span>
              </div>
            </div>
          </div>
        </header>

        {/* Tabs */}
        <div className="sticky top-[73px] z-40 backdrop-blur-xl bg-slate-900/60 border-b border-slate-800/50">
          <div className="max-w-7xl mx-auto px-6">
            <nav className="flex gap-1 -mb-px">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-emerald-500 text-emerald-400'
                      : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className={`px-2 py-0.5 text-xs rounded-full ${
                      activeTab === tab.id ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-700 text-gray-300'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 py-6">
          <div className="max-w-7xl mx-auto px-6">
            {/* Error Banner */}
            {error && (
              <div className="mb-6 flex items-center gap-3 bg-red-900/30 border border-red-500/50 rounded-lg p-4 text-red-200">
                <AlertCircleIcon size={20} className="flex-shrink-0" />
                <span className="flex-1">{error}</span>
                <button 
                  onClick={() => setError(null)}
                  className="text-red-400 hover:text-red-300"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Upload Tab */}
            {activeTab === 'upload' && (
              <div className="space-y-6">
                <div className="glass-panel rounded-xl p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-white">
                      <UploadIcon size={26} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">Upload Files</h2>
                      <p className="text-gray-400">Upload images and videos for batch analysis</p>
                    </div>
                  </div>
                  
                  <BulkUploadComponent
                    onJobSubmitted={handleJobSubmitted}
                    onError={handleError}
                  />
                </div>
              </div>
            )}

            {/* Active Jobs Tab */}
            {activeTab === 'active' && (
              <div className="space-y-6">
                {activeJobId ? (
                  <JobProgressTracker
                    jobId={activeJobId}
                    onComplete={handleJobComplete}
                    onError={handleError}
                  />
                ) : activeJobs.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white">Active Jobs</h2>
                      <button
                        onClick={loadJobs}
                        className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                      >
                        <RefreshIcon size={16} />
                        Refresh
                      </button>
                    </div>
                    
                    {activeJobs.map((job) => (
                      <div
                        key={job.job_id}
                        onClick={() => setActiveJobId(job.job_id)}
                        className="bg-gray-800/50 rounded-lg p-4 cursor-pointer hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <SpinnerIcon size={20} className="text-blue-400" />
                            <div>
                              <p className="text-white font-medium">Job {job.job_id.slice(0, 8)}...</p>
                              <p className="text-sm text-gray-400">
                                {job.processed_files} / {job.total_files} files
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-semibold text-blue-400">
                              {Math.round(job.progress_percent)}%
                            </p>
                            <p className="text-xs text-gray-500">{job.status}</p>
                          </div>
                        </div>
                        
                        <div className="mt-3 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${job.progress_percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <ClockIcon size={48} className="mx-auto mb-4 text-gray-600" />
                    <p className="text-gray-400">No active jobs</p>
                    <button
                      onClick={() => setActiveTab('upload')}
                      className="mt-4 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
                    >
                      Start New Upload
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Job History</h2>
                  <button
                    onClick={loadJobs}
                    disabled={loadingJobs}
                    className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {loadingJobs ? <SpinnerIcon size={16} /> : <RefreshIcon size={16} />}
                    Refresh
                  </button>
                </div>
                
                {loadingJobs ? (
                  <div className="text-center py-12">
                    <SpinnerIcon size={32} className="mx-auto text-blue-400" />
                    <p className="mt-4 text-gray-400">Loading jobs...</p>
                  </div>
                ) : completedJobs.length > 0 ? (
                  <div className="bg-gray-800/50 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-700/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Job ID
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Source
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Files
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Detections
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {completedJobs.map((job) => (
                          <tr key={job.job_id} className="hover:bg-gray-700/50">
                            <td className="px-4 py-3">
                              <span className="text-white font-mono text-sm">
                                {job.job_id.slice(0, 8)}...
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-400 text-sm">
                              {job.source_type === 's3_import' ? 'AWS S3' : 'Local Upload'}
                            </td>
                            <td className="px-4 py-3 text-center text-white">
                              {job.processed_files} / {job.total_files}
                            </td>
                            <td className="px-4 py-3 text-center text-emerald-400">
                              {job.detection_count}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                job.status === 'completed'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : job.status === 'failed'
                                  ? 'bg-red-500/20 text-red-400'
                                  : 'bg-gray-500/20 text-gray-400'
                              }`}>
                                {job.status === 'completed' && <CheckCircleIcon size={12} />}
                                {job.status === 'failed' && <AlertCircleIcon size={12} />}
                                {job.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {job.status === 'completed' && (
                                <button
                                  onClick={() => handleViewResults(job.job_id)}
                                  className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600/50 hover:bg-emerald-600 text-white text-sm rounded transition-colors"
                                >
                                  <EyeIcon size={14} />
                                  View
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <ClockIcon size={48} className="mx-auto mb-4 text-gray-600" />
                    <p className="text-gray-400">No completed jobs yet</p>
                  </div>
                )}
              </div>
            )}

            {/* Results Tab */}
            {activeTab === 'results' && (
              <div className="space-y-6">
                {completedJobId ? (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white">
                        Results for Job {completedJobId.slice(0, 8)}...
                      </h2>
                      <button
                        onClick={() => {
                          setCompletedJobId(null);
                          setActiveTab('history');
                        }}
                        className="text-sm text-gray-400 hover:text-white transition-colors"
                      >
                        &larr; Back to History
                      </button>
                    </div>
                    
                    <BatchResultsView
                      jobId={completedJobId}
                      onDetectionClick={handleDetectionClick}
                    />
                  </>
                ) : (
                  <div className="text-center py-12">
                    <LayersIcon size={48} className="mx-auto mb-4 text-gray-600" />
                    <p className="text-gray-400">Select a completed job to view results</p>
                    <button
                      onClick={() => setActiveTab('history')}
                      className="mt-4 px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                    >
                      View Job History
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <p className="text-slate-500 text-sm">
                Image/Video Analysis AI - Batch Processing Module
              </p>
              <div className="flex items-center gap-6">
                <Link to="/" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">
                  Home
                </Link>
                <Link to="/docs" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">
                  Documentation
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Detection Detail Modal (optional) */}
      {selectedDetection && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedDetection(null)}
        >
          <div 
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Detection Details</h3>
              <button
                onClick={() => setSelectedDetection(null)}
                className="text-gray-400 hover:text-white"
              >
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-400">Species</label>
                  <p className="text-white font-medium">{selectedDetection.species || 'Unknown'}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-400">Count</label>
                  <p className="text-white font-medium">{selectedDetection.count}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-400">Confidence</label>
                  <p className="text-emerald-400 font-medium">
                    {(selectedDetection.confidence * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <label className="text-xs text-gray-400">Source File</label>
                  <p className="text-white font-medium truncate">{selectedDetection.source_file || '-'}</p>
                </div>
              </div>
              
              {selectedDetection.description && (
                <div>
                  <label className="text-xs text-gray-400">Description</label>
                  <p className="text-gray-300 mt-1">{selectedDetection.description}</p>
                </div>
              )}
              
              {selectedDetection.scene_summary && (
                <div>
                  <label className="text-xs text-gray-400">Scene Summary</label>
                  <p className="text-gray-300 mt-1">{selectedDetection.scene_summary}</p>
                </div>
              )}
              
              {selectedDetection.ecological_assessment && (
                <div>
                  <label className="text-xs text-gray-400">Ecological Assessment</label>
                  <p className="text-gray-300 mt-1">{selectedDetection.ecological_assessment}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchUploadPage;
