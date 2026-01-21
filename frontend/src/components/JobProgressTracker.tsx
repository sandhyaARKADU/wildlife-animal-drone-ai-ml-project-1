/**
 * Job Progress Tracker Component
 * Real-time progress tracking with polling for batch jobs
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import batchService from '../services/batchService';
import type { BatchJob, JobStatus } from '../services/batchService';
import {
  SpinnerIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  XCircleIcon,
  ClockIcon,
  ImageIcon,
  VideoIcon,
  TargetIcon,
  FileTextIcon,
  PauseIcon,
} from './icons/Icons';

interface JobProgressTrackerProps {
  jobId: string;
  onComplete?: (job: BatchJob) => void;
  onError?: (error: string) => void;
  pollInterval?: number;
  showDetails?: boolean;
}

const JobProgressTracker: React.FC<JobProgressTrackerProps> = ({
  jobId,
  onComplete,
  onError,
  pollInterval = 2000,
  showDetails = true,
}) => {
  const [job, setJob] = useState<BatchJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const pollCleanupRef = useRef<(() => void) | null>(null);
  
  // Start polling on mount
  useEffect(() => {
    setLoading(true);
    setError(null);
    
    const cleanup = batchService.pollJobStatus(
      jobId,
      (status) => {
        setJob(status);
        setLoading(false);
      },
      (status) => {
        setJob(status);
        onComplete?.(status);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
        onError?.(err.message);
      },
      pollInterval
    );
    
    pollCleanupRef.current = cleanup;
    
    return () => {
      cleanup();
    };
  }, [jobId, pollInterval, onComplete, onError]);
  
  const handleCancel = async () => {
    if (!job || cancelling) return;
    
    setCancelling(true);
    try {
      await batchService.cancelJob(jobId);
      // Polling will pick up the cancelled status
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCancelling(false);
    }
  };
  
  const getStatusIcon = (status: JobStatus) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon size={24} className="text-emerald-400" />;
      case 'processing':
      case 'queued':
        return <SpinnerIcon size={24} className="text-blue-400" />;
      case 'pending':
        return <ClockIcon size={24} className="text-yellow-400" />;
      case 'failed':
        return <AlertCircleIcon size={24} className="text-red-400" />;
      case 'cancelled':
        return <XCircleIcon size={24} className="text-gray-400" />;
      default:
        return <ClockIcon size={24} className="text-gray-400" />;
    }
  };
  
  const getStatusText = (status: JobStatus): string => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'processing':
        return 'Processing...';
      case 'queued':
        return 'Queued';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  };
  
  const getProgressBarColor = (status: JobStatus): string => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500';
      case 'processing':
      case 'queued':
        return 'bg-blue-500';
      case 'failed':
        return 'bg-red-500';
      case 'cancelled':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };
  
  const isActive = job?.status === 'processing' || job?.status === 'queued' || job?.status === 'pending';
  
  if (loading && !job) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-6">
        <div className="flex items-center justify-center gap-3">
          <SpinnerIcon size={24} className="text-blue-400" />
          <span className="text-gray-300">Loading job status...</span>
        </div>
      </div>
    );
  }
  
  if (error && !job) {
    return (
      <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-6">
        <div className="flex items-center gap-3">
          <AlertCircleIcon size={24} className="text-red-400" />
          <span className="text-red-200">{error}</span>
        </div>
      </div>
    );
  }
  
  if (!job) return null;
  
  return (
    <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {getStatusIcon(job.status)}
          <div>
            <h3 className="text-lg font-semibold text-white">
              {getStatusText(job.status)}
            </h3>
            <p className="text-sm text-gray-400">Job ID: {job.job_id.slice(0, 8)}...</p>
          </div>
        </div>
        
        {isActive && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="px-4 py-2 bg-red-600/50 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            {cancelling ? (
              <SpinnerIcon size={16} />
            ) : (
              <PauseIcon size={16} />
            )}
            Cancel
          </button>
        )}
      </div>
      
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">
            {job.current_file ? `Processing: ${job.current_file}` : 'Progress'}
          </span>
          <span className="text-white font-medium">
            {Math.round(job.progress_percent)}%
          </span>
        </div>
        
        <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(job.status)}`}
            style={{ width: `${job.progress_percent}%` }}
          />
        </div>
      </div>
      
      {/* Stats Grid */}
      {showDetails && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          {/* Files */}
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <FileTextIcon size={16} className="text-gray-400" />
              <span className="text-xs text-gray-400">Files</span>
            </div>
            <p className="text-lg font-semibold text-white">
              {job.processed_files} / {job.total_files}
            </p>
            {job.failed_files > 0 && (
              <p className="text-xs text-red-400">{job.failed_files} failed</p>
            )}
          </div>
          
          {/* Images */}
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <ImageIcon size={16} className="text-blue-400" />
              <span className="text-xs text-gray-400">Images</span>
            </div>
            <p className="text-lg font-semibold text-white">{job.image_count}</p>
          </div>
          
          {/* Videos */}
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <VideoIcon size={16} className="text-purple-400" />
              <span className="text-xs text-gray-400">Videos</span>
            </div>
            <p className="text-lg font-semibold text-white">{job.video_count}</p>
            {job.video_count > 0 && (
              <p className="text-xs text-gray-400">
                {job.video_frames_processed} / {job.video_frames_total} frames
              </p>
            )}
          </div>
          
          {/* Detections */}
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <TargetIcon size={16} className="text-emerald-400" />
              <span className="text-xs text-gray-400">Detections</span>
            </div>
            <p className="text-lg font-semibold text-white">{job.detection_count}</p>
          </div>
        </div>
      )}
      
      {/* Time Info */}
      <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-700">
        <div className="flex items-center gap-2 text-gray-400">
          <ClockIcon size={16} />
          {job.started_at ? (
            <span>Started: {new Date(job.started_at).toLocaleTimeString()}</span>
          ) : (
            <span>Not started</span>
          )}
        </div>
        
        {job.duration_seconds !== null && (
          <span className="text-gray-400">
            Duration: {batchService.formatDuration(job.duration_seconds)}
          </span>
        )}
      </div>
      
      {/* Errors */}
      {job.errors && job.errors.length > 0 && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 mt-4">
          <h4 className="text-sm font-semibold text-red-400 mb-2">Errors</h4>
          <ul className="space-y-1">
            {job.errors.map((err, idx) => (
              <li key={idx} className="text-sm text-red-200">
                {err.error}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default JobProgressTracker;
