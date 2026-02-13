/**
 * Image/Video Analysis Component
 * Comprehensive scene analysis with automatic method selection
 * Detects objects, classifies scenes, and provides high-confidence counts
 * 
 * Updated v3.0: Generalized analysis with survey/CCTV modes and anomaly detection
 * Updated v3.1: Added streaming video analysis for real-time progressive results
 */
import React, { useRef, useState, useCallback } from 'react';
import {
  ScanIcon,
  UploadIcon,
  ImageIcon,
  SpinnerIcon,
  SearchIcon,
  ChartIcon,
  FileTextIcon,
  PawPrintIcon,
  UserIcon,
  TreeIcon,
  DropletIcon,
  SunIcon,
  MountainIcon,
  MapPinIcon,
  LeafIcon,
  BotIcon,
  CpuIcon,
  ZapIcon,
  TargetIcon,
  VideoIcon,
  PlayIcon,
  StopIcon,
} from './icons/Icons';
import FullPageLoader from './FullPageLoader';
import ImageViewer from './ImageViewer';
import type { AnalysisMode, DetectedObjects, DetectedAnomaly } from '../types/analysis';
import { getFriendlyName, groupDetections, formatTimeOfDay, generateObjectSummary } from '../utils/nameMapper';
import { 
  streamVideoAnalysis, 
  type FrameResult, 
  type VideoMetadataEvent, 
  type FrameCountEvent,
  type FrameEvent,
  type SummaryEvent,
  type CompleteEvent,
} from '../services/streamingService';

interface HighConfidenceCounts {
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

interface Detection {
  id: string;
  // New generalized fields
  scene_overview?: string;
  time_of_day?: string;
  lighting_conditions?: string;
  scene_explanation?: string;
  detected_objects?: DetectedObjects;
  anomalies_detected?: DetectedAnomaly[];
  // Existing fields
  scene_brief: string;
  scene_classification: string;
  scene_summary: string;
  high_confidence_counts: HighConfidenceCounts;
  primary_objects: {
    animals?: Array<{species: string; count: number; behavior: string}>;
    trees?: {
      total_count: number;
      types: Array<{tree_type: string; count: number}>;
      density: string;
    };
    objects?: Array<{name: string; category: string; count: number}>;
    people?: Array<{count: number; activity: string}>;
    text_detected?: Array<{text: string; type: string}>;
    infrastructure?: Array<{type: string; count: number; condition?: string}>;
  };
  environment: {
    scene_type?: string;
    location_type?: string;
    water_bodies?: Array<{type: string; size: string; condition: string}>;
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
  bounding_boxes?: any[];
  detected_categories?: string[];
  objects_count?: number;
  analysis_method?: string;
  analysis_mode?: AnalysisMode;
  decision_method?: string;
  image_complexity?: number;
}

interface AnalysisResponse {
  success: boolean;
  detection?: any;
  detections?: any[];
  analysis_method?: string;
  decision_factors?: {
    image_size?: number;
    complexity?: number;
    scene_type?: string;
    estimated_objects?: number;
  };
  message?: string;
  // Image annotations
  images?: {
    original?: string;
    annotated?: string;
  };
  // Video-specific fields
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
    animals?: Array<{species: string; count: number; behaviors: string[]}>;
    people?: Array<{count: number; activities: string[]}>;
    objects?: Array<{name: string; category: string; count: number}>;
    trees?: {total_count: number; types: any[]; density: string};
  };
}

interface FrameImages {
  original?: string;
  annotated?: string;
  thumbnail?: string;
}

interface FrameDetection extends Detection {
  frame_timestamp?: number;
  frame_timestamp_formatted?: string;
  extraction_index?: number;
  is_key_frame?: boolean;
  images?: FrameImages;
}

// Helper function to format scene classification for display
const formatSceneClassification = (classification: string): string => {
  const labels: Record<string, string> = {
    'urban_city': 'Urban City',
    'suburban': 'Suburban',
    'rural_countryside': 'Rural / Countryside',
    'forest_woodland': 'Forest / Woodland',
    'coastal_beach': 'Coastal / Beach',
    'coastal_harbor': 'Coastal Harbor',
    'wetland_mangrove': 'Wetland / Mangrove',
    'water_body': 'Water Body',
    'ocean_sea': 'Ocean / Sea',
    'mountain_highland': 'Mountain / Highland',
    'desert_arid': 'Desert / Arid',
    'agricultural': 'Agricultural',
    'industrial': 'Industrial',
    'infrastructure': 'Infrastructure',
    'religious_cultural': 'Religious / Cultural',
    'island': 'Island',
    'indoor': 'Indoor',
    'mixed_other': 'Mixed / Other',
  };
  return labels[classification] || classification.replace(/_/g, ' ');
};

interface VideoAnalysisResult {
  videoMetadata: AnalysisResponse['video_metadata'];
  analysisSummary: AnalysisResponse['analysis_summary'];
  videoSummary: AnalysisResponse['video_summary'];
  aggregatedObjects: AnalysisResponse['aggregated_objects'];
  frameDetections: FrameDetection[];
}

const ObjectDetector: React.FC = () => {
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasFirstResult, setHasFirstResult] = useState(false); // Hide loader after first frame/result
  const [detection, setDetection] = useState<Detection | null>(null);
  const [analysisInfo, setAnalysisInfo] = useState<{ method?: string; factors?: any } | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // NEW: Analysis mode and anomaly detection
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('general');
  const [enableAnomalyDetection, setEnableAnomalyDetection] = useState<boolean>(false);
  
  // Video-specific state
  const [videoResult, setVideoResult] = useState<VideoAnalysisResult | null>(null);
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number>(0);
  
  // Annotated image state
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [showAnnotated, setShowAnnotated] = useState<boolean>(true);
  
  // Streaming state
  const [useStreaming, setUseStreaming] = useState<boolean>(true);
  const [streamingProgress, setStreamingProgress] = useState<number>(0);
  const [streamingStatus, setStreamingStatus] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const streamControllerRef = useRef<AbortController | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDetection(null);
    setAnalysisInfo(null);
    setError(null);
    setStreamingProgress(0);
    setStreamingStatus('');
  };

  // Stop streaming analysis
  const handleStopStreaming = useCallback(() => {
    if (streamControllerRef.current) {
      streamControllerRef.current.abort();
      streamControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingStatus('Stopped');
  }, []);

  // Streaming video analysis handler
  const handleStreamingAnalyze = useCallback(async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setIsAnalyzing(true);
    setIsStreaming(true);
    setHasFirstResult(false);
    setError(null);
    setVideoResult(null);
    setSelectedFrameIndex(0);
    setStreamingProgress(0);
    setStreamingStatus('Starting analysis...');
    
    // Initialize empty frame detections array for progressive updates
    const frameDetections: FrameDetection[] = [];
    let videoMetadata: VideoAnalysisResult['videoMetadata'] = undefined;
    let analysisSummary: VideoAnalysisResult['analysisSummary'] = undefined;
    let videoSummary: VideoAnalysisResult['videoSummary'] = undefined;
    
    try {
      const controller = await streamVideoAnalysis(
        selectedFile,
        'mission-' + Date.now(),
        {
          onMetadata: (event: VideoMetadataEvent) => {
            console.log('Video metadata:', event);
            setStreamingStatus(`Video: ${event.video_metadata.duration_seconds.toFixed(1)}s @ ${event.video_metadata.resolution}`);
            videoMetadata = event.video_metadata;
          },
          
          onFrameCount: (event: FrameCountEvent) => {
            console.log('Frame count:', event);
            setStreamingStatus(`Analyzing ${event.total_frames} frames...`);
          },
          
          onFrame: (event: FrameEvent) => {
            console.log('Frame result:', event.frame_index + 1);
            setHasFirstResult(true); // Hide loader once first frame arrives
            setStreamingProgress(event.progress_percent);
            setStreamingStatus(`Frame ${event.frame_index + 1}/${event.total_frames} (${event.progress_percent.toFixed(0)}%)`);
            
            // Parse the frame result into our detection format
            const frameResult = event.frame_result;
            const parsedDetection: FrameDetection = {
              id: `frame-${event.frame_index}`,
              scene_overview: frameResult.scene_overview || frameResult.scene_brief || '',
              time_of_day: frameResult.time_of_day || 'unknown',
              lighting_conditions: frameResult.lighting_conditions || 'unknown',
              scene_explanation: frameResult.scene_explanation || frameResult.scene_summary || '',
              detected_objects: frameResult.detected_objects || {},
              anomalies_detected: frameResult.anomalies_detected || [],
              scene_brief: frameResult.scene_brief || frameResult.scene_overview || '',
              scene_classification: frameResult.scene_classification || 'mixed_other',
              scene_summary: frameResult.scene_summary || frameResult.scene_explanation || 'No summary available',
              high_confidence_counts: frameResult.high_confidence_counts || {},
              primary_objects: frameResult.primary_objects || {},
              environment: frameResult.environment || {},
              notable_features: frameResult.notable_features || [],
              ecological_assessment: '',
              confidence: frameResult.confidence || 0.85,
              timestamp: new Date().toISOString(),
              bounding_boxes: frameResult.bounding_boxes || [],
              detected_categories: frameResult.detected_categories || [],
              objects_count: frameResult.objects_count || 0,
              analysis_method: frameResult.analysis_method,
              analysis_mode: analysisMode,
              frame_timestamp: frameResult.frame_timestamp,
              frame_timestamp_formatted: frameResult.frame_timestamp_formatted,
              extraction_index: frameResult.extraction_index,
              is_key_frame: frameResult.is_key_frame,
              images: frameResult.images ? {
                original: frameResult.images.original ? `data:image/jpeg;base64,${frameResult.images.original}` : undefined,
                annotated: frameResult.images.annotated ? `data:image/jpeg;base64,${frameResult.images.annotated}` : undefined,
                thumbnail: frameResult.images.thumbnail ? `data:image/jpeg;base64,${frameResult.images.thumbnail}` : undefined,
              } : undefined,
            };
            
            frameDetections.push(parsedDetection);
            
            // Update video result progressively
            setVideoResult({
              videoMetadata,
              analysisSummary: analysisSummary || {
                frames_analyzed: frameDetections.length,
                unique_frames: frameDetections.length,
                similar_frames_skipped: 0,
                key_frames_analyzed: frameDetections.filter(f => f.is_key_frame).length,
                frame_interval_seconds: 0.5,
                total_objects_detected: frameDetections.reduce((sum, f) => sum + (f.objects_count || 0), 0),
                unique_categories: [],
                primary_analysis_method: frameResult.analysis_method,
                analysis_quality: 'balanced',
                deduplication_enabled: true,
              },
              videoSummary,
              aggregatedObjects: {},
              frameDetections: [...frameDetections],
            });
            
            // Update current detection to the latest frame
            setDetection(parsedDetection);
            setSelectedFrameIndex(frameDetections.length - 1);
          },
          
          onSummary: (event: SummaryEvent) => {
            console.log('Analysis summary:', event);
            analysisSummary = event.analysis_summary;
            videoSummary = event.video_summary;
            setStreamingStatus('Generating summary...');
            
            // Final update with complete summary
            setVideoResult({
              videoMetadata,
              analysisSummary: event.analysis_summary,
              videoSummary: event.video_summary,
              aggregatedObjects: {},
              frameDetections: [...frameDetections],
            });
            
            setAnalysisInfo({
              method: event.analysis_summary?.primary_analysis_method,
              factors: {
                frames_analyzed: event.analysis_summary?.frames_analyzed,
                total_objects: event.analysis_summary?.total_objects_detected,
              }
            });
          },
          
          onComplete: (event: CompleteEvent) => {
            console.log('Analysis complete:', event);
            setStreamingStatus('Complete!');
            setStreamingProgress(100);
            setIsStreaming(false);
            setIsAnalyzing(false);
            
            // Select first frame for display
            if (frameDetections.length > 0) {
              setSelectedFrameIndex(0);
              setDetection(frameDetections[0]);
            }
          },
          
          onError: (errorMsg: string) => {
            console.error('Stream error:', errorMsg);
            setError(errorMsg);
            setIsStreaming(false);
            setIsAnalyzing(false);
          },
          
          onProgress: (percent: number) => {
            setStreamingProgress(percent);
          },
        },
        {
          frameInterval: 0.5,
          maxFrames: 30,
          sensitivity: 'medium',
          analysisQuality: 'balanced',
          analysisMode: analysisMode,
          enableAnomalyDetection: enableAnomalyDetection,
        }
      );
      
      streamControllerRef.current = controller;
      
    } catch (err: any) {
      setError(err.message || 'Streaming analysis failed');
      console.error('Streaming error:', err);
      setIsStreaming(false);
      setIsAnalyzing(false);
    }
  }, [selectedFile, analysisMode, enableAnomalyDetection]);

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    // Use streaming for video if enabled
    if (mode === 'VIDEO' && useStreaming) {
      handleStreamingAnalyze();
      return;
    }

    setIsAnalyzing(true);
    setHasFirstResult(false);
    setError(null);
    setVideoResult(null);
    setSelectedFrameIndex(0);
    setAnnotatedImage(null);
    setOriginalImage(null);
    setStreamingProgress(0);
    setStreamingStatus('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('mission_id', 'mission-' + Date.now());
      formData.append('sensitivity', 'medium');
      
      // NEW: Add analysis mode and anomaly detection
      formData.append('analysis_mode', analysisMode);
      formData.append('enable_anomaly_detection', enableAnomalyDetection.toString());
      
      // Video-specific parameters - 2 frames per second with balanced quality
      if (mode === 'VIDEO') {
        formData.append('frame_interval', '0.5');  // 2 frames per second
        formData.append('max_frames', '30');
        formData.append('analysis_quality', 'balanced');  // Use smart hybrid analysis
      }

      const endpoint = mode === 'IMAGE' 
        ? 'http://localhost:5001/api/v1/analyze/image'
        : 'http://localhost:5001/api/v1/analyze/video';

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Analysis failed');
      }

      const result: AnalysisResponse = await response.json();
      
      console.log('API Response:', result);
      setHasFirstResult(true); // Hide loader once response arrives
      
      if (mode === 'VIDEO') {
        // Handle video analysis response
        const frameDetections = (result.detections || []).map((det: any) => 
          parseDetection(det, result.analysis_summary?.primary_analysis_method)
        );
        
        setVideoResult({
          videoMetadata: result.video_metadata,
          analysisSummary: result.analysis_summary,
          videoSummary: result.video_summary,
          aggregatedObjects: result.aggregated_objects,
          frameDetections,
        });
        
        // Set first frame detection for display
        if (frameDetections.length > 0) {
          setDetection(frameDetections[0]);
        }
        
        setAnalysisInfo({
          method: result.analysis_summary?.primary_analysis_method,
          factors: {
            frames_analyzed: result.analysis_summary?.frames_analyzed,
            total_objects: result.analysis_summary?.total_objects_detected,
          }
        });
      } else {
        // Handle image analysis response
        setAnalysisInfo({
          method: result.analysis_method,
          factors: result.decision_factors
        });
        
        if (result.detection) {
          setDetection(parseDetection(result.detection, result.analysis_method));
        }
        
        // Store annotated images
        if (result.images) {
          if (result.images.annotated) {
            setAnnotatedImage(`data:image/jpeg;base64,${result.images.annotated}`);
          }
          if (result.images.original) {
            setOriginalImage(`data:image/jpeg;base64,${result.images.original}`);
          }
        }
      }

    } catch (err: any) {
      setError(err.message || 'Analysis failed');
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Calculate fallback confidence from bounding boxes or detected objects
  const calculateFallbackConfidence = (det: any): number => {
    // Try to get average confidence from bounding boxes
    if (det.bounding_boxes && det.bounding_boxes.length > 0) {
      const avgConfidence = det.bounding_boxes.reduce(
        (sum: number, box: any) => sum + (box.confidence || 0), 0
      ) / det.bounding_boxes.length;
      if (avgConfidence > 0) return avgConfidence;
    }
    
    // Try to get average confidence from detected objects
    if (det.detected_objects && Object.keys(det.detected_objects).length > 0) {
      const values = Object.values(det.detected_objects) as any[];
      const confidences = values.filter(v => v && v.confidence).map(v => v.confidence);
      if (confidences.length > 0) {
        return confidences.reduce((sum, c) => sum + c, 0) / confidences.length;
      }
    }
    
    // Default fallback
    return 0.85;
  };

  const parseDetection = (det: any, method?: string): FrameDetection => ({
    id: det.id || Date.now().toString(),
    // New generalized fields
    scene_overview: det.scene_overview || det.scene_brief || '',
    time_of_day: det.time_of_day || det.environment?.time_of_day || 'unknown',
    lighting_conditions: det.lighting_conditions || 'unknown',
    scene_explanation: det.scene_explanation || det.scene_summary || '',
    detected_objects: det.detected_objects || {},
    anomalies_detected: det.anomalies_detected || [],
    // Existing fields
    scene_brief: det.scene_brief || det.scene_overview || '',
    scene_classification: det.scene_classification || 'mixed_other',
    scene_summary: det.description || det.scene_summary || det.scene_explanation || 'No summary available',
    high_confidence_counts: det.high_confidence_counts || {},
    primary_objects: det.primary_objects || {
      animals: det.species && det.species !== 'None' ? [{
        species: det.species,
        count: det.count || 0,
        behavior: det.behavior || ''
      }] : [],
      trees: { total_count: 0, types: [], density: 'unknown' },
      objects: [],
      people: [],
      text_detected: [],
      infrastructure: []
    },
    environment: det.environment || {},
    notable_features: det.notable_features || [],
    ecological_assessment: det.ecological_assessment || '',
    confidence: det.confidence || calculateFallbackConfidence(det),
    timestamp: det.timestamp || new Date().toISOString(),
    bounding_boxes: det.bounding_boxes || [],
    detected_categories: det.detected_categories || [],
    objects_count: det.objects_count || 0,
    analysis_method: det.analysis_mode || det.decision_method || method,
    analysis_mode: det.analysis_mode || analysisMode,
    decision_method: det.decision_method,
    image_complexity: det.image_complexity,
    // Frame-specific fields
    frame_timestamp: det.frame_timestamp,
    frame_timestamp_formatted: det.frame_timestamp_formatted,
    extraction_index: det.extraction_index,
    is_key_frame: det.is_key_frame,
    images: det.images ? {
      original: det.images.original ? `data:image/jpeg;base64,${det.images.original}` : undefined,
      annotated: det.images.annotated ? `data:image/jpeg;base64,${det.images.annotated}` : undefined,
      thumbnail: det.images.thumbnail ? `data:image/jpeg;base64,${det.images.thumbnail}` : undefined,
    } : undefined,
  });

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setDetection(null);
    setAnalysisInfo(null);
    setError(null);
    setVideoResult(null);
    setSelectedFrameIndex(0);
    setAnnotatedImage(null);
    setOriginalImage(null);
    setShowAnnotated(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const handleFrameSelect = (index: number) => {
    if (videoResult?.frameDetections && videoResult.frameDetections[index]) {
      setSelectedFrameIndex(index);
      setDetection(videoResult.frameDetections[index]);
    }
  };

  const getMethodIcon = (method?: string) => {
    switch (method) {
      case 'llm':
        return <BotIcon size={14} />;
      case 'ml':
        return <CpuIcon size={14} />;
      case 'hybrid':
        return <ZapIcon size={14} />;
      default:
        return <ZapIcon size={14} />;
    }
  };

  const getMethodLabel = (method?: string) => {
    switch (method) {
      case 'llm':
        return 'Vision AI';
      case 'ml':
        return 'ML Detection';
      case 'hybrid':
        return 'Hybrid (ML+AI)';
      default:
        return 'Auto';
    }
  };

  const getMethodColor = (method?: string) => {
    switch (method) {
      case 'llm':
        return 'bg-blue-600';
      case 'ml':
        return 'bg-purple-600';
      case 'hybrid':
        return 'bg-gradient-to-r from-blue-600 to-purple-600';
      default:
        return 'bg-emerald-600';
    }
  };

  return (
    <div className="w-[92%] mx-auto">
      {/* Full Page Loader - Hidden once the first result/frame arrives */}
      <FullPageLoader
        isVisible={isAnalyzing && !hasFirstResult}
        title={mode === 'VIDEO' ? 'Analyzing Video...' : 'Analyzing Image...'}
        subtitle={mode === 'VIDEO' 
          ? 'Extracting frames and performing comprehensive scene analysis.'
          : 'AI is analyzing your image - detecting objects, scene type, and environment.'
        }
        mode={mode === 'VIDEO' ? 'video' : 'image'}
      />

      {/* Header */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white shadow-lg">
                <ScanIcon size={26} />
              </div>
              Image/Video Analysis
            </h2>
            <p className="text-gray-400">Comprehensive scene analysis - trees, animals, buildings, water, terrain, and more with confidence counts</p>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-gray-800/50 rounded-lg px-4 py-2">
            <ZapIcon size={16} className="text-emerald-400" />
            <span className="text-sm text-gray-300">Smart Analysis: Auto-detects scene type and objects</span>
          </div>
        </div>
      </div>

      {/* Main Content - Fixed Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Upload & Preview */}
        <div className="space-y-4">
          {/* Controls Panel */}
          <div className="glass-panel rounded-xl p-5">
            {/* Mode Toggle */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Upload Media</h3>
              <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
                <button
                  onClick={() => setMode('IMAGE')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all cursor-pointer ${
                    mode === 'IMAGE' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  IMAGE
                </button>
                <button
                  onClick={() => setMode('VIDEO')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all cursor-pointer ${
                    mode === 'VIDEO' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  VIDEO
                </button>
              </div>
            </div>

            {/* TODO: Temporarily hidden - Analysis Mode & Smart Analysis Engine
                   To restore: remove the {false && ( ... )} wrapper below */}
            {false && (
            <>
            {/* Analysis Mode Selector */}
            <div className="mb-4 bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/30 rounded-lg p-4">
              <h4 className="text-sm font-bold text-blue-400 mb-3">Analysis Mode</h4>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[
                  { id: 'general', label: 'General', desc: 'All objects' },
                  { id: 'survey', label: 'Survey', desc: 'Infrastructure' },
                  { id: 'cctv', label: 'CCTV', desc: 'Security' },
                  { id: 'environmental', label: 'Environmental', desc: 'Ecology' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setAnalysisMode(m.id as AnalysisMode)}
                    className={`p-2 rounded-lg text-left transition-all cursor-pointer ${
                      analysisMode === m.id
                        ? 'bg-blue-600/40 border-2 border-blue-400'
                        : 'bg-gray-800/50 border border-gray-700 hover:border-blue-500/50'
                    }`}
                  >
                    <div className="text-sm font-medium text-white">{m.label}</div>
                    <div className="text-xs text-gray-400">{m.desc}</div>
                  </button>
                ))}
              </div>
              
              {/* Anomaly Detection Toggle */}
              <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-2">
                <div>
                  <span className="text-sm text-white">Anomaly Detection</span>
                  <p className="text-xs text-gray-400">Detect unusual patterns</p>
                </div>
                <button
                  onClick={() => setEnableAnomalyDetection(!enableAnomalyDetection)}
                  className={`w-12 h-6 rounded-full transition-all cursor-pointer ${
                    enableAnomalyDetection ? 'bg-emerald-600' : 'bg-gray-600'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-all ${
                    enableAnomalyDetection ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>
              
              {/* Streaming Toggle - Only for VIDEO mode */}
              {mode === 'VIDEO' && (
                <div className="flex items-center justify-between bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30 rounded-lg p-2 mt-2">
                  <div>
                    <span className="text-sm text-white flex items-center gap-1">
                      <PlayIcon size={14} className="text-cyan-400" />
                      Streaming Analysis
                    </span>
                    <p className="text-xs text-gray-400">See results as frames complete</p>
                  </div>
                  <button
                    onClick={() => setUseStreaming(!useStreaming)}
                    className={`w-12 h-6 rounded-full transition-all cursor-pointer ${
                      useStreaming ? 'bg-cyan-600' : 'bg-gray-600'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-all ${
                      useStreaming ? 'translate-x-6' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              )}
            </div>

            {/* Smart Analysis Info Box */}
            <div className="mb-4 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/30 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/30 flex items-center justify-center">
                  <ZapIcon size={16} className="text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-emerald-400">Smart Analysis Engine</h4>
                  <p className="text-xs text-gray-400">Automatically selects the best analysis method</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <CpuIcon size={14} className="mx-auto mb-1 text-purple-400" />
                  <span className="text-xs text-gray-400">ML</span>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <BotIcon size={14} className="mx-auto mb-1 text-blue-400" />
                  <span className="text-xs text-gray-400">Vision AI</span>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <ZapIcon size={14} className="mx-auto mb-1 text-emerald-400" />
                  <span className="text-xs text-gray-400">Hybrid</span>
                </div>
              </div>
            </div>
            </>
            )}

            {/* File Upload Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept={mode === 'IMAGE' ? 'image/*' : 'video/*'}
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <UploadIcon size={20} />
              Upload {mode === 'IMAGE' ? 'Image' : 'Video'}
            </button>

            {/* Clear Button */}
            {selectedFile && (
              <button
                onClick={clearSelection}
                className="w-full mt-2 bg-gray-700 hover:bg-gray-600 text-gray-300 font-medium py-2 px-4 rounded-lg transition-all text-sm cursor-pointer"
              >
                Clear Selection
              </button>
            )}
          </div>

          {/* Fixed Preview Panel */}
          <div className="glass-panel rounded-xl p-4">
            <div className="text-sm font-medium text-gray-400 mb-3 flex items-center justify-between">
              <span>
                {annotatedImage || (mode === 'VIDEO' && videoResult) ? 'Analysis Result' : 'Preview'}
              </span>
              <div className="flex items-center gap-2">
                {selectedFile && (
                  <span className="text-xs text-emerald-400">{selectedFile.name}</span>
                )}
                {/* Toggle for annotated vs original image */}
                {(annotatedImage || (mode === 'VIDEO' && videoResult?.frameDetections[selectedFrameIndex]?.images?.annotated)) && (
                  <div className="flex bg-gray-800 rounded-lg p-0.5 gap-0.5">
                    <button
                      onClick={() => setShowAnnotated(true)}
                      className={`px-2 py-1 rounded text-xs font-medium transition-all cursor-pointer ${
                        showAnnotated ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Annotated
                    </button>
                    <button
                      onClick={() => setShowAnnotated(false)}
                      className={`px-2 py-1 rounded text-xs font-medium transition-all cursor-pointer ${
                        !showAnnotated ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Original
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Fixed Height Preview Container */}
            <div 
              className="relative bg-gray-900 rounded-lg overflow-hidden"
              style={{ height: '400px' }}
            >
              {/* Image Analysis - Show annotated or original with pan/zoom */}
              {mode === 'IMAGE' && (annotatedImage || originalImage) && (
                <ImageViewer 
                  src={showAnnotated && annotatedImage ? annotatedImage : (originalImage || previewUrl || '')} 
                  alt="Analysis Result" 
                  className="w-full h-full"
                  showControls={true}
                  minZoom={0.5}
                  maxZoom={5}
                />
              )}
              {/* Image Analysis - Show preview if no annotated image yet (no pan/zoom needed) */}
              {mode === 'IMAGE' && !annotatedImage && !originalImage && previewUrl && (
                <div className="w-full h-full flex items-center justify-center">
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              )}
              {/* Video Analysis - Show frame with pan/zoom */}
              {mode === 'VIDEO' && videoResult?.frameDetections[selectedFrameIndex]?.images && (
                <ImageViewer 
                  src={
                    showAnnotated && videoResult.frameDetections[selectedFrameIndex].images?.annotated 
                      ? videoResult.frameDetections[selectedFrameIndex].images!.annotated 
                      : videoResult.frameDetections[selectedFrameIndex].images?.original || ''
                  } 
                  alt={`Frame ${selectedFrameIndex + 1}`} 
                  className="w-full h-full"
                  showControls={true}
                  minZoom={0.5}
                  maxZoom={5}
                />
              )}
              {/* Video - Show video player before analysis */}
              {mode === 'VIDEO' && !videoResult && previewUrl && (
                <div className="w-full h-full flex items-center justify-center">
                  <video 
                    ref={videoRef} 
                    src={previewUrl} 
                    controls 
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              )}
              {!previewUrl && (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 p-8">
                  <div className="mx-auto mb-4 opacity-50 w-16 h-16 flex items-center justify-center">
                    <ImageIcon size={64} className="text-gray-600" />
                  </div>
                  <p className="text-sm">Upload {mode === 'IMAGE' ? 'an image' : 'a video'}</p>
                  <p className="text-xs text-gray-600 mt-1">Supported: {mode === 'IMAGE' ? 'JPG, PNG, WebP' : 'MP4, MOV, WebM'}</p>
                </div>
              )}
              
              {/* Overlay badge showing if annotated */}
              {((mode === 'IMAGE' && annotatedImage) || (mode === 'VIDEO' && videoResult?.frameDetections[selectedFrameIndex]?.images?.annotated)) && showAnnotated && (
                <div className="absolute top-2 right-2 bg-emerald-600/90 text-white text-xs font-bold px-2 py-1 rounded flex items-center gap-1 z-10 pointer-events-none">
                  <TargetIcon size={12} />
                  Objects Marked
                </div>
              )}
            </div>

            {/* Streaming Progress Bar */}
            {isStreaming && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-cyan-400 flex items-center gap-2">
                    <PlayIcon size={14} />
                    {streamingStatus || 'Streaming...'}
                  </span>
                  <span className="text-white font-bold">{streamingProgress.toFixed(0)}%</span>
                </div>
                <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300 ease-out"
                    style={{ width: `${streamingProgress}%` }}
                  />
                </div>
                <div className="text-xs text-gray-400 text-center">
                  Frames are displayed as they complete
                </div>
              </div>
            )}

            {/* Analyze / Stop Button */}
            <div className="flex gap-2 mt-4">
              <button
                onClick={isStreaming ? handleStopStreaming : handleAnalyze}
                disabled={!selectedFile && !isStreaming}
                className={`flex-1 py-3 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all cursor-pointer ${
                  isStreaming
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : isAnalyzing
                    ? 'bg-emerald-800 text-emerald-200 cursor-wait'
                    : !selectedFile
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                }`}
              >
                {isStreaming ? (
                  <>
                    <StopIcon size={20} />
                    Stop
                  </>
                ) : isAnalyzing ? (
                  <>
                    <SpinnerIcon size={20} />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <SearchIcon size={20} />
                    {mode === 'VIDEO' && useStreaming ? 'Stream Analyze' : 'Analyze'}
                  </>
                )}
              </button>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mt-4 p-3 bg-red-900/30 border border-red-500 rounded-lg text-red-200 text-sm">
                <p className="font-medium">Error:</p>
                <p>{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Results */}
        <div className="space-y-4">
          {/* Results Header */}
          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ChartIcon size={24} className="text-emerald-400" />
                  {mode === 'VIDEO' && videoResult ? 'Video Analysis Results' : 'Analysis Results'}
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  {mode === 'VIDEO' && videoResult 
                    ? `${videoResult.analysisSummary?.frames_analyzed || 0} frames analyzed${videoResult.analysisSummary?.similar_frames_skipped ? ` (${videoResult.analysisSummary.similar_frames_skipped} similar skipped)` : ''} - ${videoResult.analysisSummary?.total_objects_detected || 0} objects detected`
                    : detection 
                      ? `Analysis complete - ${detection.objects_count || 0} objects identified` 
                      : 'Upload and analyze media to see results'}
                </p>
              </div>
              {/* Analysis Method Badge */}
              {(detection?.analysis_method || videoResult?.analysisSummary?.primary_analysis_method) && (
                <div className={`${getMethodColor(detection?.analysis_method || videoResult?.analysisSummary?.primary_analysis_method)} px-3 py-1.5 rounded-full flex items-center gap-2`}>
                  {getMethodIcon(detection?.analysis_method || videoResult?.analysisSummary?.primary_analysis_method)}
                  <span className="text-xs font-bold text-white">{getMethodLabel(detection?.analysis_method || videoResult?.analysisSummary?.primary_analysis_method)}</span>
                </div>
              )}
            </div>
            
            {/* Video Metadata */}
            {mode === 'VIDEO' && videoResult?.videoMetadata && (
              <div className="mt-3 pt-3 border-t border-gray-700/50 grid grid-cols-4 gap-2 text-xs">
                <div className="text-center">
                  <span className="text-gray-500">Duration</span>
                  <div className="text-white font-medium">{videoResult.videoMetadata.duration_seconds.toFixed(1)}s</div>
                </div>
                <div className="text-center">
                  <span className="text-gray-500">FPS</span>
                  <div className="text-white font-medium">{videoResult.videoMetadata.fps.toFixed(0)}</div>
                </div>
                <div className="text-center">
                  <span className="text-gray-500">Resolution</span>
                  <div className="text-white font-medium">{videoResult.videoMetadata.resolution}</div>
                </div>
                <div className="text-center">
                  <span className="text-gray-500">Frames</span>
                  <div className="text-white font-medium">
                    {videoResult.analysisSummary?.frames_analyzed || 0}
                    {videoResult.analysisSummary?.similar_frames_skipped ? (
                      <span className="text-emerald-400 text-[10px] ml-1">
                        (+{videoResult.analysisSummary.similar_frames_skipped} skipped)
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
            
            {/* Image Decision Factors */}
            {mode === 'IMAGE' && (analysisInfo?.factors || detection) && (
              <div className="mt-3 pt-3 border-t border-gray-700/50 grid grid-cols-3 gap-2 text-xs">
                {analysisInfo?.factors?.complexity !== undefined && (
                  <div className="text-center">
                    <span className="text-gray-500">Complexity</span>
                    <div className="text-white font-medium">{(analysisInfo.factors.complexity * 100).toFixed(0)}%</div>
                  </div>
                )}
                {(detection?.scene_classification || analysisInfo?.factors?.scene_type) && (
                  <div className="text-center">
                    <span className="text-gray-500">Scene</span>
                    <div className="text-white font-medium capitalize">
                      {(detection?.scene_classification || analysisInfo?.factors?.scene_type || '').replace(/_/g, ' ')}
                    </div>
                  </div>
                )}
                {/* Show total detected objects count */}
                {detection && (
                  <div className="text-center">
                    <span className="text-gray-500">Objects</span>
                    <div className="text-white font-medium">
                      {detection.objects_count || detection.bounding_boxes?.length || 0}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Video Summary Card */}
          {mode === 'VIDEO' && videoResult?.videoSummary && (
            <div className="glass-panel rounded-xl p-4">
              <h4 className="text-md font-bold text-white mb-3 flex items-center gap-2">
                <FileTextIcon size={18} className="text-emerald-400" />
                Video Summary
              </h4>
              <p className="text-sm text-gray-300 leading-relaxed mb-3">
                {videoResult.videoSummary.overall_description}
              </p>
              
              {/* Key Observations */}
              {videoResult.videoSummary.key_observations.length > 0 && (
                <div className="bg-gray-800/50 rounded-lg p-3 mb-3">
                  <div className="text-xs font-bold text-gray-400 mb-2">Key Observations</div>
                  <div className="flex flex-wrap gap-2">
                    {videoResult.videoSummary.key_observations.map((obs, idx) => (
                      <span key={idx} className="px-2 py-1 bg-emerald-900/40 border border-emerald-500/30 rounded text-xs text-emerald-300">
                        {obs}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Categories */}
              {videoResult.analysisSummary?.unique_categories && videoResult.analysisSummary.unique_categories.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {videoResult.analysisSummary.unique_categories.map((cat, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-blue-900/30 border border-blue-500/30 rounded-full text-xs text-blue-300 capitalize">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {/* Frame Selector for Video with Thumbnails */}
          {mode === 'VIDEO' && videoResult?.frameDetections && videoResult.frameDetections.length > 1 && (
            <div className="glass-panel rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <VideoIcon size={16} className="text-emerald-400" />
                  Frame Results
                  <span className="text-xs font-normal text-gray-400">
                    ({videoResult.analysisSummary?.key_frames_analyzed || 0} AI-analyzed)
                  </span>
                </h4>
                <span className="text-xs text-gray-400">
                  Frame {selectedFrameIndex + 1} of {videoResult.frameDetections.length}
                  {videoResult.frameDetections[selectedFrameIndex]?.frame_timestamp_formatted && (
                    <span className="ml-2 text-emerald-400">
                      @ {videoResult.frameDetections[selectedFrameIndex].frame_timestamp_formatted}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                {videoResult.frameDetections.map((frame, idx) => {
                  const isKeyFrame = frame.is_key_frame === true;
                  const isSelected = idx === selectedFrameIndex;
                  const hasThumbnail = !!frame.images?.thumbnail;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleFrameSelect(idx)}
                      className={`flex-shrink-0 rounded-lg overflow-hidden transition-all cursor-pointer relative ${
                        hasThumbnail ? 'w-20 h-16' : 'min-w-[48px] px-2 py-2'
                      } ${
                        isSelected
                          ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-gray-900'
                          : isKeyFrame
                            ? 'ring-1 ring-blue-500/50'
                            : ''
                      }`}
                    >
                      {/* Show thumbnail if available */}
                      {hasThumbnail ? (
                        <>
                          <img 
                            src={frame.images!.thumbnail} 
                            alt={`Frame ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {/* Overlay with frame info */}
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-1 py-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-white font-bold">{idx + 1}</span>
                              <span className="text-gray-300">{frame.frame_timestamp?.toFixed(1)}s</span>
                            </div>
                          </div>
                          {/* Key frame indicator */}
                          {isKeyFrame && (
                            <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-[8px] text-white font-bold">AI</span>
                            </div>
                          )}
                          {/* Detection count badge */}
                          {(frame.objects_count || 0) > 0 && (
                            <div className="absolute top-0.5 left-0.5 bg-emerald-600/90 text-white text-[8px] font-bold px-1 rounded">
                              {frame.objects_count}
                            </div>
                          )}
                        </>
                      ) : (
                        /* Fallback to text if no thumbnail */
                        <div className="flex flex-col items-center justify-center bg-gray-800 h-full">
                          {isKeyFrame && !isSelected && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-400 rounded-full"></span>
                          )}
                          <span className="font-bold text-white">{idx + 1}</span>
                          {frame.frame_timestamp !== undefined && (
                            <span className="text-[10px] text-gray-400">
                              {frame.frame_timestamp.toFixed(1)}s
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                  AI-analyzed
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-gray-600 rounded-full"></span>
                  ML-only
                </span>
              </div>
            </div>
          )}

          {/* Results Content - Scrollable */}
          <div 
            className="glass-panel rounded-xl p-5 overflow-y-auto scrollbar-thin"
            style={{ maxHeight: 'calc(100vh - 400px)', minHeight: '400px' }}
          >
            {!detection ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
                <FileTextIcon size={64} className="mb-4 opacity-40" />
                <p className="text-sm">No results yet</p>
                <p className="text-xs text-gray-600 mt-1">Results will appear here after analysis</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Scene Overview - Most Prominent */}
                {(detection.scene_overview || detection.scene_brief) && (
                  <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/50 rounded-lg p-4">
                    <h4 className="text-lg font-bold text-blue-400 mb-2 flex items-center gap-2">
                      <FileTextIcon size={18} />
                      Scene Overview
                    </h4>
                    <p className="text-white text-base leading-relaxed">
                      {detection.scene_overview || detection.scene_brief}
                    </p>
                    
                    {/* Time of Day and Lighting */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detection.scene_classification && (
                        <span className="px-3 py-1 bg-purple-600/50 border border-purple-400/50 rounded-full text-sm text-purple-200">
                          {formatSceneClassification(detection.scene_classification)}
                        </span>
                      )}
                      {detection.time_of_day && detection.time_of_day !== 'unknown' && (
                        <span className="px-3 py-1 bg-orange-600/50 border border-orange-400/50 rounded-full text-sm text-orange-200 flex items-center gap-1">
                          <SunIcon size={14} />
                          {formatTimeOfDay(detection.time_of_day)}
                        </span>
                      )}
                      {detection.lighting_conditions && detection.lighting_conditions !== 'unknown' && (
                        <span className="px-3 py-1 bg-yellow-600/40 border border-yellow-400/40 rounded-full text-sm text-yellow-200">
                          {detection.lighting_conditions.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Detected Anomalies Alert (if any) */}
                {detection.anomalies_detected && detection.anomalies_detected.length > 0 && (
                  <div className="bg-gradient-to-r from-red-900/40 to-orange-900/40 border border-red-500/50 rounded-lg p-4">
                    <h4 className="text-lg font-bold text-red-400 mb-3 flex items-center gap-2">
                      <TargetIcon size={18} />
                      Anomalies Detected ({detection.anomalies_detected.length})
                    </h4>
                    <div className="space-y-2">
                      {detection.anomalies_detected.map((anomaly, idx) => (
                        <div 
                          key={idx} 
                          className={`rounded-lg p-3 ${
                            anomaly.severity === 'critical' ? 'bg-red-900/50 border border-red-500' :
                            anomaly.severity === 'high' ? 'bg-orange-900/50 border border-orange-500' :
                            anomaly.severity === 'medium' ? 'bg-yellow-900/50 border border-yellow-500' :
                            'bg-blue-900/50 border border-blue-500'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-bold text-white capitalize">
                              {anomaly.type.replace(/_/g, ' ')}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                              anomaly.severity === 'critical' ? 'bg-red-600 text-white' :
                              anomaly.severity === 'high' ? 'bg-orange-600 text-white' :
                              anomaly.severity === 'medium' ? 'bg-yellow-600 text-black' :
                              'bg-blue-600 text-white'
                            }`}>
                              {anomaly.severity}
                            </span>
                          </div>
                          <p className="text-sm text-gray-300">{anomaly.description}</p>
                          <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                            <span>Location: {anomaly.location}</span>
                            <span>Confidence: {(anomaly.confidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Detected Objects with Counts - Grouped by Category */}
                {detection.detected_objects && Object.keys(detection.detected_objects).length > 0 && (
                  <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-emerald-400 mb-2 flex items-center gap-2">
                      <TargetIcon size={16} />
                      What We Found
                    </h4>
                    {/* Quick Summary */}
                    <p className="text-sm text-gray-300 mb-3">
                      {generateObjectSummary(detection.detected_objects as Record<string, unknown>)}
                    </p>
                    {/* Grouped Display */}
                    <div className="space-y-3">
                      {groupDetections(detection.detected_objects as Record<string, unknown>)
                        .slice(0, 6)
                        .map((group) => (
                          <div key={group.group} className="bg-gray-800/40 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-bold text-white">{group.group}</span>
                              <span className="text-xs bg-emerald-600/50 px-2 py-0.5 rounded-full text-emerald-200">
                                {group.totalCount} total
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {group.items.slice(0, 6).map((item) => (
                                <div key={item.name} className="bg-gray-900/50 rounded px-2 py-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-lg font-bold text-white">{item.count}</span>
                                    <span className="text-[10px] text-emerald-400">
                                      {(item.confidence * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="text-xs text-gray-300 font-medium">
                                    {item.displayName}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                
                {/* Fallback: Show objects from bounding_boxes when detected_objects is empty */}
                {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) && 
                 detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
                  <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-emerald-400 mb-2 flex items-center gap-2">
                      <TargetIcon size={16} />
                      What We Found
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {/* Group bounding boxes by label and count them */}
                      {Object.entries(
                        detection.bounding_boxes.reduce((acc: Record<string, {count: number, confidence: number}>, box: any) => {
                          const label = box.label || 'object';
                          if (!acc[label]) {
                            acc[label] = { count: 0, confidence: box.confidence || 0 };
                          }
                          acc[label].count++;
                          acc[label].confidence = Math.max(acc[label].confidence, box.confidence || 0);
                          return acc;
                        }, {})
                      )
                        .sort(([, a], [, b]) => b.count - a.count)
                        .slice(0, 12)
                        .map(([label, data]) => (
                          <div key={label} className="bg-gray-800/60 rounded-lg p-2">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xl font-bold text-white">{data.count}</span>
                              <span className="text-xs text-emerald-400">
                                {(data.confidence * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div className="text-xs text-gray-300 font-medium">
                              {getFriendlyName(label)}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* High Confidence Counts (Legacy/Fallback) */}
                {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) && 
                 detection.high_confidence_counts && Object.keys(detection.high_confidence_counts).length > 0 && (
                  <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-emerald-400 mb-3 flex items-center gap-2">
                      <TargetIcon size={16} />
                      What We Found
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {Object.entries(detection.high_confidence_counts)
                        .filter(([_, count]) => count && count > 0)
                        .sort(([, a], [, b]) => (b || 0) - (a || 0))
                        .map(([name, count]) => (
                          <div key={name} className="bg-gray-800/60 rounded-lg p-2 text-center">
                            <div className="text-2xl font-bold text-white">{count}</div>
                            <div className="text-xs text-gray-400">{getFriendlyName(name)}</div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Detection Categories - Only show if no detected_objects */}
                {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) &&
                 detection.detected_categories && detection.detected_categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {detection.detected_categories.slice(0, 8).map((cat, idx) => (
                      <span key={idx} className="px-3 py-1 bg-emerald-900/40 border border-emerald-500/40 rounded-full text-xs text-emerald-300">
                        {getFriendlyName(cat)}
                      </span>
                    ))}
                  </div>
                )}

                {/* Scene Explanation / Detailed Analysis */}
                <div className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 border border-gray-700/50 rounded-lg p-4">
                  <h4 className="text-lg font-bold text-gray-300 mb-2">Scene Explanation</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {detection.scene_explanation || detection.scene_summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-400">
                    <span>Confidence: <span className="text-white font-bold">{(detection.confidence * 100).toFixed(0)}%</span></span>
                    <span>Objects: <span className="text-white font-bold">{detection.objects_count || 0}</span></span>
                    {detection.image_complexity !== undefined && (
                      <span>Complexity: <span className="text-white font-bold">{(detection.image_complexity * 100).toFixed(0)}%</span></span>
                    )}
                    {detection.analysis_mode && (
                      <span>Mode: <span className="text-emerald-400 font-bold capitalize">{detection.analysis_mode}</span></span>
                    )}
                  </div>
                </div>

                {/* Detailed Object Information - Only show if primary_objects has meaningful data AND no detected_objects */}
                {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) && 
                 detection.primary_objects && (
                  (detection.primary_objects.animals?.length ?? 0) > 0 || 
                  (detection.primary_objects.people?.length ?? 0) > 0 ||
                  (detection.primary_objects.trees?.total_count ?? 0) > 0
                ) && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3">Object Details</h4>
                    
                    <div className="space-y-3">
                      {/* Animals with behavior info */}
                      {detection.primary_objects?.animals && detection.primary_objects.animals.length > 0 && (
                        <div className="bg-gray-900/50 rounded-lg p-3">
                          <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                            <PawPrintIcon size={16} /> Wildlife
                          </div>
                          {detection.primary_objects.animals.map((animal, idx) => (
                            <div key={idx} className="mb-2 last:mb-0 pl-4 border-l-2 border-emerald-500/30">
                              <div className="text-white font-medium text-sm">{getFriendlyName(animal.species)}</div>
                              <div className="text-xs text-gray-400">
                                Count: {animal.count} {animal.behavior && `• ${animal.behavior}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* People with activity */}
                      {detection.primary_objects?.people && detection.primary_objects.people.length > 0 && (
                        <div className="bg-gray-900/50 rounded-lg p-3">
                          <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                            <UserIcon size={16} /> People
                          </div>
                          {detection.primary_objects.people.map((person, idx) => (
                            <div key={idx} className="text-sm text-gray-300">
                              {person.count} {person.count === 1 ? 'person' : 'people'} {person.activity && `• ${person.activity}`}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Trees with types */}
                      {detection.primary_objects?.trees && detection.primary_objects.trees.total_count > 0 && (
                        <div className="bg-gray-900/50 rounded-lg p-3">
                          <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                            <TreeIcon size={16} /> Vegetation
                          </div>
                          <div className="text-xl font-bold text-white mb-1">
                            {detection.primary_objects.trees.total_count} Trees
                          </div>
                          {detection.primary_objects.trees.density && (
                            <div className="text-xs text-gray-400 mb-2">
                              Density: <span className="text-white capitalize">{detection.primary_objects.trees.density}</span>
                            </div>
                          )}
                          {detection.primary_objects.trees.types?.slice(0, 3).map((tree, idx) => (
                            <div key={idx} className="text-xs text-gray-300 pl-2">
                              • {getFriendlyName(tree.tree_type)}: {tree.count}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Environment Summary - Compact Display */}
                {(detection.environment?.scene_type || detection.environment?.terrain_type || 
                  (detection.environment?.water_bodies?.length ?? 0) > 0) && (
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h4 className="text-md font-bold text-white mb-3 flex items-center gap-2">
                      <MapPinIcon size={16} />
                      Environment
                    </h4>
                    
                    {/* Quick Environment Tags */}
                    <div className="flex flex-wrap gap-2">
                      {detection.environment?.scene_type && (
                        <span className="px-3 py-1 bg-emerald-900/40 border border-emerald-500/30 rounded-full text-sm text-emerald-300 capitalize">
                          {getFriendlyName(detection.environment.scene_type)}
                        </span>
                      )}
                      {detection.environment?.terrain_type && (
                        <span className="px-3 py-1 bg-amber-900/40 border border-amber-500/30 rounded-full text-sm text-amber-300 capitalize flex items-center gap-1">
                          <MountainIcon size={12} />
                          {getFriendlyName(detection.environment.terrain_type)}
                        </span>
                      )}
                      {detection.environment?.weather_visible && (
                        <span className="px-3 py-1 bg-blue-900/40 border border-blue-500/30 rounded-full text-sm text-blue-300 capitalize flex items-center gap-1">
                          <SunIcon size={12} />
                          {detection.environment.weather_visible}
                        </span>
                      )}
                      {detection.environment?.vegetation_coverage && (
                        <span className="px-3 py-1 bg-green-900/40 border border-green-500/30 rounded-full text-sm text-green-300 capitalize flex items-center gap-1">
                          <LeafIcon size={12} />
                          {detection.environment.vegetation_coverage} vegetation
                        </span>
                      )}
                    </div>

                    {/* Water Bodies - Only if present */}
                    {detection.environment?.water_bodies && detection.environment.water_bodies.length > 0 && (
                      <div className="mt-3 flex items-center gap-2 text-sm text-blue-300">
                        <DropletIcon size={14} />
                        <span>
                          Water: {detection.environment.water_bodies.map(w => `${w.type} (${w.size})`).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Bounding Boxes Summary */}
                {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center flex items-center justify-center gap-2">
                    <TargetIcon size={16} className="text-emerald-400" />
                    <span className="text-sm text-gray-400">
                      <span className="font-medium text-white">{detection.bounding_boxes.length}</span> objects located with bounding boxes
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetector;
