/**
 * React Query hooks for API data fetching
 * Use these for cached, refetchable server state
 */
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query';
import batchService from '../services/batchService';
import storageService from '../services/storageService';
import apiService from '../services/apiService';
import { queryKeys } from './queryKeys';

// ---------------------------------------------------------------------------
// Batch jobs
// ---------------------------------------------------------------------------

export function useBatchJobsList(params: { status?: string; limit?: number; offset?: number } = {}) {
  return useQuery({
    queryKey: [...queryKeys.batchJobs, params],
    queryFn: () => batchService.listJobs(params),
  });
}

export function useBatchJobStatus(jobId: string | null, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.batchJob(jobId ?? ''),
    queryFn: () => batchService.getJobStatus(jobId!),
    enabled: Boolean(jobId) && (options?.enabled !== false),
  });
}

export function useBatchJobResults(
  jobId: string | null,
  includeDetections = true,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: [...queryKeys.batchJobResults(jobId ?? ''), includeDetections],
    queryFn: () => batchService.getJobResults(jobId!, includeDetections),
    enabled: Boolean(jobId) && (options?.enabled !== false),
  });
}

export function useBatchJobFiles(jobId: string | null, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.batchJobFiles(jobId ?? ''),
    queryFn: () => batchService.getJobFiles(jobId!),
    enabled: Boolean(jobId) && (options?.enabled !== false),
  });
}

export function useInvalidateBatchJobs() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.batchJobs });
}

// ---------------------------------------------------------------------------
// Storage configs
// ---------------------------------------------------------------------------

export function useStorageConfigs(
  options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof storageService.listConfigs>>>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.storageConfigs,
    queryFn: () => storageService.listConfigs(),
    ...options,
  });
}

export function useInvalidateStorageConfigs() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.storageConfigs });
}

// ---------------------------------------------------------------------------
// Missions (apiService)
// ---------------------------------------------------------------------------

export function useMissions(
  options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof apiService.getMissions>>>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.missions,
    queryFn: () => apiService.getMissions(),
    ...options,
  });
}

export function useInvalidateMissions() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.missions });
}
