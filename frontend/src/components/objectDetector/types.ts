/**
 * ObjectDetector types and helpers
 * Shared by ObjectDetector and its sub-components
 */
import type { AnalysisMode, DetectedObjects, DetectedAnomaly, BoundingBox } from '../../types/analysis';

export interface HighConfidenceCounts {
  trees?: number;
  buildings?: number;
  people?: number;
  vehicles?: number;
  birds?: number;
  animals?: number;
  water_bodies?: number;
  skyscrapers?: number;
  houses?: number;
  mangrove_trees?: number;
  palm_trees?: number;
  boats?: number;
  roads?: number;
  [key: string]: number | undefined;
}

export interface Detection {
  id: string;
  scene_overview?: string;
  time_of_day?: string;
  lighting_conditions?: string;
  scene_explanation?: string;
  detected_objects?: DetectedObjects;
  anomalies_detected?: DetectedAnomaly[];
  scene_brief: string;
  scene_classification: string;
  scene_summary: string;
  high_confidence_counts: HighConfidenceCounts;
  primary_objects: {
    animals?: Array<{ species: string; count: number; behavior?: string }>;
    trees?: {
      total_count: number;
      types: Array<{ tree_type: string; count: number }>;
      density: string;
    };
    objects?: Array<{ name: string; category: string; count: number }>;
    people?: Array<{ count: number; activity?: string }>;
    text_detected?: Array<{ text: string; type: string }>;
    infrastructure?: Array<{ type: string; count: number; condition?: string }>;
  };
  environment: {
    scene_type?: string;
    location_type?: string;
    water_bodies?: Array<{ type: string; size: string; condition?: string }>;
    terrain_type?: string;
    vegetation_coverage?: string;
    weather_visible?: string;
    lighting?: string;
    time_of_day?: string;
  };
  notable_features: string[];
  ecological_assessment: string;
  confidence: number;
  timestamp: string;
  bounding_boxes?: BoundingBox[];
  detected_categories?: string[];
  objects_count?: number;
  analysis_method?: string;
  analysis_mode?: AnalysisMode;
  decision_method?: string;
  image_complexity?: number;
  frame_timestamp?: number;
  frame_timestamp_formatted?: string;
  extraction_index?: number;
  is_key_frame?: boolean;
  images?: {
    original?: string;
    annotated?: string;
    thumbnail?: string;
  };
  species?: string;
  count?: number;
  behavior?: string;
  description?: string;
}

export interface AnalysisResponse {
  success: boolean;
  detection?: Detection;
  detections?: Detection[];
  analysis_method?: string;
  decision_factors?: {
    image_size?: number;
    complexity?: number;
    scene_type?: string;
    estimated_objects?: number;
  };
  message?: string;
  images?: { original?: string; annotated?: string };
  video_metadata?: {
    filename: string;
    duration_seconds: number;
    fps: number;
    resolution: string;
    total_frames: number;
  };
  analysis_summary?: {
    frames_analyzed: number;
    unique_frames: number;
    similar_frames_skipped: number;
    key_frames_analyzed: number;
    frame_interval_seconds: number;
    total_objects_detected: number;
    unique_categories: string[];
    primary_analysis_method: string;
    analysis_quality: string;
    deduplication_enabled: boolean;
  };
  video_summary?: {
    overall_description: string;
    key_observations: string[];
    scene_type: string;
    confidence: number;
    frames_with_detections: number;
    duration_seconds: number;
  };
  aggregated_objects?: {
    animals?: Array<{ species: string; count: number; behaviors: string[] }>;
    people?: Array<{ count: number; activities: string[] }>;
    objects?: Array<{ name: string; category: string; count: number }>;
    trees?: { total_count: number; types: Array<{ tree_type: string; count: number }>; density: string };
  };
}

export interface FrameImages {
  original?: string;
  annotated?: string;
  thumbnail?: string;
}

export interface FrameDetection extends Detection {
  frame_timestamp?: number;
  frame_timestamp_formatted?: string;
  extraction_index?: number;
  is_key_frame?: boolean;
  images?: FrameImages;
}

export interface VideoAnalysisResult {
  videoMetadata: AnalysisResponse['video_metadata'];
  analysisSummary: AnalysisResponse['analysis_summary'];
  videoSummary: AnalysisResponse['video_summary'];
  aggregatedObjects: AnalysisResponse['aggregated_objects'];
  frameDetections: FrameDetection[];
}

export function formatSceneClassification(classification: string): string {
  const labels: Record<string, string> = {
    urban_city: 'Urban City',
    suburban: 'Suburban',
    rural_countryside: 'Rural / Countryside',
    forest_woodland: 'Forest / Woodland',
    coastal_beach: 'Coastal / Beach',
    coastal_harbor: 'Coastal Harbor',
    wetland_mangrove: 'Wetland / Mangrove',
    water_body: 'Water Body',
    ocean_sea: 'Ocean / Sea',
    mountain_highland: 'Mountain / Highland',
    desert_arid: 'Desert / Arid',
    agricultural: 'Agricultural',
    industrial: 'Industrial',
    infrastructure: 'Infrastructure',
    religious_cultural: 'Religious / Cultural',
    island: 'Island',
    indoor: 'Indoor',
    mixed_other: 'Mixed / Other',
  };
  return labels[classification] || classification.replace(/_/g, ' ');
}
