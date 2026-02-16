/**
 * Batch Processing Service - API client for bulk uploads and job management
 */
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ============================================================================
// Type Definitions
// ============================================================================

export type JobStatus = 'pending' | 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export type BatchJob = {
  job_id: string;
  status: JobStatus;
  progress_percent: number;
  current_file: string | null;
  total_files: number;
  processed_files: number;
  failed_files: number;
  image_count: number;
  video_count: number;
  video_frames_total: number;
  video_frames_processed: number;
  detection_count: number;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  errors: Array<{ error: string }>;
};

export type BatchJobSummary = {
  job_id: string;
  status: JobStatus;
  source_type: string;
  total_files: number;
  processed_files: number;
  failed_files: number;
  progress_percent: number;
  detection_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
};

export type Detection = {
  id: string;
  mission_id?: string;
  species: string;
  count: number;
  confidence: number;
  behavior?: string;
  description?: string;
  // Extended analysis fields
  scene_brief?: string;
  scene_classification?: string;
  scene_summary?: string;
  ecological_assessment?: string;
  primary_objects?: Record<string, unknown>;
  environment?: Record<string, unknown>;
  notable_features?: string[];
  high_confidence_counts?: Record<string, number>;
  objects_count?: number;
  detected_categories?: string[];
  // Generalized analysis fields
  scene_overview?: string;
  time_of_day?: string;
  lighting_conditions?: string;
  scene_explanation?: string;
  detected_objects?: Record<string, { count?: number; confidence?: number; types?: string[] }>;
  anomalies_detected?: Array<{ anomaly_type: string; severity: string; description: string; confidence: number }>;
  // Analysis metadata
  analysis_mode?: string;
  decision_method?: string;
  image_complexity?: number;
  batch_job_id?: string;
  // File context
  source_file?: string;
  frame_number?: number;
  thumbnail_path?: string;
  timestamp: string;
  created_at?: string;
};

export type JobResults = {
  job_id: string;
  status: string;
  total_files: number;
  processed_files: number;
  failed_files: number;
  image_count: number;
  video_count: number;
  detection_count: number;
  started_at: string | null;
  completed_at: string | null;
  detections?: Detection[];
};

export type JobFile = {
  id: string;
  filename: string;
  file_path: string;
  file_type: 'image' | 'video';
  file_size: number;
  status: string;
  progress_percent: number;
  detection_id: string | null;
  frame_count: number;
  frames_analyzed: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
};

export type UploadOptions = {
  missionId?: string;
  sensitivity?: 'low' | 'medium' | 'high';
  frameInterval?: number;
  maxFrames?: number;
};

export type S3ImportOptions = UploadOptions & {
  storageConfigId: string;
  paths: string[];
  recursive?: boolean;
  extensions?: string[];
  maxFiles?: number;
};

export type GoogleDriveImportOptions = UploadOptions & {
  storageConfigId: string;
  folderId: string;
  recursive?: boolean;
  extensions?: string[];
  maxFiles?: number;
};

// ============================================================================
// Service Functions
// ============================================================================

/**
 * Submit multiple files for async batch processing
 * Returns job_id immediately for progress tracking
 */
export async function submitBatchUpload(
  files: File[],
  options: UploadOptions = {}
): Promise<{ success: boolean; job_id: string; mission_id: string; total_files: number }> {
  const formData = new FormData();
  
  files.forEach((file) => {
    formData.append('files', file);
  });
  
  if (options.missionId) {
    formData.append('mission_id', options.missionId);
  }
  formData.append('sensitivity', options.sensitivity || 'medium');
  formData.append('frame_interval', (options.frameInterval || 1.0).toString());
  formData.append('max_frames', (options.maxFrames || 30).toString());
  
  const response = await api.post('/batch/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return response.data;
}

/**
 * Submit S3 import job for async processing
 */
export async function submitS3Import(
  options: S3ImportOptions
): Promise<{ success: boolean; job_id: string; mission_id: string }> {
  const formData = new FormData();
  
  formData.append('storage_config_id', options.storageConfigId);
  formData.append('paths', JSON.stringify(options.paths));
  
  if (options.missionId) {
    formData.append('mission_id', options.missionId);
  }
  formData.append('recursive', (options.recursive || false).toString());
  if (options.extensions && options.extensions.length > 0) {
    formData.append('extensions', options.extensions.join(','));
  }
  formData.append('max_files', (options.maxFiles || 100).toString());
  formData.append('sensitivity', options.sensitivity || 'medium');
  formData.append('frame_interval', (options.frameInterval || 1.0).toString());
  formData.append('max_frames', (options.maxFrames || 30).toString());
  
  const response = await api.post('/batch/s3-import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return response.data;
}

/**
 * Submit Google Drive import job for async processing
 */
export async function submitGoogleDriveImport(
  options: GoogleDriveImportOptions
): Promise<{ success: boolean; job_id: string; mission_id: string }> {
  const formData = new FormData();
  
  formData.append('storage_config_id', options.storageConfigId);
  formData.append('folder_id', options.folderId);
  
  if (options.missionId) {
    formData.append('mission_id', options.missionId);
  }
  formData.append('recursive', (options.recursive || false).toString());
  if (options.extensions && options.extensions.length > 0) {
    formData.append('extensions', options.extensions.join(','));
  }
  formData.append('max_files', (options.maxFiles || 100).toString());
  formData.append('sensitivity', options.sensitivity || 'medium');
  formData.append('frame_interval', (options.frameInterval || 1.0).toString());
  formData.append('max_frames', (options.maxFrames || 30).toString());
  
  const response = await api.post('/batch/gdrive-import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return response.data;
}

/**
 * Get current status and progress of a batch job
 * Use this for polling progress updates
 */
export async function getJobStatus(jobId: string): Promise<BatchJob> {
  const response = await api.get(`/batch/jobs/${jobId}`);
  return response.data;
}

/**
 * Get full results of a completed batch job
 */
export async function getJobResults(
  jobId: string,
  includeDetections: boolean = true
): Promise<JobResults> {
  const response = await api.get(`/batch/jobs/${jobId}/results`, {
    params: { include_detections: includeDetections },
  });
  return response.data;
}

/**
 * Get per-file status for a batch job
 */
export async function getJobFiles(
  jobId: string
): Promise<{ job_id: string; files: JobFile[] }> {
  const response = await api.get(`/batch/jobs/${jobId}/files`);
  return response.data;
}

/**
 * List all batch jobs with optional filtering
 */
export async function listJobs(params: {
  status?: JobStatus;
  limit?: number;
  offset?: number;
} = {}): Promise<{ jobs: BatchJobSummary[]; total: number }> {
  const response = await api.get('/batch/jobs', { params });
  return response.data;
}

/**
 * Cancel a running or queued batch job
 */
export async function cancelJob(
  jobId: string
): Promise<{ success: boolean; message: string }> {
  const response = await api.delete(`/batch/jobs/${jobId}`);
  return response.data;
}

/**
 * Poll job status at regular intervals
 * Returns a cleanup function to stop polling
 */
export function pollJobStatus(
  jobId: string,
  onUpdate: (status: BatchJob) => void,
  onComplete: (status: BatchJob) => void,
  onError: (error: Error) => void,
  intervalMs: number = 2000
): () => void {
  let isActive = true;
  
  const poll = async () => {
    if (!isActive) return;
    
    try {
      const status = await getJobStatus(jobId);
      onUpdate(status);
      
      if (['completed', 'failed', 'cancelled'].includes(status.status)) {
        onComplete(status);
        isActive = false;
        return;
      }
      
      // Continue polling
      setTimeout(poll, intervalMs);
    } catch (error) {
      if (isActive) {
        onError(error as Error);
      }
    }
  };
  
  // Start polling
  poll();
  
  // Return cleanup function
  return () => {
    isActive = false;
  };
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Format duration for display
 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return '-';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${minutes}m ${secs}s`;
}

/**
 * Get status color for UI
 */
export function getStatusColor(status: JobStatus): string {
  switch (status) {
    case 'completed':
      return 'text-emerald-400';
    case 'processing':
    case 'queued':
      return 'text-blue-400';
    case 'pending':
      return 'text-yellow-400';
    case 'failed':
      return 'text-red-400';
    case 'cancelled':
      return 'text-gray-400';
    default:
      return 'text-gray-400';
  }
}

/**
 * Get status background color for UI
 */
export function getStatusBgColor(status: JobStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500/20';
    case 'processing':
    case 'queued':
      return 'bg-blue-500/20';
    case 'pending':
      return 'bg-yellow-500/20';
    case 'failed':
      return 'bg-red-500/20';
    case 'cancelled':
      return 'bg-gray-500/20';
    default:
      return 'bg-gray-500/20';
  }
}

// Default export with all functions
const batchService = {
  submitBatchUpload,
  submitS3Import,
  submitGoogleDriveImport,
  getJobStatus,
  getJobResults,
  getJobFiles,
  listJobs,
  cancelJob,
  pollJobStatus,
  formatFileSize,
  formatDuration,
  getStatusColor,
  getStatusBgColor,
};

export default batchService;
