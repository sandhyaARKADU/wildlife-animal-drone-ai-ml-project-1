/**
 * API Service - Backend API Client for EcoScan Drone AI
 * 
 * This service provides methods to interact with the Flask backend API.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Mission {
  id: string;
  user_id: string;
  name: string;
  description: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  source_type: string;
  source_path: string;
  total_frames: number;
  processed_frames: number;
  progress: number;
  detection_count: number;
  created_at: string;
  completed_at: string | null;
}

interface Detection {
  id: string;
  mission_id: string;
  species: string;
  count: number;
  confidence: number;
  behavior: string;
  description: string;
  timestamp: string;
  frame_number: number | null;
  thumbnail_path: string | null;
  source_file: string;
  bounding_boxes: BoundingBox[];
  location?: Location;
}

interface BoundingBox {
  id: string;
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  label: string;
  confidence: number;
}

interface Location {
  id: string;
  detection_id: string;
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  address: string | null;
  region: string | null;
  country: string | null;
}

interface GeoJSONFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    detection_id: string;
    species: string;
    count: number;
    confidence: number;
    timestamp: string;
  };
}

interface GeoJSONCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

interface StorageConfig {
  id: string;
  provider: 's3' | 'gdrive' | 'azure' | 'local';
  name: string;
  is_active: boolean;
}

interface StorageFile {
  id: string;
  name: string;
  path: string;
  size: number;
  mime_type: string;
  modified_at: string;
  is_folder: boolean;
  thumbnail_url: string | null;
}

interface AnalysisOptions {
  min_confidence?: number;
  sensitivity?: 'low' | 'medium' | 'high';
  extract_gps?: boolean;
  frame_interval?: number;
}

// Token management
let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setTokens(tokens: AuthTokens): void {
  accessToken = tokens.access_token;
  refreshToken = tokens.refresh_token;
  localStorage.setItem('ecoscan_access_token', tokens.access_token);
  localStorage.setItem('ecoscan_refresh_token', tokens.refresh_token);
}

export function loadTokens(): void {
  accessToken = localStorage.getItem('ecoscan_access_token');
  refreshToken = localStorage.getItem('ecoscan_refresh_token');
}

export function clearTokens(): void {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('ecoscan_access_token');
  localStorage.removeItem('ecoscan_refresh_token');
}

export function isAuthenticated(): boolean {
  return !!accessToken;
}

// API Request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: HeadersInit = {
    ...options.headers,
  };
  
  // Add auth header if token exists
  if (accessToken) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${accessToken}`;
  }
  
  // Add content-type for JSON requests (not for FormData)
  if (!(options.body instanceof FormData)) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }
  
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      // Try to refresh token if unauthorized
      if (response.status === 401 && refreshToken) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          // Retry the request with new token
          return apiRequest<T>(endpoint, options);
        }
      }
      return { error: data.error || 'Request failed' };
    }
    
    return { data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Network error' };
  }
}

async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${refreshToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      const data = await response.json();
      accessToken = data.access_token;
      localStorage.setItem('ecoscan_access_token', data.access_token);
      return true;
    }
  } catch {
    // Refresh failed
  }
  
  clearTokens();
  return false;
}

// ==================== AUTH API ====================

export async function register(
  email: string,
  password: string,
  name?: string
): Promise<ApiResponse<{ user: User } & AuthTokens>> {
  const result = await apiRequest<{ user: User } & AuthTokens>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  
  if (result.data) {
    setTokens(result.data);
  }
  
  return result;
}

export async function login(
  email: string,
  password: string
): Promise<ApiResponse<{ user: User } & AuthTokens>> {
  const result = await apiRequest<{ user: User } & AuthTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  
  if (result.data) {
    setTokens(result.data);
  }
  
  return result;
}

export async function logout(): Promise<void> {
  clearTokens();
}

export async function getCurrentUser(): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/auth/me');
}

// ==================== MISSIONS API ====================

export async function listMissions(
  options: { status?: string; limit?: number; offset?: number } = {}
): Promise<ApiResponse<{ missions: Mission[]; total: number }>> {
  const params = new URLSearchParams();
  if (options.status) params.set('status', options.status);
  if (options.limit) params.set('limit', options.limit.toString());
  if (options.offset) params.set('offset', options.offset.toString());
  
  return apiRequest<{ missions: Mission[]; total: number }>(
    `/missions?${params.toString()}`
  );
}

export async function createMission(data: {
  name: string;
  description?: string;
  source_type?: string;
  source_path?: string;
}): Promise<ApiResponse<{ mission: Mission }>> {
  return apiRequest<{ mission: Mission }>('/missions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMission(
  missionId: string,
  includeDetections = false
): Promise<ApiResponse<{ mission: Mission }>> {
  const params = includeDetections ? '?include_detections=true' : '';
  return apiRequest<{ mission: Mission }>(`/missions/${missionId}${params}`);
}

export async function updateMission(
  missionId: string,
  data: Partial<Mission>
): Promise<ApiResponse<{ mission: Mission }>> {
  return apiRequest<{ mission: Mission }>(`/missions/${missionId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteMission(missionId: string): Promise<ApiResponse<void>> {
  return apiRequest<void>(`/missions/${missionId}`, { method: 'DELETE' });
}

export async function getMissionStatistics(
  missionId: string
): Promise<ApiResponse<{ statistics: Record<string, unknown> }>> {
  return apiRequest<{ statistics: Record<string, unknown> }>(
    `/missions/${missionId}/statistics`
  );
}

export async function exportMission(
  missionId: string,
  format: 'json' | 'csv' | 'geojson' = 'json'
): Promise<Blob | null> {
  const url = `${API_BASE_URL}/missions/${missionId}/export?format=${format}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    
    if (response.ok) {
      return await response.blob();
    }
  } catch {
    // Export failed
  }
  
  return null;
}

// ==================== ANALYSIS API ====================

export async function analyzeImage(
  file: File,
  missionId: string,
  options: AnalysisOptions = {}
): Promise<ApiResponse<{ detections: Detection[]; count: number }>> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mission_id', missionId);
  if (options.min_confidence !== undefined) {
    formData.append('min_confidence', options.min_confidence.toString());
  }
  if (options.sensitivity) {
    formData.append('sensitivity', options.sensitivity);
  }
  if (options.extract_gps !== undefined) {
    formData.append('extract_gps', options.extract_gps.toString());
  }
  
  return apiRequest<{ detections: Detection[]; count: number }>('/analyze/image', {
    method: 'POST',
    body: formData,
  });
}

export async function analyzeVideo(
  file: File,
  missionId: string,
  options: AnalysisOptions = {}
): Promise<ApiResponse<{ detections: Detection[]; count: number; frames_processed: number }>> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mission_id', missionId);
  if (options.min_confidence !== undefined) {
    formData.append('min_confidence', options.min_confidence.toString());
  }
  if (options.sensitivity) {
    formData.append('sensitivity', options.sensitivity);
  }
  if (options.frame_interval !== undefined) {
    formData.append('frame_interval', options.frame_interval.toString());
  }
  
  return apiRequest<{ detections: Detection[]; count: number; frames_processed: number }>(
    '/analyze/video',
    { method: 'POST', body: formData }
  );
}

export async function previewAnalysis(
  file: File,
  sensitivity: 'low' | 'medium' | 'high' = 'medium'
): Promise<ApiResponse<{ results: Detection[]; gps_data?: Location }>> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('sensitivity', sensitivity);
  
  return apiRequest<{ results: Detection[]; gps_data?: Location }>('/analyze/preview', {
    method: 'POST',
    body: formData,
  });
}

// ==================== DETECTIONS API ====================

export async function listDetections(options: {
  mission_id?: string;
  species?: string;
  min_confidence?: number;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<ApiResponse<{ detections: Detection[]; total: number }>> {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined) {
      params.set(key, value.toString());
    }
  });
  
  return apiRequest<{ detections: Detection[]; total: number }>(
    `/detections?${params.toString()}`
  );
}

export async function getDetection(
  detectionId: string
): Promise<ApiResponse<{ detection: Detection }>> {
  return apiRequest<{ detection: Detection }>(`/detections/${detectionId}`);
}

export async function updateDetection(
  detectionId: string,
  data: Partial<Detection>
): Promise<ApiResponse<{ detection: Detection }>> {
  return apiRequest<{ detection: Detection }>(`/detections/${detectionId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteDetection(detectionId: string): Promise<ApiResponse<void>> {
  return apiRequest<void>(`/detections/${detectionId}`, { method: 'DELETE' });
}

export async function getSpeciesList(): Promise<ApiResponse<{ species: string[] }>> {
  return apiRequest<{ species: string[] }>('/detections/species');
}

export async function getDetectionsSummary(
  missionId?: string
): Promise<ApiResponse<{
  total_detections: number;
  total_animals: number;
  species_breakdown: Record<string, number>;
  average_confidence: number;
  unique_species: number;
}>> {
  const params = missionId ? `?mission_id=${missionId}` : '';
  return apiRequest(`/detections/summary${params}`);
}

// ==================== STORAGE API ====================

export async function listStorageProviders(): Promise<ApiResponse<{ providers: string[] }>> {
  return apiRequest<{ providers: string[] }>('/storage/providers');
}

export async function listStorageConfigs(): Promise<ApiResponse<{ configs: StorageConfig[] }>> {
  return apiRequest<{ configs: StorageConfig[] }>('/storage/configs');
}

export async function createStorageConfig(data: {
  provider: string;
  name: string;
  config: Record<string, string>;
}): Promise<ApiResponse<{ config: StorageConfig }>> {
  return apiRequest<{ config: StorageConfig }>('/storage/configs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteStorageConfig(configId: string): Promise<ApiResponse<void>> {
  return apiRequest<void>(`/storage/configs/${configId}`, { method: 'DELETE' });
}

export async function listStorageFiles(
  configId: string,
  path = '',
  extensions?: string
): Promise<ApiResponse<{ files: StorageFile[]; path: string; provider: string }>> {
  const params = new URLSearchParams();
  if (path) params.set('path', path);
  if (extensions) params.set('extensions', extensions);
  
  return apiRequest<{ files: StorageFile[]; path: string; provider: string }>(
    `/storage/${configId}/list?${params.toString()}`
  );
}

export async function importFromStorage(
  configId: string,
  missionId: string,
  fileIds: string[],
  options: AnalysisOptions = {}
): Promise<ApiResponse<{ detections_created: number; mission_id: string }>> {
  return apiRequest<{ detections_created: number; mission_id: string }>(
    `/storage/${configId}/import`,
    {
      method: 'POST',
      body: JSON.stringify({
        mission_id: missionId,
        file_ids: fileIds,
        options,
      }),
    }
  );
}

// ==================== LOCATIONS API (Google Maps) ====================

export async function getLocations(options: {
  mission_id?: string;
  species?: string;
  start_date?: string;
  end_date?: string;
} = {}): Promise<ApiResponse<GeoJSONCollection>> {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  
  return apiRequest<GeoJSONCollection>(`/locations?${params.toString()}`);
}

export async function getHeatmapData(options: {
  mission_id?: string;
  species?: string;
} = {}): Promise<ApiResponse<{ data: { lat: number; lng: number; weight: number }[] }>> {
  const params = new URLSearchParams();
  if (options.mission_id) params.set('mission_id', options.mission_id);
  if (options.species) params.set('species', options.species);
  
  return apiRequest<{ data: { lat: number; lng: number; weight: number }[] }>(
    `/locations/heatmap?${params.toString()}`
  );
}

export async function getSpeciesTracking(
  species: string,
  options: { mission_id?: string; start_date?: string; end_date?: string } = {}
): Promise<ApiResponse<{
  species: string;
  points: { lat: number; lng: number; timestamp: string; count: number }[];
  start_time: string;
  end_time: string;
  total_count: number;
}>> {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  
  return apiRequest(
    `/locations/tracking/${encodeURIComponent(species)}?${params.toString()}`
  );
}

export async function getLocationClusters(
  missionId?: string,
  radius = 1.0
): Promise<ApiResponse<{
  clusters: {
    center: { lat: number; lng: number };
    count: number;
    species: string[];
    detections: string[];
  }[];
}>> {
  const params = new URLSearchParams();
  if (missionId) params.set('mission_id', missionId);
  params.set('radius', radius.toString());
  
  return apiRequest(`/locations/clusters?${params.toString()}`);
}

export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<ApiResponse<{ formatted_address: string; region: string; country: string }>> {
  return apiRequest('/locations/reverse-geocode', {
    method: 'POST',
    body: JSON.stringify({ latitude, longitude }),
  });
}

export async function addDetectionLocation(
  detectionId: string,
  location: {
    latitude: number;
    longitude: number;
    altitude?: number;
    accuracy?: number;
  }
): Promise<ApiResponse<{ location: Location }>> {
  return apiRequest<{ location: Location }>(`/locations/${detectionId}`, {
    method: 'POST',
    body: JSON.stringify(location),
  });
}

// Initialize tokens on module load
loadTokens();

