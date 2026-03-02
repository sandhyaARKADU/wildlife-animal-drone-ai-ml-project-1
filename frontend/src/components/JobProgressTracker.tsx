import React, { useState, useEffect, useCallback, useRef } from 'react';
import batchService from '../services/batchService';
import type {
  BatchJob,
  JobStatus,
  SSEJobStatusEvent,
  SSEFileStartEvent,
  SSEFileCompleteEvent,
  SSEFileErrorEvent,
  SSEJobCompleteEvent,
  SSEJobErrorEvent,
} from '../services/batchService';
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
  ChevronDownIcon,
  ChevronUpIcon,
  RefreshIcon,
} from './icons/Icons';

interface FileProgressState {
  filename: string;
  fileType: 'image' | 'video';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  detectionPreview?: {
    species: string;
    confidence: number;
    thumbnailPath: string | null;
    detectionId: string;
  };
  error?: string;
  framesCurrent?: number;
  framesTotal?: number;
}

interface JobProgressTrackerProps {
  jobId: string;
  onComplete?: (job: BatchJob) => void;
  onError?: (error: string) => void;
  pollInterval?: number;
  showDetails?: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
const BACKEND_BASE = API_URL.replace(/\/api\/v1\/?$/, '');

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
  const [fileStates, setFileStates] = useState<Map<string, FileProgressState>>(new Map());
  const [showFileDetails, setShowFileDetails] = useState(true);
  const [useSSE, setUseSSE] = useState(true);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setFileStates(new Map());

    if (useSSE) {
      // Try SSE first
      const cleanup = batchService.streamJobProgress(jobId, {
        onJobStatus: (event: SSEJobStatusEvent) => {
          setLoading(false);
          setJob((prev) => ({
            ...(prev || createEmptyJob(jobId)),
            status: event.status as JobStatus,
            progress_percent: event.progress_percent ?? prev?.progress_percent ?? 0,
            total_files: event.total_files ?? prev?.total_files ?? 0,
            processed_files: event.processed_files ?? prev?.processed_files ?? 0,
            failed_files: event.failed_files ?? prev?.failed_files ?? 0,
            detection_count: event.detection_count ?? prev?.detection_count ?? 0,
            current_file: event.current_file ?? prev?.current_file ?? null,
          }));
        },
        onFileStart: (event: SSEFileStartEvent) => {
          setFileStates((prev) => {
            const next = new Map(prev);
            // Add pending entries for any files we haven't seen yet
            if (!next.has(event.filename)) {
              next.set(event.filename, {
                filename: event.filename,
                fileType: event.file_type,
                status: 'processing',
                progress: 0,
              });
            } else {
              const existing = next.get(event.filename)!;
              next.set(event.filename, { ...existing, status: 'processing', progress: 0 });
            }
            return next;
          });
          setJob((prev) => prev ? { ...prev, current_file: event.filename } : prev);
        },
        onFileComplete: (event: SSEFileCompleteEvent) => {
          setFileStates((prev) => {
            const next = new Map(prev);
            next.set(event.filename, {
              filename: event.filename,
              fileType: event.file_type,
              status: 'completed',
              progress: 100,
              detectionPreview: event.species ? {
                species: event.species,
                confidence: event.confidence ?? 0,
                thumbnailPath: event.thumbnail_path ?? null,
                detectionId: event.detection_id ?? '',
              } : undefined,
              framesTotal: event.frames_total,
              framesCurrent: event.frames_analyzed,
            });
            return next;
          });
          setJob((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              processed_files: (prev.processed_files || 0) + 1,
              detection_count: (prev.detection_count || 0) + (event.detection_count ?? 1),
              progress_percent: prev.total_files > 0
                ? (((prev.processed_files || 0) + 1 + (prev.failed_files || 0)) / prev.total_files) * 100
                : prev.progress_percent,
            };
          });
        },
        onFileError: (event: SSEFileErrorEvent) => {
          setFileStates((prev) => {
            const next = new Map(prev);
            next.set(event.filename, {
              filename: event.filename,
              fileType: event.file_type,
              status: 'failed',
              progress: 0,
              error: event.error,
            });
            return next;
          });
          setJob((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              failed_files: (prev.failed_files || 0) + 1,
              progress_percent: prev.total_files > 0
                ? (((prev.processed_files || 0) + (prev.failed_files || 0) + 1) / prev.total_files) * 100
                : prev.progress_percent,
            };
          });
        },
        onJobComplete: (event: SSEJobCompleteEvent) => {
          setJob((prev) => {
            const updated: BatchJob = {
              ...(prev || createEmptyJob(jobId)),
              status: 'completed' as JobStatus,
              progress_percent: 100,
              processed_files: event.processed_files,
              failed_files: event.failed_files,
              detection_count: event.detection_count,
              duration_seconds: event.duration_seconds ?? null,
            };
            onComplete?.(updated);
            return updated;
          });
        },
        onJobError: (event: SSEJobErrorEvent) => {
          setJob((prev) => {
            const updated: BatchJob = {
              ...(prev || createEmptyJob(jobId)),
              status: 'failed' as JobStatus,
              errors: [{ error: event.error }],
            };
            onComplete?.(updated);
            return updated;
          });
          setError(event.error);
          onError?.(event.error);
        },
        onConnectionError: () => {
          // Fallback to polling if SSE fails
          setUseSSE(false);
        },
      });

      cleanupRef.current = cleanup;
      return () => cleanup();
    }

    // Fallback: polling mode
    const cleanup = batchService.pollJobStatus(
      jobId,
      (status) => { setJob(status); setLoading(false); },
      (status) => { setJob(status); onComplete?.(status); },
      (err) => { setError(err.message); setLoading(false); onError?.(err.message); },
      pollInterval,
    );

    cleanupRef.current = cleanup;
    return () => cleanup();
  }, [jobId, pollInterval, onComplete, onError, useSSE]);

  const handleCancel = async () => {
    if (!job || cancelling) return;
    setCancelling(true);
    try {
      await batchService.cancelJob(jobId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const handleRetryFile = useCallback(async (filename: string) => {
    try {
      await batchService.retryFailedFiles(jobId, [filename]);
      setFileStates((prev) => {
        const next = new Map(prev);
        const file = next.get(filename);
        if (file) {
          next.set(filename, { ...file, status: 'pending', error: undefined, progress: 0 });
        }
        return next;
      });
    } catch {
      // Retry API not yet available; swallow silently
    }
  }, [jobId]);

  const getStatusIcon = (status: JobStatus) => {
    switch (status) {
      case 'completed': return <CheckCircleIcon size={24} className="text-emerald-400" />;
      case 'processing':
      case 'queued': return <SpinnerIcon size={24} className="text-blue-400" />;
      case 'pending': return <ClockIcon size={24} className="text-yellow-400" />;
      case 'failed': return <AlertCircleIcon size={24} className="text-red-400" />;
      case 'cancelled': return <XCircleIcon size={24} className="text-gray-400" />;
      default: return <ClockIcon size={24} className="text-gray-400" />;
    }
  };

  const getStatusText = (status: JobStatus): string => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'processing': return 'Processing...';
      case 'queued': return 'Queued';
      case 'pending': return 'Pending';
      case 'failed': return 'Failed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const getProgressBarColor = (status: JobStatus): string => {
    switch (status) {
      case 'completed': return 'bg-emerald-500';
      case 'processing':
      case 'queued': return 'bg-blue-500';
      case 'failed': return 'bg-red-500';
      case 'cancelled': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const isActive = job?.status === 'processing' || job?.status === 'queued' || job?.status === 'pending';

  // Sort files: processing first, then pending, completed, failed
  const sortedFiles = Array.from(fileStates.values()).sort((a, b) => {
    const order = { processing: 0, pending: 1, completed: 2, failed: 3 };
    return (order[a.status] ?? 4) - (order[b.status] ?? 4);
  });

  const failedFiles = sortedFiles.filter((f) => f.status === 'failed');

  if (loading && !job) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-6">
        <div className="flex items-center justify-center gap-3">
          <SpinnerIcon size={24} className="text-blue-400" />
          <span className="text-gray-300">Connecting to job stream...</span>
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
            <h3 className="text-lg font-semibold text-white">{getStatusText(job.status)}</h3>
            <p className="text-sm text-gray-400">Job ID: {job.job_id.slice(0, 8)}...</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isActive && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="px-4 py-2 bg-red-600/50 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              {cancelling ? <SpinnerIcon size={16} /> : <PauseIcon size={16} />}
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">
            {job.current_file ? `Processing: ${job.current_file}` : 'Progress'}
          </span>
          <span className="text-white font-medium">{Math.round(job.progress_percent)}%</span>
        </div>
        <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(job.status)}`}
            style={{ width: `${Math.min(job.progress_percent, 100)}%` }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      {showDetails && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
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
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <ImageIcon size={16} className="text-blue-400" />
              <span className="text-xs text-gray-400">Images</span>
            </div>
            <p className="text-lg font-semibold text-white">{job.image_count}</p>
          </div>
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
          <div className="bg-gray-700/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <TargetIcon size={16} className="text-emerald-400" />
              <span className="text-xs text-gray-400">Detections</span>
            </div>
            <p className="text-lg font-semibold text-white">{job.detection_count}</p>
          </div>
        </div>
      )}

      {/* Per-File Progress */}
      {sortedFiles.length > 0 && (
        <div className="border-t border-gray-700 pt-4">
          <button
            type="button"
            onClick={() => setShowFileDetails(!showFileDetails)}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-3"
          >
            {showFileDetails ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
            File Details ({sortedFiles.length})
            {failedFiles.length > 0 && (
              <span className="text-xs text-red-400 ml-1">({failedFiles.length} failed)</span>
            )}
          </button>

          {showFileDetails && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {sortedFiles.map((file) => (
                <div
                  key={file.filename}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                    file.status === 'processing'
                      ? 'bg-blue-900/20 border border-blue-500/20'
                      : file.status === 'failed'
                        ? 'bg-red-900/15 border border-red-500/20'
                        : file.status === 'completed'
                          ? 'bg-gray-700/15 border border-gray-600/20'
                          : 'bg-gray-800/30 border border-gray-700/20'
                  }`}
                >
                  {/* File type icon */}
                  <div className="flex-shrink-0">
                    {file.fileType === 'video' ? (
                      <VideoIcon size={18} className="text-purple-400" />
                    ) : (
                      <ImageIcon size={18} className="text-blue-400" />
                    )}
                  </div>

                  {/* Filename and status */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{file.filename}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {file.status === 'processing' && (
                        <span className="flex items-center gap-1 text-xs text-blue-400">
                          <SpinnerIcon size={12} className="text-blue-400" />
                          Processing
                          {file.framesTotal ? ` (${file.framesCurrent || 0}/${file.framesTotal} frames)` : ''}
                        </span>
                      )}
                      {file.status === 'completed' && file.detectionPreview && (
                        <span className="text-xs text-emerald-400">
                          {file.detectionPreview.species}
                          {' '}
                          <span className="text-gray-400">
                            ({(file.detectionPreview.confidence * 100).toFixed(0)}%)
                          </span>
                        </span>
                      )}
                      {file.status === 'completed' && !file.detectionPreview && (
                        <span className="text-xs text-emerald-400">Analyzed</span>
                      )}
                      {file.status === 'failed' && (
                        <span className="text-xs text-red-400 truncate">{file.error || 'Failed'}</span>
                      )}
                      {file.status === 'pending' && (
                        <span className="text-xs text-gray-500">Pending</span>
                      )}
                    </div>
                  </div>

                  {/* Thumbnail preview */}
                  {file.status === 'completed' && file.detectionPreview?.thumbnailPath && (
                    <img
                      src={`${BACKEND_BASE}/thumbnails/${file.detectionPreview.thumbnailPath}`}
                      alt={file.filename}
                      className="w-10 h-8 rounded object-cover flex-shrink-0"
                      loading="lazy"
                    />
                  )}

                  {/* Status icon / retry */}
                  <div className="flex-shrink-0">
                    {file.status === 'completed' && (
                      <CheckCircleIcon size={18} className="text-emerald-400" />
                    )}
                    {file.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => handleRetryFile(file.filename)}
                        className="p-1 rounded hover:bg-red-800/40 transition-colors"
                        title="Retry this file"
                      >
                        <RefreshIcon size={16} className="text-red-400" />
                      </button>
                    )}
                    {file.status === 'processing' && (
                      <SpinnerIcon size={18} className="text-blue-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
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
              <li key={idx} className="text-sm text-red-200">{err.error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Retry All Failed */}
      {failedFiles.length > 0 && !isActive && (
        <div className="flex items-center justify-between bg-red-900/15 border border-red-500/30 rounded-lg p-4">
          <div>
            <p className="text-sm font-medium text-red-300">
              {failedFiles.length} file{failedFiles.length !== 1 ? 's' : ''} failed
            </p>
            <p className="text-xs text-red-400/70 mt-0.5">You can retry the failed files</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const names = failedFiles.map((f) => f.filename);
              batchService.retryFailedFiles(jobId, names).catch(() => {});
            }}
            className="px-4 py-2 bg-red-600/40 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            <RefreshIcon size={16} />
            Retry All Failed
          </button>
        </div>
      )}
    </div>
  );
};

function createEmptyJob(jobId: string): BatchJob {
  return {
    job_id: jobId,
    status: 'pending',
    progress_percent: 0,
    current_file: null,
    total_files: 0,
    processed_files: 0,
    failed_files: 0,
    image_count: 0,
    video_count: 0,
    video_frames_total: 0,
    video_frames_processed: 0,
    detection_count: 0,
    started_at: null,
    completed_at: null,
    duration_seconds: null,
    errors: [],
  };
}

export default JobProgressTracker;
