/**
 * Plantation Growth Tracking API Service
 * Handles all API calls related to plantation projects and growth monitoring
 */
import axios from 'axios';
import type {
  PlantationProjectResponse,
  PlantationProjectsResponse,
  GrowthAnalysisResponse,
  PlantationTimelineResponse,
  PlantationReportResponse,
  PlantationDashboardResponse,
  PlantationProject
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

export const plantationService = {
  /**
   * Create a new plantation project
   */
  async createProject(projectData: {
    name: string;
    area_id: string;
    plantation_date: string;  // YYYY-MM-DD
    species_planted: string;  // Comma-separated
    total_saplings_planted: number;
    initial_average_height_cm: number;
    planting_area_sqm?: number;
    monitoring_frequency?: string;
    target_survival_rate?: number;
    target_height_cm?: number;
    target_completion_months?: number;
    description?: string;
  }): Promise<PlantationProjectResponse> {
    const formData = new FormData();
    
    formData.append('name', projectData.name);
    formData.append('area_id', projectData.area_id);
    formData.append('plantation_date', projectData.plantation_date);
    formData.append('species_planted', projectData.species_planted);
    formData.append('total_saplings_planted', projectData.total_saplings_planted.toString());
    formData.append('initial_average_height_cm', projectData.initial_average_height_cm.toString());
    
    if (projectData.planting_area_sqm) {
      formData.append('planting_area_sqm', projectData.planting_area_sqm.toString());
    }
    if (projectData.monitoring_frequency) {
      formData.append('monitoring_frequency', projectData.monitoring_frequency);
    }
    if (projectData.target_survival_rate) {
      formData.append('target_survival_rate', projectData.target_survival_rate.toString());
    }
    if (projectData.target_height_cm) {
      formData.append('target_height_cm', projectData.target_height_cm.toString());
    }
    if (projectData.target_completion_months) {
      formData.append('target_completion_months', projectData.target_completion_months.toString());
    }
    if (projectData.description) {
      formData.append('description', projectData.description);
    }

    const response = await api.post<PlantationProjectResponse>(
      '/plantation/projects',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Get list of plantation projects
   */
  async getProjects(filters: {
    area_id?: string;
    status?: string;
  } = {}): Promise<PlantationProjectsResponse> {
    const params = new URLSearchParams();
    
    if (filters.area_id) params.append('area_id', filters.area_id);
    if (filters.status) params.append('status', filters.status);

    const response = await api.get<PlantationProjectsResponse>(
      `/plantation/projects?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get single plantation project
   */
  async getProject(
    projectId: string,
    includeGrowthRecords: boolean = false
  ): Promise<{ project: PlantationProject }> {
    const response = await api.get(
      `/plantation/projects/${projectId}?include_growth_records=${includeGrowthRecords}`
    );
    return response.data;
  },

  /**
   * Analyze growth from uploaded image
   */
  async analyzeGrowth(
    file: File,
    projectId: string,
    monitoringDate: string,  // YYYY-MM-DD
    recordedBy?: string
  ): Promise<GrowthAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId);
    formData.append('monitoring_date', monitoringDate);
    if (recordedBy) formData.append('recorded_by', recordedBy);

    const response = await api.post<GrowthAnalysisResponse>(
      '/plantation/analyze-growth',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Get growth timeline for a project
   */
  async getProjectTimeline(projectId: string): Promise<PlantationTimelineResponse> {
    const response = await api.get<PlantationTimelineResponse>(
      `/plantation/projects/${projectId}/timeline`
    );
    return response.data;
  },

  /**
   * Get comprehensive project report
   */
  async getProjectReport(
    projectId: string,
    period: 'monthly' | 'quarterly' | 'all' = 'all'
  ): Promise<PlantationReportResponse> {
    const response = await api.get<PlantationReportResponse>(
      `/plantation/projects/${projectId}/report?period=${period}`
    );
    return response.data;
  },

  /**
   * Compare two growth records
   */
  async compareGrowthRecords(
    projectId: string,
    record1Id: string,
    record2Id: string
  ): Promise<any> {
    const response = await api.get(
      `/plantation/projects/${projectId}/comparison?record1_id=${record1Id}&record2_id=${record2Id}`
    );
    return response.data;
  },

  /**
   * Get plantation dashboard summary
   */
  async getDashboardSummary(): Promise<PlantationDashboardResponse> {
    const response = await api.get<PlantationDashboardResponse>('/plantation/dashboard/summary');
    return response.data;
  },
};

export default plantationService;

