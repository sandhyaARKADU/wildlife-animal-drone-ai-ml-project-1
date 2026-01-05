/**
 * TypeScript type definitions for Mangrove & Plantation features
 */

export interface MangroveDetection {
  id: string;
  mission_id: string;
  area_id?: string;
  tree_count: number;
  canopy_density: number;
  confidence: number;
  
  // Health Assessment
  health_status: 'healthy' | 'stressed' | 'declining' | 'dead';
  health_score: number;  // 0-100
  
  // Disease Detection
  diseases_detected: string[];
  disease_severity: 'none' | 'mild' | 'moderate' | 'severe';
  
  // Environmental Assessment
  leaf_color_distribution: {
    green: number;
    yellow: number;
    brown: number;
  };
  defoliation_percentage: number;
  water_level?: string;
  human_impact_detected: string[];
  storm_damage: any;
  
  // Metadata
  timestamp: string;
  frame_number?: number;
  source_file?: string;
  thumbnail_path?: string;
  description: string;
  created_at: string;
  
  // Related data
  bounding_boxes?: MangrooveBoundingBox[];
  disease_records?: DiseaseRecord[];
  location?: Location;
}

export interface MangrooveBoundingBox {
  id: string;
  detection_id: string;
  disease_record_id?: string;
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  label: string;
  confidence?: number;
  box_type?: string;  // tree, disease_area, dead_zone
}

export interface DiseaseRecord {
  id: string;
  detection_id: string;
  disease_name: string;
  disease_type: 'fungal' | 'bacterial' | 'pest' | 'environmental' | 'unknown';
  severity: 'mild' | 'moderate' | 'severe';
  confidence: number;
  affected_area_percentage: number;
  symptoms_detected: string[];
  treatment_recommended?: string;
  notes?: string;
  detected_at: string;
  bounding_boxes?: MangrooveBoundingBox[];
}

export interface Area {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  area_type: string;
  
  // Geographic bounds
  center_latitude: number;
  center_longitude: number;
  radius_meters?: number;
  polygon_coordinates?: any;
  
  // Baseline data
  baseline_tree_count: number;
  baseline_health_score: number;
  baseline_canopy_density: number;
  baseline_date?: string;
  baseline_detection_id?: string;
  
  // Tracking
  created_at: string;
  last_surveyed?: string;
  survey_count: number;
  active: boolean;
  alert_enabled: boolean;
  
  // Optional included data
  recent_detections?: MangroveDetection[];
}

export interface HistoricalComparison {
  id: string;
  current_detection_id: string;
  previous_detection_id: string;
  area_id?: string;
  
  // Changes
  tree_count_change: number;
  tree_count_change_percent: number;
  health_score_change: number;
  health_trend: 'improving' | 'stable' | 'declining';
  canopy_density_change: number;
  defoliation_change: number;
  
  // Disease changes
  new_diseases: string[];
  resolved_diseases: string[];
  persistent_diseases: string[];
  disease_severity_change?: string;
  
  // Analysis
  change_summary: string;
  key_changes: string[];
  recommendations: string;
  
  // Alerts
  alert_level: 'none' | 'info' | 'warning' | 'critical';
  alert_message?: string;
  requires_attention: boolean;
  
  // Metadata
  comparison_date: string;
  time_interval_days: number;
  comparison_confidence: number;
  created_at: string;
  
  // Optional included data
  current_detection?: MangroveDetection;
  previous_detection?: MangroveDetection;
}

export interface PlantationProject {
  id: string;
  user_id: string;
  area_id: string;
  name: string;
  description?: string;
  project_type: string;
  
  // Plantation details
  plantation_date: string;
  species_planted: string[];
  total_saplings_planted: number;
  planting_density_per_sqm?: number;
  planting_area_sqm?: number;
  
  // Monitoring schedule
  monitoring_frequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly';
  next_monitoring_date?: string;
  last_monitoring_date?: string;
  
  // Initial measurements
  initial_average_height_cm?: number;
  initial_survival_rate: number;
  
  // Current status
  current_survival_count?: number;
  current_survival_rate?: number;
  current_average_height_cm?: number;
  current_average_canopy_diameter_cm?: number;
  
  // Growth metrics
  total_growth_cm: number;
  average_growth_rate_cm_per_month?: number;
  health_score?: number;
  
  // Project status
  status: 'active' | 'completed' | 'failed' | 'monitoring';
  completion_percentage: number;
  
  // Targets
  target_survival_rate: number;
  target_height_cm?: number;
  target_completion_months: number;
  
  // Metadata
  created_at: string;
  updated_at: string;
  completed_at?: string;
  funding_source?: string;
  project_partners?: string[];
  notes?: string;
  
  // Computed fields
  days_since_plantation: number;
  months_since_plantation: number;
  
  // Optional included data
  growth_records?: GrowthRecord[];
  growth_records_count?: number;
}

export interface GrowthRecord {
  id: string;
  project_id: string;
  detection_id?: string;
  
  // Monitoring details
  monitoring_date: string;
  days_since_plantation: number;
  monitoring_round: number;
  
  // Survival metrics
  surviving_trees: number;
  survival_rate: number;
  mortality_count: number;
  mortality_rate: number;
  
  // Growth measurements
  average_height_cm: number;
  min_height_cm?: number;
  max_height_cm?: number;
  average_canopy_diameter_cm?: number;
  average_stem_diameter_mm?: number;
  
  // Growth since previous
  height_growth_since_last_cm?: number;
  growth_rate_cm_per_day?: number;
  canopy_growth_since_last_cm?: number;
  
  // Health assessment
  health_score: number;
  health_status?: string;
  leaf_color_quality?: string;
  
  // Environmental
  weather_condition?: string;
  water_level?: string;
  soil_condition?: string;
  pest_presence: boolean;
  disease_presence: boolean;
  
  // Issues and observations
  issues_detected: string[];
  observations?: string;
  recommendations?: string;
  
  // Quality metrics
  measurement_confidence?: number;
  image_quality?: string;
  weather_impact?: string;
  
  // Metadata
  recorded_by?: string;
  recorded_at: string;
}

export interface Location {
  id: string;
  detection_id?: string;
  mangrove_detection_id?: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  heading?: number;
  address?: string;
  region?: string;
  country?: string;
  created_at: string;
}

// API Response types
export interface MangroveAnalysisResponse {
  success: boolean;
  detection: MangroveDetection;
  comparison?: HistoricalComparison;
  message: string;
}

export interface MangroveDetectionsResponse {
  detections: MangroveDetection[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface AreaResponse {
  success?: boolean;
  area: Area;
}

export interface AreasResponse {
  areas: Area[];
  total: number;
}

export interface TimelineResponse {
  area_id: string;
  area_name: string;
  timeline: Array<{
    timestamp: string;
    tree_count: number;
    health_score: number;
    health_status: string;
    canopy_density: number;
    disease_count: number;
    disease_severity: string;
    detection_id: string;
  }>;
  total_surveys: number;
  date_range: {
    first?: string;
    last?: string;
  };
}

export interface HealthSummaryResponse {
  total_detections: number;
  total_trees: number;
  average_health_score: number;
  health_distribution: { [key: string]: number };
  disease_distribution: { [key: string]: number };
  area_id?: string;
}

export interface PlantationProjectResponse {
  success: boolean;
  project: PlantationProject;
  message?: string;
}

export interface PlantationProjectsResponse {
  projects: PlantationProject[];
  total: number;
}

export interface GrowthAnalysisResponse {
  success: boolean;
  growth_record: GrowthRecord;
  project_updated: PlantationProject;
  message: string;
}

export interface PlantationTimelineResponse {
  project_id: string;
  project_name: string;
  plantation_date: string;
  timeline: Array<{
    monitoring_date: string;
    days_since_plantation: number;
    monitoring_round: number;
    surviving_trees: number;
    survival_rate: number;
    average_height_cm: number;
    height_growth_cm: number;
    growth_rate_cm_per_day: number;
    health_score: number;
    health_status: string;
    record_id: string;
  }>;
  total_monitorings: number;
  current_status: {
    survival_rate?: number;
    average_height?: number;
    health_score?: number;
    completion_percentage: number;
  };
}

export interface PlantationReportResponse {
  project_id: string;
  report_generated: string;
  report_period: string;
  report: any;  // Complex report object
}

export interface PlantationDashboardResponse {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_saplings_planted: number;
  total_surviving: number;
  overall_survival_rate: number;
  average_health_score: number;
  monitoring_due_soon: Array<{
    project_id: string;
    project_name: string;
    next_monitoring_date: string;
    days_until_due: number;
  }>;
  projects: PlantationProject[];
}

