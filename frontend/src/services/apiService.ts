/**
 * API Service - Unified API layer for frontend
 * Central service for all backend API communications
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

// Re-export specialized services
export { mlService } from './mlService';
export { mangroveService } from './mangroveService';
export { plantationService } from './plantationService';

// Import comprehensive types
import type { 
  AnalysisResult, 
  ImageAnalysisResponse, 
  VideoAnalysisResponse,
  AnalysisMode,
  DetectedObjects,
  DetectedAnomaly,
  PrimaryObjects,
  Environment,
  BoundingBox,
} from '../types/analysis';

// Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AnalysisOptions {
  minConfidence: number;
  sensitivity: 'low' | 'medium' | 'high';
  analysisMode: 'llm' | 'ml' | 'hybrid';
  // New generalized options
  analysisType: AnalysisMode;
  enableAnomalyDetection: boolean;
}

export interface Detection {
  id: string;
  species?: string;
  count: number;
  confidence: number;
  behavior?: string;
  description?: string;
  scene_summary?: string;
  primary_objects?: PrimaryObjects;
  environment?: Environment;
  notable_features?: string[];
  ecological_assessment?: string;
  bounding_boxes?: BoundingBox[];
  timestamp: string;
  // New generalized fields
  scene_overview?: string;
  time_of_day?: string;
  lighting_conditions?: string;
  scene_explanation?: string;
  detected_objects?: DetectedObjects;
  anomalies_detected?: DetectedAnomaly[];
  analysis_mode?: AnalysisMode;
}

// Re-export types for convenience
export type { 
  AnalysisResult, 
  ImageAnalysisResponse, 
  VideoAnalysisResponse,
  AnalysisMode,
  DetectedObjects,
  DetectedAnomaly
};

// API Service Class
class ApiServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  // ===========================================================================
  // HEALTH & STATUS
  // ===========================================================================

  /**
   * Check API health status
   */
  async healthCheck(): Promise<{ status: string; version: string }> {
    const response = await fetch(`${this.baseUrl.replace('/api/v1', '')}/health`);
    if (!response.ok) {
      throw new Error('Health check failed');
    }
    return response.json();
  }

  // ===========================================================================
  // IMAGE ANALYSIS
  // ===========================================================================

  /**
   * Analyze an image for comprehensive object detection
   * Supports general, survey, cctv, and environmental analysis modes
   */
  async analyzeImage(
    file: File,
    missionId: string,
    options: Partial<AnalysisOptions> = {}
  ): Promise<ImageAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    formData.append('sensitivity', options.sensitivity || 'medium');
    
    // New generalized options
    formData.append('analysis_mode', options.analysisType || 'general');
    formData.append('enable_anomaly_detection', (options.enableAnomalyDetection || false).toString());
    
    // Speed/detail preferences
    formData.append('prefer_speed', 'false');
    formData.append('prefer_detail', 'true');

    const response = await fetch(`${this.baseUrl}/analyze/image`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Image analysis failed');
    }

    return response.json();
  }

  /**
   * Analyze a video for comprehensive object detection
   * Supports general, survey, cctv, and environmental analysis modes
   */
  async analyzeVideo(
    file: File,
    missionId: string,
    frameInterval: number = 0.5,
    options: Partial<AnalysisOptions> & { 
      maxFrames?: number;
      analysisQuality?: 'fast' | 'balanced' | 'detailed';
    } = {}
  ): Promise<VideoAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    formData.append('frame_interval', frameInterval.toString());
    formData.append('max_frames', (options.maxFrames || 30).toString());
    formData.append('sensitivity', options.sensitivity || 'medium');
    formData.append('analysis_quality', options.analysisQuality || 'balanced');
    
    // New generalized options
    formData.append('analysis_mode', options.analysisType || 'general');
    formData.append('enable_anomaly_detection', (options.enableAnomalyDetection || false).toString());

    const response = await fetch(`${this.baseUrl}/analyze/video`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Video analysis failed');
    }

    return response.json();
  }

  /**
   * Batch analyze multiple images
   */
  async analyzeBatch(
    files: File[],
    missionId: string,
    minConfidence: number = 0.3
  ): Promise<{ detections: Detection[] }> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('mission_id', missionId);
    formData.append('min_confidence', minConfidence.toString());

    const response = await fetch(`${this.baseUrl}/analyze/batch`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Batch analysis failed');
    }

    return response.json();
  }

  // ===========================================================================
  // DETECTIONS
  // ===========================================================================

  /**
   * Get all detections with optional filters
   */
  async getDetections(params: {
    missionId?: string;
    species?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ detections: Detection[]; total: number }> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, value.toString());
      }
    });

    const response = await fetch(`${this.baseUrl}/detections?${queryParams}`, { credentials: 'include' });
    if (!response.ok) {
      throw new Error('Failed to fetch detections');
    }

    return response.json();
  }

  /**
   * Get a single detection by ID
   */
  async getDetection(id: string): Promise<Detection> {
    const response = await fetch(`${this.baseUrl}/detections/${id}`, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`Failed to fetch detection ${id}`);
    }

    const data = await response.json();
    return data.detection;
  }

  /**
   * Delete a detection
   */
  async deleteDetection(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/detections/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete detection ${id}`);
    }
  }

  // ===========================================================================
  // MISSIONS
  // ===========================================================================

  /**
   * Get all missions
   */
  async getMissions(): Promise<any[]> {
    const response = await fetch(`${this.baseUrl}/missions`, { credentials: 'include' });
    if (!response.ok) {
      throw new Error('Failed to fetch missions');
    }

    const data = await response.json();
    return data.missions;
  }

  /**
   * Create a new mission
   */
  async createMission(mission: {
    name: string;
    description?: string;
    sourceType?: string;
  }): Promise<any> {
    const response = await fetch(`${this.baseUrl}/missions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mission),
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to create mission');
    }

    return response.json();
  }

  /**
   * Get mission by ID
   */
  async getMission(id: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/missions/${id}`, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`Failed to fetch mission ${id}`);
    }

    return response.json();
  }

  // ===========================================================================
  // UTILITY METHODS
  // ===========================================================================

  /**
   * Generic GET request
   */
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`GET ${endpoint} failed`);
    }
    return response.json();
  }

  /**
   * Generic POST request with JSON body
   */
  async post<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || `POST ${endpoint} failed`);
    }

    return response.json();
  }

  /**
   * Generic POST request with FormData
   */
  async postForm<T>(endpoint: string, formData: FormData): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || `POST ${endpoint} failed`);
    }

    return response.json();
  }

  /**
   * Generic DELETE request
   */
  async delete(endpoint: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`DELETE ${endpoint} failed`);
    }
  }
}

// Export singleton instance
export const apiService = new ApiServiceClass();
export default apiService;

