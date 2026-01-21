/**
 * Storage Service - API client for storage operations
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

export type StorageProvider = {
  id: string;
  name: string;
  description: string;
  requires_auth: boolean;
  config_fields: string[];
};

export type StorageConfig = {
  id: string;
  user_id: string;
  provider: string;
  name: string;
  is_active: boolean;
  last_synced?: string;
  created_at: string;
  updated_at: string;
  config?: Record<string, unknown>;
};

export type StorageFile = {
  name: string;
  path: string;
  size: number;
  mime_type?: string;
  modified_at?: string;
  metadata?: Record<string, unknown>;
};

export type StorageFileList = {
  files: StorageFile[];
  path: string;
  total: number;
};

// ============================================================================
// Service Functions
// ============================================================================

/**
 * Get list of supported storage providers
 */
export async function getProviders(): Promise<StorageProvider[]> {
  const response = await api.get('/storage/providers');
  return response.data.providers;
}

/**
 * List all storage configurations for current user
 */
export async function listConfigs(): Promise<StorageConfig[]> {
  const response = await api.get('/storage/configs');
  return response.data.configs || [];
}

/**
 * Get a specific storage configuration
 */
export async function getConfig(configId: string): Promise<StorageConfig> {
  const response = await api.get(`/storage/configs/${configId}`);
  return response.data.config;
}

/**
 * Create a new storage configuration
 */
export async function createConfig(
  provider: string,
  name: string,
  config: Record<string, unknown>
): Promise<StorageConfig> {
  const response = await api.post('/storage/configs', {
    provider,
    name,
    config,
  });
  return response.data.config;
}

/**
 * Delete a storage configuration
 */
export async function deleteConfig(configId: string): Promise<void> {
  await api.delete(`/storage/configs/${configId}`);
}

/**
 * List files from a storage configuration
 */
export async function listFiles(
  configId: string,
  path: string = '',
  extensions?: string[]
): Promise<StorageFileList> {
  const params: Record<string, string> = { path };
  if (extensions && extensions.length > 0) {
    params.extensions = extensions.join(',');
  }
  const response = await api.get(`/storage/configs/${configId}/list`, { params });
  return response.data;
}

/**
 * Import files from storage
 */
export async function importFiles(
  configId: string,
  filePaths: string[],
  missionId: string
): Promise<{
  imported: Array<{ path: string; name: string; size: number; status: string }>;
  errors: Array<{ path: string; error: string }>;
  total_imported: number;
  total_errors: number;
}> {
  const formData = new FormData();
  filePaths.forEach((path) => formData.append('file_paths', path));
  formData.append('mission_id', missionId);

  const response = await api.post(`/storage/configs/${configId}/import`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

/**
 * Get file URL (signed/public URL)
 */
export async function getFileUrl(
  configId: string,
  filePath: string,
  expiresIn: number = 3600
): Promise<string> {
  const response = await api.get(`/storage/configs/${configId}/files/${encodeURIComponent(filePath)}/url`, {
    params: { expires_in: expiresIn },
  });
  return response.data.url;
}

/**
 * Get file metadata
 */
export async function getFileMetadata(
  configId: string,
  filePath: string
): Promise<StorageFile> {
  const response = await api.get(`/storage/configs/${configId}/files/${encodeURIComponent(filePath)}`);
  return response.data.file;
}

// Default export with all functions
const storageService = {
  getProviders,
  listConfigs,
  getConfig,
  createConfig,
  deleteConfig,
  listFiles,
  importFiles,
  getFileUrl,
  getFileMetadata,
};

export default storageService;
