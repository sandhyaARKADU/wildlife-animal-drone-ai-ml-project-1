/**
 * Reports Service - API client for reports and analytics
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
const API_BASE = `${API_URL}/reports`;

// Force module rebuild

export interface DashboardStats {
  success: boolean;
  period_days: number;
  summary: {
    total_detections: number;
    total_missions: number;
    total_comparisons: number;
    total_environment_analyses: number;
    recent_detections: number;
    recent_missions: number;
    average_confidence: number;
  };
  by_analysis_mode: Record<string, number>;
  top_detected: Array<{ species: string; count: number }>;
  daily_trend: Array<{ date: string; count: number }>;
  mission_status: Record<string, number>;
  generated_at: string;
}

export interface ReportDetection {
  id: string;
  mission_id: string;
  species: string;
  count: number;
  confidence: number;
  behavior: string | null;
  description: string | null;
  scene_summary: string | null;
  ecological_assessment: string | null;
  primary_objects: any;
  environment: any;
  notable_features: string[];
  analysis_mode: string;
  timestamp: string;
  frame_number: number | null;
  thumbnail_path: string | null;
  source_file: string | null;
  created_at: string;
  bounding_boxes?: any[];
  location?: any;
}

/** @deprecated Use ReportDetection for report-specific fields */
export type Detection = ReportDetection;

export interface Mission {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: string;
  source_type: string;
  source_path: string | null;
  total_frames: number;
  processed_frames: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  detection_count?: number;
}

export interface Comparison {
  id: string;
  mission_id: string | null;
  analysis1_id: string | null;
  analysis2_id: string | null;
  label1: string;
  label2: string;
  changes: any[];
  summary: string;
  overall_change_score: number;
  change_categories: Record<string, number>;
  source_file1: string;
  source_file2: string;
  created_at: string;
}

export interface PaginatedResponse {
  success: boolean;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
  };
}

export interface DetectionsResponse extends PaginatedResponse {
  detections: Detection[];
}

export interface MissionsResponse extends PaginatedResponse {
  missions: Mission[];
}

export interface ComparisonsResponse extends PaginatedResponse {
  comparisons: Comparison[];
}

export interface ReportFilters {
  limit?: number;
  offset?: number;
  analysis_mode?: string;
  min_confidence?: number;
  species?: string;
  start_date?: string;
  end_date?: string;
  mission_id?: string;
  status?: string;
  source_type?: string;
}

class ReportsService {
  /**
   * Get dashboard statistics
   */
  async getDashboardStats(days: number = 30): Promise<DashboardStats> {
    const response = await fetch(`${API_BASE}/dashboard?days=${days}`);
    if (!response.ok) {
      throw new Error('Failed to fetch dashboard stats');
    }
    return response.json();
  }

  /**
   * Get detections with filtering and pagination
   */
  async getDetections(filters: ReportFilters = {}): Promise<DetectionsResponse> {
    const params = new URLSearchParams();
    
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.offset) params.append('offset', filters.offset.toString());
    if (filters.analysis_mode) params.append('analysis_mode', filters.analysis_mode);
    if (filters.min_confidence) params.append('min_confidence', filters.min_confidence.toString());
    if (filters.species) params.append('species', filters.species);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.mission_id) params.append('mission_id', filters.mission_id);

    const response = await fetch(`${API_BASE}/detections?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch detections');
    }
    return response.json();
  }

  /**
   * Get single detection by ID
   */
  async getDetection(id: string): Promise<{ success: boolean; detection: Detection }> {
    const response = await fetch(`${API_BASE}/detections/${id}`);
    if (!response.ok) {
      throw new Error('Failed to fetch detection');
    }
    return response.json();
  }

  /**
   * Get missions with filtering and pagination
   */
  async getMissions(filters: ReportFilters = {}): Promise<MissionsResponse> {
    const params = new URLSearchParams();
    
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.offset) params.append('offset', filters.offset.toString());
    if (filters.status) params.append('status', filters.status);
    if (filters.source_type) params.append('source_type', filters.source_type);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);

    const response = await fetch(`${API_BASE}/missions?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch missions');
    }
    return response.json();
  }

  /**
   * Get single mission by ID
   */
  async getMission(id: string): Promise<{ success: boolean; mission: Mission }> {
    const response = await fetch(`${API_BASE}/missions/${id}`);
    if (!response.ok) {
      throw new Error('Failed to fetch mission');
    }
    return response.json();
  }

  /**
   * Get comparisons with filtering and pagination
   */
  async getComparisons(filters: ReportFilters = {}): Promise<ComparisonsResponse> {
    const params = new URLSearchParams();
    
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.offset) params.append('offset', filters.offset.toString());
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);

    const response = await fetch(`${API_BASE}/comparisons?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch comparisons');
    }
    return response.json();
  }

  /**
   * Export detections as CSV
   */
  async exportDetectionsCSV(filters: ReportFilters = {}): Promise<void> {
    const params = new URLSearchParams();
    
    if (filters.analysis_mode) params.append('analysis_mode', filters.analysis_mode);
    if (filters.min_confidence) params.append('min_confidence', filters.min_confidence.toString());
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);

    const response = await fetch(`${API_BASE}/export/detections?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to export detections');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `detections_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Export detections as JSON
   */
  async exportDetectionsJSON(filters: ReportFilters = {}): Promise<void> {
    const params = new URLSearchParams();
    
    if (filters.analysis_mode) params.append('analysis_mode', filters.analysis_mode);
    if (filters.min_confidence) params.append('min_confidence', filters.min_confidence.toString());
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);

    const response = await fetch(`${API_BASE}/export/detections/json?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to export detections');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `detections_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Export summary report
   */
  async exportSummaryReport(days: number = 30): Promise<void> {
    const response = await fetch(`${API_BASE}/export/summary?days=${days}`);
    if (!response.ok) {
      throw new Error('Failed to export summary');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `summary_report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const reportsService = new ReportsService();
