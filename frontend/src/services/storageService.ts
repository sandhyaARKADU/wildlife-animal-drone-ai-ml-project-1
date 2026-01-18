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

// Type definitions
export interface StorageProvider {
  id: string;
  name: string;
  description: string;
  requires_auth: boolean;
  config_fields: string[];
}

export interface StorageConfig {
  id: string;
  user_id: string;
  provider: string;
  name: string;
  is_active: boolean;
  last_synced?: string;
  created_at: string;
  updated_at: string;
  config?: Record<string, any>;
}

export interface StorageFile {
  name: string;
  path: string;
  size: number;
  mime_type?: string;
  modified_at?: string;
  metadata?: Record<string, any>;
}

export interface StorageFileList {
  files: StorageFile[];
  path: string;
  total: number;
}

// Service implementation
const storageService = {
  /**
   * Get list of supported storage providers
   */
  async getProviders(): Promise<StorageProvider[]> {
    const response = await api.get('/storage/providers');
    return response.data.providers;
  },

  /**
   * List all storage configurations for current user
   */
  async listConfigs(): Promise<StorageConfig[]> {
    const response = await api.get('/storage/configs');
    return response.data.configs || [];
  },

  /**
   * Get a specific storage configuration
   */
  async getConfig(configId: string): Promise<StorageConfig> {
    const response = await api.get(`/storage/configs/${configId}`);
    return response.data.config;
  },

  /**
   * Create a new storage configuration
   */
  async createConfig(
    provider: string,
    name: string,
    config: Record<string, any>
  ): Promise<StorageConfig> {
    const response = await api.post('/storage/configs', {
      provider,
      name,
      config,
    });
    return response.data.config;
  },

  /**
   * Delete a storage configuration
   */
  async deleteConfig(configId: string): Promise<void> {
    await api.delete(`/storage/configs/${configId}`);
  },

  /**
   * List files from a storage configuration
   */
  async listFiles(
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
  },

  /**
   * Import files from storage
   */
  async importFiles(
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
  },

  /**
   * Get file URL (signed/public URL)
   */
  async getFileUrl(
    configId: string,
    filePath: string,
    expiresIn: number = 3600
  ): Promise<string> {
    const response = await api.get(`/storage/configs/${configId}/files/${encodeURIComponent(filePath)}/url`, {
      params: { expires_in: expiresIn },
    });
    return response.data.url;
  },

  /**
   * Get file metadata
   */
  async getFileMetadata(configId: string, filePath: string): Promise<StorageFile> {
    const response = await api.get(`/storage/configs/${configId}/files/${encodeURIComponent(filePath)}`);
    return response.data.file;
  },
};

export default storageService;
