/**
 * Comprehensive Analysis Types
 * Types for generalized image/video analysis including survey and CCTV modes
 */

// ============================================
// Core Analysis Types
// ============================================

export type AnalysisMode = 'general' | 'survey' | 'cctv' | 'environmental';

export type AnalysisMethod = 'ml' | 'llm' | 'hybrid';

export type TimeOfDay = 
  | 'dawn' 
  | 'morning' 
  | 'midday' 
  | 'afternoon' 
  | 'golden_hour' 
  | 'evening' 
  | 'dusk' 
  | 'night' 
  | 'unknown';

export type LightingConditions = 
  | 'natural_daylight'
  | 'natural_overcast'
  | 'natural_sunrise'
  | 'natural_sunset'
  | 'natural_golden_hour'
  | 'natural_blue_hour'
  | 'artificial_indoor'
  | 'artificial_outdoor'
  | 'mixed_lighting'
  | 'low_light'
  | 'night_time'
  | 'unknown';

export type SceneClassification = 
  | 'urban_city'
  | 'suburban'
  | 'rural_countryside'
  | 'forest_woodland'
  | 'coastal_beach'
  | 'coastal_harbor'
  | 'wetland_mangrove'
  | 'water_body'
  | 'ocean_sea'
  | 'mountain_highland'
  | 'desert_arid'
  | 'agricultural'
  | 'industrial'
  | 'infrastructure'
  | 'religious_cultural'
  | 'island'
  | 'indoor'
  | 'mixed_other';

// ============================================
// Detected Objects Structure
// ============================================

export interface DetectedObjectCategory {
  count: number;
  confidence: number;
  types: string[];
}

export interface DetectedObjects {
  // Natural Landscape
  sky?: DetectedObjectCategory;
  clouds?: DetectedObjectCategory;
  mountains?: DetectedObjectCategory;
  hills?: DetectedObjectCategory;
  valleys?: DetectedObjectCategory;
  rocks?: DetectedObjectCategory;
  
  // Water Bodies
  ocean?: DetectedObjectCategory;
  rivers?: DetectedObjectCategory;
  lakes?: DetectedObjectCategory;
  ponds?: DetectedObjectCategory;
  streams?: DetectedObjectCategory;
  waterfalls?: DetectedObjectCategory;
  coastal_lines?: DetectedObjectCategory;
  beaches?: DetectedObjectCategory;
  
  // Vegetation
  trees?: DetectedObjectCategory;
  forests?: DetectedObjectCategory;
  grass_areas?: DetectedObjectCategory;
  shrubs?: DetectedObjectCategory;
  agriculture_fields?: DetectedObjectCategory;
  gardens?: DetectedObjectCategory;
  crops?: DetectedObjectCategory;
  
  // Wildlife
  animals?: DetectedObjectCategory;
  birds?: DetectedObjectCategory;
  fish?: DetectedObjectCategory;
  marine_life?: DetectedObjectCategory;
  
  // Buildings & Structures
  buildings?: DetectedObjectCategory;
  houses?: DetectedObjectCategory;
  skyscrapers?: DetectedObjectCategory;
  temples?: DetectedObjectCategory;
  churches?: DetectedObjectCategory;
  mosques?: DetectedObjectCategory;
  monuments?: DetectedObjectCategory;
  towers?: DetectedObjectCategory;
  bridges?: DetectedObjectCategory;
  dams?: DetectedObjectCategory;
  construction_sites?: DetectedObjectCategory;
  
  // Infrastructure
  roads?: DetectedObjectCategory;
  highways?: DetectedObjectCategory;
  traffic_lights?: DetectedObjectCategory;
  street_lights?: DetectedObjectCategory;
  power_lines?: DetectedObjectCategory;
  railway_tracks?: DetectedObjectCategory;
  parking_lots?: DetectedObjectCategory;
  sidewalks?: DetectedObjectCategory;
  fences?: DetectedObjectCategory;
  
  // Transportation
  cars?: DetectedObjectCategory;
  trucks?: DetectedObjectCategory;
  buses?: DetectedObjectCategory;
  motorcycles?: DetectedObjectCategory;
  bicycles?: DetectedObjectCategory;
  boats?: DetectedObjectCategory;
  ships?: DetectedObjectCategory;
  airplanes?: DetectedObjectCategory;
  trains?: DetectedObjectCategory;
  helicopters?: DetectedObjectCategory;
  
  // Geographic Features
  islands?: DetectedObjectCategory;
  peninsulas?: DetectedObjectCategory;
  cliffs?: DetectedObjectCategory;
  
  // People
  people?: DetectedObjectCategory;
  crowds?: DetectedObjectCategory;
  
  // Allow additional categories
  [key: string]: DetectedObjectCategory | undefined;
}

// ============================================
// Anomaly Detection Types
// ============================================

export type AnomalyType = 
  | 'obstruction'
  | 'damage'
  | 'intrusion'
  | 'hazard'
  | 'unusual_activity'
  | 'unexpected_object'
  | 'environmental_change';

export type AnomalySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface DetectedAnomaly {
  type: AnomalyType;
  location: string;
  severity: AnomalySeverity;
  description: string;
  confidence: number;
  location_bbox?: BoundingBox;
  frame_index?: number;
  frame_timestamp?: number;
}

// ============================================
// Bounding Box Types
// ============================================

export interface BoundingBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  label: string;
  confidence: number;
  category?: string;
}

// ============================================
// Primary Objects Structure (Legacy Compatibility)
// ============================================

export interface AnimalObject {
  species: string;
  count: number;
  behavior?: string;
  age_group?: 'juvenile' | 'adult' | 'unknown';
  health_status?: string;
}

export interface BuildingObject {
  name?: string;
  type: string;
  count: number;
  style?: string;
  height?: string;
}

export interface VehicleObject {
  type: string;
  count: number;
  color?: string;
  details?: string;
}

export interface TreesObject {
  total_count: number;
  types: Array<{
    tree_type: string;
    count: number;
    health?: 'healthy' | 'stressed' | 'dying' | 'dead';
  }>;
  density: 'sparse' | 'moderate' | 'dense';
}

export interface PersonObject {
  count: number;
  activity?: string;
  attire?: string;
  age_group?: string;
}

export interface InfrastructureObject {
  type: string;
  count: number;
  condition?: string;
  details?: string;
}

export interface TextDetected {
  text: string;
  type: string;
  language?: string;
}

export interface PrimaryObjects {
  animals?: AnimalObject[];
  buildings?: BuildingObject[];
  vehicles?: VehicleObject[];
  trees?: TreesObject;
  people?: PersonObject[];
  infrastructure?: InfrastructureObject[];
  plants?: Array<{ type: string; species?: string; coverage_area?: string; health?: string }>;
  objects?: Array<{ name: string; category: string; count: number; color?: string; condition?: string; details?: string }>;
  text_detected?: TextDetected[];
}

// ============================================
// Environment Data
// ============================================

export interface WaterBody {
  type: string;
  size: 'small' | 'medium' | 'large';
  condition?: string;
  clarity?: 'clear' | 'turbid' | 'polluted' | 'unknown';
}

export interface HumanImpact {
  presence: boolean;
  types: string[];
  severity: 'none' | 'low' | 'moderate' | 'high';
}

export interface Environment {
  scene_type: string;
  location_type?: string;
  water_bodies?: WaterBody[];
  terrain_type?: string;
  terrain_condition?: string;
  vegetation_coverage?: string;
  vegetation_health?: 'healthy' | 'stressed' | 'declining' | 'dead' | 'unknown' | 'n/a';
  weather_visible?: string;
  lighting?: string;
  time_of_day?: TimeOfDay;
  human_impact?: HumanImpact;
}

// ============================================
// Analysis Result Types
// ============================================

export interface AnalysisResult {
  id: string;
  mission_id: string;
  
  // New generalized fields
  scene_overview: string;
  time_of_day: TimeOfDay;
  lighting_conditions: LightingConditions;
  scene_explanation: string;
  detected_objects: DetectedObjects;
  anomalies_detected: DetectedAnomaly[];
  
  // Existing fields for compatibility
  scene_brief: string;
  scene_classification: SceneClassification;
  scene_summary: string;
  high_confidence_counts: Record<string, number>;
  primary_objects: PrimaryObjects;
  environment: Environment;
  notable_features: string[];
  ecological_assessment?: string;
  
  // Detection metadata
  confidence: number;
  bounding_boxes: BoundingBox[];
  detected_categories: string[];
  objects_count: number;
  
  // Analysis metadata
  analysis_mode: AnalysisMode;
  analysis_method: AnalysisMethod;
  decision_method?: string;
  image_complexity?: number;
  
  // Legacy fields
  species?: string;
  count?: number;
  behavior?: string;
  description?: string;
  
  // Timestamps and source
  timestamp: string;
  frame_number?: number;
  source_file?: string;
  created_at?: string;
}

// ============================================
// Image Analysis Response
// ============================================

export interface ImageAnalysisResponse {
  success: boolean;
  detection: AnalysisResult;
  environment_analysis_id: string;
  analysis_method: AnalysisMethod;
  analysis_mode: AnalysisMode;
  anomaly_detection_enabled: boolean;
  decision_factors: {
    image_size: number;
    complexity: number;
    scene_type: string;
    estimated_objects: number;
    analysis_mode?: string;
  };
  images: {
    original: string | null;
    annotated: string | null;
  };
  message: string;
}

// ============================================
// Video Analysis Types
// ============================================

export interface VideoMetadata {
  filename: string;
  duration_seconds: number;
  fps: number;
  resolution: string;
  total_frames: number;
}

export interface VideoAnalysisSummary {
  frames_analyzed: number;
  key_frames_analyzed: number;
  frame_interval_seconds: number;
  total_objects_detected: number;
  unique_categories: string[];
  primary_analysis_method: AnalysisMethod;
  analysis_quality: 'fast' | 'balanced' | 'detailed';
  analysis_mode: AnalysisMode;
  anomaly_detection_enabled: boolean;
  total_anomalies_detected: number;
}

export interface VideoSummary {
  overall_description: string;
  key_observations: string[];
  scene_type: string;
  confidence: number;
  frames_with_detections: number;
  duration_seconds: number;
}

export interface FrameResult extends AnalysisResult {
  frame_timestamp: number;
  frame_timestamp_formatted: string;
  extraction_index: number;
  is_key_frame: boolean;
  images: {
    original: string | null;
    annotated: string | null;
    thumbnail: string | null;
  };
}

export interface AggregatedAnomaly extends DetectedAnomaly {
  frame_index: number;
  frame_timestamp: number;
}

export interface VideoAnalysisResponse {
  success: boolean;
  video_metadata: VideoMetadata;
  analysis_summary: VideoAnalysisSummary;
  video_summary: VideoSummary;
  aggregated_objects: PrimaryObjects;
  anomalies: AggregatedAnomaly[] | null;
  detections: FrameResult[];
  message: string;
}

// ============================================
// Analysis Options
// ============================================

export interface AnalysisOptions {
  sensitivity: 'low' | 'medium' | 'high';
  prefer_speed: boolean;
  prefer_detail: boolean;
  analysis_mode: AnalysisMode;
  enable_anomaly_detection: boolean;
}

// ============================================
// Utility Types
// ============================================

export function getDetectedObjectsCount(objects: DetectedObjects): number {
  return Object.values(objects).reduce((total, category) => {
    if (category && typeof category.count === 'number') {
      return total + category.count;
    }
    return total;
  }, 0);
}

export function getTopDetectedObjects(
  objects: DetectedObjects, 
  limit: number = 10
): Array<{ category: string; count: number; confidence: number; types: string[] }> {
  const entries = Object.entries(objects)
    .filter(([_, value]) => value && value.count > 0)
    .map(([key, value]) => ({
      category: key,
      count: value!.count,
      confidence: value!.confidence,
      types: value!.types,
    }))
    .sort((a, b) => b.count - a.count);
  
  return entries.slice(0, limit);
}

export function getSeverityColor(severity: AnomalySeverity): string {
  switch (severity) {
    case 'critical': return 'text-red-600 bg-red-100';
    case 'high': return 'text-orange-600 bg-orange-100';
    case 'medium': return 'text-yellow-600 bg-yellow-100';
    case 'low': return 'text-blue-600 bg-blue-100';
    default: return 'text-gray-600 bg-gray-100';
  }
}

export function getTimeOfDayIcon(time: TimeOfDay): string {
  switch (time) {
    case 'dawn':
    case 'morning':
      return '🌅';
    case 'midday':
    case 'afternoon':
      return '☀️';
    case 'golden_hour':
      return '🌇';
    case 'evening':
    case 'dusk':
      return '🌆';
    case 'night':
      return '🌙';
    default:
      return '⏰';
  }
}
