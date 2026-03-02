/**
 * Global app state (Zustand)
 * Use for UI state shared across routes or components that don't want prop drilling
 */
import { create } from 'zustand';

export type BulkUploadStep = 'configure' | 'processing' | 'results';

export interface JobSummary {
  totalFiles: number;
  processedFiles: number;
  failedFiles: number;
  detectionCount: number;
  successRate: number;
  avgConfidence: number;
  processingTimeSeconds: number | null;
  uniqueSpecies: number;
}

interface AppState {
  // Bulk upload flow
  activeJobId: string | null;
  completedJobId: string | null;
  bulkUploadError: string | null;
  bulkUploadStep: BulkUploadStep;
  failedFileIds: string[];
  jobSummary: JobSummary | null;

  setActiveJobId: (id: string | null) => void;
  setCompletedJobId: (id: string | null) => void;
  setBulkUploadError: (error: string | null) => void;
  setBulkUploadStep: (step: BulkUploadStep) => void;
  setFailedFileIds: (ids: string[]) => void;
  setJobSummary: (summary: JobSummary | null) => void;
  onJobSubmitted: (jobId: string) => void;
  onJobComplete: (jobId: string) => void;
  onBulkError: (error: string) => void;
  clearBulkState: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeJobId: null,
  completedJobId: null,
  bulkUploadError: null,
  bulkUploadStep: 'configure',
  failedFileIds: [],
  jobSummary: null,

  setActiveJobId: (id) => set({ activeJobId: id }),
  setCompletedJobId: (id) => set({ completedJobId: id }),
  setBulkUploadError: (error) => set({ bulkUploadError: error }),
  setBulkUploadStep: (step) => set({ bulkUploadStep: step }),
  setFailedFileIds: (ids) => set({ failedFileIds: ids }),
  setJobSummary: (summary) => set({ jobSummary: summary }),

  onJobSubmitted: (jobId) =>
    set({
      activeJobId: jobId,
      completedJobId: null,
      bulkUploadError: null,
      bulkUploadStep: 'processing',
      failedFileIds: [],
      jobSummary: null,
    }),

  onJobComplete: (jobId) =>
    set((s) => ({
      activeJobId: s.activeJobId === jobId ? null : s.activeJobId,
      completedJobId: jobId,
      bulkUploadStep: 'results',
    })),

  onBulkError: (error) => set({ bulkUploadError: error }),

  clearBulkState: () =>
    set({
      activeJobId: null,
      completedJobId: null,
      bulkUploadError: null,
      bulkUploadStep: 'configure',
      failedFileIds: [],
      jobSummary: null,
    }),
}));
