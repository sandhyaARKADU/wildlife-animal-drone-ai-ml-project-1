/**
 * Shared types for bulk upload components
 */
export interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: 'image' | 'video';
  status: 'queued' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
}

export type BulkSourceType = 'local' | 's3' | 'gdrive';

export const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.mov', '.avi', '.webm', '.mkv'];

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
