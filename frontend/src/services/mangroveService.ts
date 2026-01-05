/**
 * Mangrove Analysis API Service
 * Handles all API calls related to mangrove health and disease detection
 */
import axios from 'axios';
import type {
  MangroveAnalysisResponse,
  MangroveDetectionsResponse,
  AreaResponse,
  AreasResponse,
  TimelineResponse,
  HealthSummaryResponse,
  MangroveDetection,
  Area
} from '../types/mangrove';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

// Create axios instance with auth
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Comparison response type
export interface ComparisonResult {
  image1: {
    label: string;
    filename: string;
    tree_count: number;
    canopy_density: number;
    confidence: number;
    health_status: string;
    health_score: number;
    diseases_detected: string[];
    disease_severity: string;
    leaf_color_distribution: { green: number; yellow: number; brown: number };
    defoliation_percentage: number;
    description: string;
  };
  image2: {
    label: string;
    filename: string;
    tree_count: number;
    canopy_density: number;
    confidence: number;
    health_status: string;
    health_score: number;
    diseases_detected: string[];
    disease_severity: string;
    leaf_color_distribution: { green: number; yellow: number; brown: number };
    defoliation_percentage: number;
    description: string;
  };
  changes: {
    tree_count_change: number;
    tree_count_change_percent: number;
    health_score_change: number;
    health_trend: 'improving' | 'stable' | 'declining';
    canopy_density_change: number;
    defoliation_change: number;
    new_diseases: string[];
    resolved_diseases: string[];
    persistent_diseases: string[];
  };
  alert: {
    level: 'none' | 'info' | 'warning' | 'critical';
    messages: string[];
    requires_attention: boolean;
  };
  summary: string;
}

export interface ComparisonResponse {
  success: boolean;
  comparison: ComparisonResult;
  analysis_mode: string;
  message: string;
}

export const mangroveService = {
  /**
   * Analyze a mangrove image for health assessment
   */
  async analyzeImage(
    file: File,
    missionId: string,
    areaId?: string,
    minConfidence: number = 0.4,
    sensitivity: 'low' | 'medium' | 'high' = 'medium',
    analysisMode: 'llm' | 'ml' = 'llm'
  ): Promise<MangroveAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    if (areaId) formData.append('area_id', areaId);
    formData.append('min_confidence', minConfidence.toString());
    formData.append('sensitivity', sensitivity);
    formData.append('analysis_mode', analysisMode);

    const response = await api.post<MangroveAnalysisResponse>(
      '/mangrove/analyze/image',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Analyze a mangrove video
   */
  async analyzeVideo(
    file: File,
    missionId: string,
    areaId?: string,
    frameInterval: number = 2.0,
    minConfidence: number = 0.4
  ): Promise<{ success: boolean; detections: MangroveDetection[]; total_frames_analyzed: number; message: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    if (areaId) formData.append('area_id', areaId);
    formData.append('frame_interval', frameInterval.toString());
    formData.append('min_confidence', minConfidence.toString());

    const response = await api.post(
      '/mangrove/analyze/video',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Get list of mangrove detections with filters
   */
  async getDetections(filters: {
    area_id?: string;
    health_status?: string;
    min_health_score?: number;
    disease_severity?: string;
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<MangroveDetectionsResponse> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = await api.get<MangroveDetectionsResponse>(
      `/mangrove/detections?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get single mangrove detection by ID
   */
  async getDetection(detectionId: string): Promise<{ detection: MangroveDetection }> {
    const response = await api.get(`/mangrove/detections/${detectionId}`);
    return response.data;
  },

  /**
   * Get historical comparisons for a detection
   */
  async getDetectionHistory(detectionId: string): Promise<{
    detection_id: string;
    comparisons: HistoricalComparison[];
    total: number;
  }> {
    const response = await api.get(`/mangrove/detections/${detectionId}/history`);
    return response.data;
  },

  /**
   * Create a new monitoring area
   */
  async createArea(areaData: {
    name: string;
    description?: string;
    center_latitude: number;
    center_longitude: number;
    radius_meters?: number;
  }): Promise<AreaResponse> {
    const formData = new FormData();
    formData.append('name', areaData.name);
    if (areaData.description) formData.append('description', areaData.description);
    formData.append('center_latitude', areaData.center_latitude.toString());
    formData.append('center_longitude', areaData.center_longitude.toString());
    if (areaData.radius_meters) formData.append('radius_meters', areaData.radius_meters.toString());

    const response = await api.post<AreaResponse>(
      '/mangrove/areas',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Get list of monitoring areas
   */
  async getAreas(): Promise<AreasResponse> {
    const response = await api.get<AreasResponse>('/mangrove/areas');
    return response.data;
  },

  /**
   * Get single area by ID
   */
  async getArea(areaId: string, includeDetections: boolean = false): Promise<AreaResponse> {
    const response = await api.get<AreaResponse>(
      `/mangrove/areas/${areaId}?include_detections=${includeDetections}`
    );
    return response.data;
  },

  /**
   * Get timeline of detections for an area
   */
  async getAreaTimeline(areaId: string): Promise<TimelineResponse> {
    const response = await api.get<TimelineResponse>(`/mangrove/areas/${areaId}/timeline`);
    return response.data;
  },

  /**
   * Set baseline detection for an area
   */
  async setAreaBaseline(areaId: string, detectionId: string): Promise<AreaResponse> {
    const formData = new FormData();
    formData.append('detection_id', detectionId);

    const response = await api.post<AreaResponse>(
      `/mangrove/areas/${areaId}/set-baseline`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Get overall health summary
   */
  async getHealthSummary(areaId?: string): Promise<HealthSummaryResponse> {
    const url = areaId 
      ? `/mangrove/health/summary?area_id=${areaId}`
      : '/mangrove/health/summary';
    
    const response = await api.get<HealthSummaryResponse>(url);
    return response.data;
  },

  /**
   * Get diseases summary
   */
  async getDiseasesSummary(areaId?: string): Promise<{
    total_disease_records: number;
    unique_diseases: number;
    diseases: { [key: string]: any };
    area_id?: string;
  }> {
    const url = areaId
      ? `/mangrove/diseases/summary?area_id=${areaId}`
      : '/mangrove/diseases/summary';
    
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Compare two mangrove images directly
   */
  async compareImages(
    file1: File,
    file2: File,
    label1: string = 'Before',
    label2: string = 'After',
    analysisMode: 'llm' | 'ml' = 'llm',
    minConfidence: number = 0.4,
    sensitivity: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<ComparisonResponse> {
    const formData = new FormData();
    formData.append('file1', file1);
    formData.append('file2', file2);
    formData.append('label1', label1);
    formData.append('label2', label2);
    formData.append('analysis_mode', analysisMode);
    formData.append('min_confidence', minConfidence.toString());
    formData.append('sensitivity', sensitivity);

    const response = await api.post<ComparisonResponse>(
      '/mangrove/compare/images',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },
};

export default mangroveService;

