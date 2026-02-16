/**
 * Streaming Video Analysis Service
 * Uses Server-Sent Events (SSE) to receive real-time video analysis updates
 */

import type { BoundingBox, DetectedAnomaly, PrimaryObjects, Environment } from '../types/analysis';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

// Event types received from SSE
export type StreamEventType = 
  | 'metadata' 
  | 'frame_count' 
  | 'frame' 
  | 'frame_error' 
  | 'summary' 
  | 'complete' 
  | 'error';

// Video metadata event
export interface VideoMetadataEvent {
  type: 'metadata';
  video_metadata: {
    filename: string;
    duration_seconds: number;
    fps: number;
    resolution: string;
    total_frames: number;
  };
  timestamp: string;
}

// Frame count event
export interface FrameCountEvent {
  type: 'frame_count';
  total_frames: number;
  skipped_similar: number;
  timestamp: string;
}

// Frame images
export interface FrameImages {
  original?: string;
  annotated?: string;
  thumbnail?: string;
}

// Frame analysis result
export interface FrameResult {
  scene_summary?: string;
  scene_brief?: string;
  scene_classification?: string;
  scene_overview?: string;
  time_of_day?: string;
  lighting_conditions?: string;
  scene_explanation?: string;
  detected_objects?: Record<string, { count: number; confidence: number; types: string[] }>;
  anomalies_detected?: DetectedAnomaly[];
  primary_objects?: PrimaryObjects;
  environment?: Environment;
  notable_features?: string[];
  high_confidence_counts?: Record<string, number>;
  confidence?: number;
  objects_count?: number;
  detected_categories?: string[];
  bounding_boxes?: BoundingBox[];
  frame_timestamp: number;
  frame_timestamp_formatted: string;
  frame_number: number;
  extraction_index: number;
  analysis_method: string;
  is_key_frame: boolean;
  images?: FrameImages;
}

// Frame event
export interface FrameEvent {
  type: 'frame';
  frame_index: number;
  total_frames: number;
  progress_percent: number;
  frame_result: FrameResult;
  timestamp: string;
}

// Frame error event
export interface FrameErrorEvent {
  type: 'frame_error';
  frame_index: number;
  frame_number: number;
  error: string;
  timestamp: string;
}

// Analysis summary
export interface AnalysisSummary {
  frames_analyzed: number;
  unique_frames: number;
  similar_frames_skipped: number;
  key_frames_analyzed: number;
  frame_interval_seconds: number;
  total_objects_detected: number;
  unique_categories: string[];
  primary_analysis_method: string;
  analysis_quality: string;
  analysis_mode: string;
  anomaly_detection_enabled: boolean;
  total_anomalies_detected: number;
  deduplication_enabled: boolean;
}

// Video summary
export interface VideoSummary {
  overall_description: string;
  key_observations: string[];
  scene_type: string;
  confidence: number;
  frames_with_detections: number;
  duration_seconds: number;
}

// Summary event
export interface SummaryEvent {
  type: 'summary';
  analysis_summary: AnalysisSummary;
  video_summary: VideoSummary;
  anomalies?: DetectedAnomaly[] | null;
  timestamp: string;
}

// Complete event
export interface CompleteEvent {
  type: 'complete';
  success: boolean;
  message: string;
  timestamp: string;
}

// Error event
export interface ErrorEvent {
  type: 'error';
  error: string;
  timestamp: string;
}

// Union type for all events
export type StreamEvent = 
  | VideoMetadataEvent 
  | FrameCountEvent 
  | FrameEvent 
  | FrameErrorEvent 
  | SummaryEvent 
  | CompleteEvent 
  | ErrorEvent;

// Callback types for event handlers
export interface StreamingCallbacks {
  onMetadata?: (event: VideoMetadataEvent) => void;
  onFrameCount?: (event: FrameCountEvent) => void;
  onFrame?: (event: FrameEvent) => void;
  onFrameError?: (event: FrameErrorEvent) => void;
  onSummary?: (event: SummaryEvent) => void;
  onComplete?: (event: CompleteEvent) => void;
  onError?: (error: string) => void;
  onProgress?: (percent: number, frameIndex: number, totalFrames: number) => void;
}

// Streaming options
export interface StreamingOptions {
  frameInterval?: number;
  maxFrames?: number;
  sensitivity?: 'low' | 'medium' | 'high';
  analysisQuality?: 'fast' | 'balanced' | 'detailed';
  analysisMode?: 'general' | 'survey' | 'cctv' | 'environmental';
  enableAnomalyDetection?: boolean;
}

/**
 * Stream video analysis using Server-Sent Events
 * 
 * @param file - Video file to analyze
 * @param missionId - Mission ID to associate with
 * @param callbacks - Event callbacks
 * @param options - Analysis options
 * @returns AbortController to cancel the stream
 */
export async function streamVideoAnalysis(
  file: File,
  missionId: string,
  callbacks: StreamingCallbacks,
  options: StreamingOptions = {}
): Promise<AbortController> {
  const controller = new AbortController();
  
  // Prepare form data
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mission_id', missionId);
  formData.append('frame_interval', String(options.frameInterval ?? 0.5));
  formData.append('max_frames', String(options.maxFrames ?? 30));
  formData.append('sensitivity', options.sensitivity ?? 'medium');
  formData.append('analysis_quality', options.analysisQuality ?? 'balanced');
  formData.append('analysis_mode', options.analysisMode ?? 'general');
  formData.append('enable_anomaly_detection', String(options.enableAnomalyDetection ?? false));
  
  try {
    // Use fetch with streaming
    const response = await fetch(`${API_BASE_URL}/analyze/video/stream`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
      credentials: 'include',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      callbacks.onError?.(errorData.detail || 'Streaming failed');
      return controller;
    }
    
    // Get the reader for the response body
    const reader = response.body?.getReader();
    if (!reader) {
      callbacks.onError?.('No response body');
      return controller;
    }
    
    const decoder = new TextDecoder();
    let buffer = '';
    
    // Read the stream
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        break;
      }
      
      // Decode the chunk
      buffer += decoder.decode(value, { stream: true });
      
      // Process complete events (each event ends with \n\n)
      const events = buffer.split('\n\n');
      buffer = events.pop() || ''; // Keep incomplete event in buffer
      
      for (const eventStr of events) {
        if (!eventStr.trim()) continue;
        
        // Extract data from SSE format
        const dataMatch = eventStr.match(/^data: (.+)$/m);
        if (!dataMatch) continue;
        
        try {
          const event: StreamEvent = JSON.parse(dataMatch[1]);
          
          switch (event.type) {
            case 'metadata':
              callbacks.onMetadata?.(event);
              break;
            case 'frame_count':
              callbacks.onFrameCount?.(event);
              break;
            case 'frame':
              callbacks.onFrame?.(event);
              callbacks.onProgress?.(
                event.progress_percent,
                event.frame_index,
                event.total_frames
              );
              break;
            case 'frame_error':
              callbacks.onFrameError?.(event);
              break;
            case 'summary':
              callbacks.onSummary?.(event);
              break;
            case 'complete':
              callbacks.onComplete?.(event);
              break;
            case 'error':
              callbacks.onError?.(event.error);
              break;
          }
        } catch (parseError) {
          console.error('Failed to parse SSE event:', parseError, eventStr);
        }
      }
    }
    
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.log('Stream aborted by user');
    } else {
      callbacks.onError?.(error instanceof Error ? error.message : 'Stream failed');
    }
  }
  
  return controller;
}

/**
 * Check if streaming is available
 */
export async function checkStreamingStatus(): Promise<{
  enabled: boolean;
  supportedEvents: string[];
  defaultSettings: StreamingOptions;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/analyze/video/stream/status`, { credentials: 'include' });
    if (!response.ok) {
      return { enabled: false, supportedEvents: [], defaultSettings: {} };
    }
    const data = await response.json();
    return {
      enabled: data.streaming_enabled,
      supportedEvents: data.supported_events,
      defaultSettings: {
        frameInterval: data.default_settings?.frame_interval,
        maxFrames: data.default_settings?.max_frames,
        sensitivity: data.default_settings?.sensitivity,
        analysisQuality: data.default_settings?.analysis_quality,
      }
    };
  } catch {
    return { enabled: false, supportedEvents: [], defaultSettings: {} };
  }
}

export default {
  streamVideoAnalysis,
  checkStreamingStatus,
};
