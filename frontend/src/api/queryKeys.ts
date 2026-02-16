/**
 * Centralized query keys for React Query
 * Keeps cache keys consistent and easy to invalidate
 */
export const queryKeys = {
  // Batch jobs
  batchJobs: ['batch', 'jobs'] as const,
  batchJob: (jobId: string) => ['batch', 'jobs', jobId] as const,
  batchJobResults: (jobId: string) => ['batch', 'jobs', jobId, 'results'] as const,
  batchJobFiles: (jobId: string) => ['batch', 'jobs', jobId, 'files'] as const,

  // Storage
  storageConfigs: ['storage', 'configs'] as const,
  storageConfig: (configId: string) => ['storage', 'configs', configId] as const,
  storageFiles: (configId: string, path: string) =>
    ['storage', 'configs', configId, 'files', path] as const,

  // Missions & detections (apiService)
  missions: ['missions'] as const,
  mission: (id: string) => ['missions', id] as const,
  detections: (params?: Record<string, unknown>) =>
    (params ? ['detections', params] : ['detections']) as const,

  // Reports (reportsService)
  reportDetections: (filters?: Record<string, unknown>) =>
    (filters ? ['reports', 'detections', filters] : ['reports', 'detections']) as const,
  reportMissions: (filters?: Record<string, unknown>) =>
    (filters ? ['reports', 'missions', filters] : ['reports', 'missions']) as const,
};
