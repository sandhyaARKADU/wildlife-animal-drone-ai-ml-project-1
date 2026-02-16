import React, { useState } from 'react';
import {
  VideoIcon,
  ImageIcon,
  ZapIcon,
  CpuIcon,
  BotIcon,
  LayersIcon,
  DatabaseIcon,
  CloudIcon,
  TargetIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  FilterIcon,
  ClockIcon,
} from '../../components/icons/Icons';

interface FeatureSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const FeatureSection: React.FC<FeatureSectionProps> = ({ title, icon, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-slate-800/50 hover:bg-slate-800/80 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-emerald-400">{icon}</span>
          <span className="text-lg font-bold text-white">{title}</span>
        </div>
        {isOpen ? (
          <ChevronDownIcon size={20} className="text-gray-400" />
        ) : (
          <ChevronRightIcon size={20} className="text-gray-400" />
        )}
      </button>
      {isOpen && (
        <div className="p-4 bg-slate-900/50">
          {children}
        </div>
      )}
    </div>
  );
};

const FeaturesPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <LayersIcon size={32} className="text-emerald-400" />
          Platform Features
        </h1>
        <p className="text-gray-300 leading-relaxed">
          Comprehensive documentation of all platform features, including image/video analysis, 
          smart decision engine, ML and LLM integration, and batch processing capabilities.
        </p>
      </div>

      {/* Image Analysis */}
      <FeatureSection title="Image Analysis" icon={<ImageIcon size={24} />} defaultOpen={true}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Single image analysis with automatic method selection for optimal results.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-emerald-400 mb-3">How It Works</h4>
            <ol className="space-y-3 text-sm text-gray-300">
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">1</span>
                <div>
                  <strong className="text-white">Upload Image</strong>
                  <p className="text-gray-400">Select an image file (JPEG, PNG, WebP) from your device</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">2</span>
                <div>
                  <strong className="text-white">Decision Engine Analysis</strong>
                  <p className="text-gray-400">System analyzes image complexity, color distribution, and scene type</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">3</span>
                <div>
                  <strong className="text-white">Method Selection</strong>
                  <p className="text-gray-400">Automatically selects ML, LLM, or Hybrid based on image characteristics</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">4</span>
                <div>
                  <strong className="text-white">Object Detection</strong>
                  <p className="text-gray-400">Identifies all objects with bounding boxes and confidence scores</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">5</span>
                <div>
                  <strong className="text-white">Scene Overview</strong>
                  <p className="text-gray-400">Generates natural language description of the scene</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3">
              <h5 className="text-sm font-bold text-blue-400 mb-2">Detected Elements</h5>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Animals (species identification)</li>
                <li>• People (count and activities)</li>
                <li>• Vehicles and infrastructure</li>
                <li>• Buildings and structures</li>
                <li>• Natural elements (trees, water)</li>
                <li>• Text and signage</li>
              </ul>
            </div>
            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3">
              <h5 className="text-sm font-bold text-purple-400 mb-2">Analysis Modes</h5>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• <strong>General:</strong> Universal detection</li>
                <li>• <strong>Survey:</strong> Infrastructure focus</li>
                <li>• <strong>CCTV:</strong> Security monitoring</li>
                <li>• <strong>Environmental:</strong> Ecology focus</li>
              </ul>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* Video Analysis */}
      <FeatureSection title="Video Analysis" icon={<VideoIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Intelligent video processing with frame deduplication and key frame analysis.
          </p>
          
          <div className="bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30 rounded-lg p-4">
            <h4 className="text-md font-bold text-cyan-400 mb-3 flex items-center gap-2">
              <FilterIcon size={18} />
              Frame Deduplication (New)
            </h4>
            <p className="text-sm text-gray-300 mb-3">
              Automatically skips similar/duplicate frames to reduce processing time and API costs.
            </p>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <h5 className="text-sm font-bold text-white mb-2">How It Works</h5>
              <ol className="text-xs text-gray-300 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">1.</span>
                  <span><strong>Perceptual Hash:</strong> Creates a fingerprint of each frame for quick comparison</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">2.</span>
                  <span><strong>Histogram Comparison:</strong> Analyzes color distribution between frames</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">3.</span>
                  <span><strong>Structural Similarity:</strong> Compares pixel-level changes</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">4.</span>
                  <span><strong>Threshold Check:</strong> Frames with {'>'}92% similarity are skipped</span>
                </li>
              </ol>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-emerald-400 mb-3">Video Processing Pipeline</h4>
            <div className="flex items-center justify-between text-xs">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mb-2">
                  <VideoIcon size={24} className="text-blue-400" />
                </div>
                <span className="text-gray-400">Upload</span>
              </div>
              <span className="text-gray-600">→</span>
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mb-2">
                  <LayersIcon size={24} className="text-purple-400" />
                </div>
                <span className="text-gray-400">Extract</span>
              </div>
              <span className="text-gray-600">→</span>
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mb-2">
                  <FilterIcon size={24} className="text-cyan-400" />
                </div>
                <span className="text-gray-400">Dedupe</span>
              </div>
              <span className="text-gray-600">→</span>
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mb-2">
                  <ZapIcon size={24} className="text-yellow-400" />
                </div>
                <span className="text-gray-400">Analyze</span>
              </div>
              <span className="text-gray-600">→</span>
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mb-2">
                  <TargetIcon size={24} className="text-emerald-400" />
                </div>
                <span className="text-gray-400">Results</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-2xl font-bold text-emerald-400">2 FPS</div>
              <div className="text-xs text-gray-400">Frame Extraction Rate</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-2xl font-bold text-cyan-400">92%</div>
              <div className="text-xs text-gray-400">Similarity Threshold</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-2xl font-bold text-purple-400">60</div>
              <div className="text-xs text-gray-400">Max Frames</div>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* Decision Engine */}
      <FeatureSection title="Smart Decision Engine" icon={<ZapIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            The brain of the analysis system - automatically selects the optimal analysis method.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-yellow-400 mb-3">Analysis Factors</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-600/20 rounded-lg flex items-center justify-center">
                    <span className="text-purple-400 font-bold">C</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Complexity</div>
                    <div className="text-xs text-gray-400">Edge density analysis</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center">
                    <span className="text-blue-400 font-bold">S</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Scene Type</div>
                    <div className="text-xs text-gray-400">Urban, forest, coastal, etc.</div>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-600/20 rounded-lg flex items-center justify-center">
                    <span className="text-emerald-400 font-bold">O</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Object Count</div>
                    <div className="text-xs text-gray-400">Estimated objects</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-600/20 rounded-lg flex items-center justify-center">
                    <span className="text-orange-400 font-bold">D</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Color Distribution</div>
                    <div className="text-xs text-gray-400">Histogram analysis</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-emerald-400 mb-3">Decision Logic</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                <CpuIcon size={24} className="text-purple-400" />
                <div className="flex-1">
                  <div className="text-sm font-bold text-purple-400">ML Mode</div>
                  <div className="text-xs text-gray-400">Low complexity, standard objects, speed priority</div>
                </div>
                <div className="text-xs text-gray-500">~1-2s</div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                <BotIcon size={24} className="text-blue-400" />
                <div className="flex-1">
                  <div className="text-sm font-bold text-blue-400">LLM Mode</div>
                  <div className="text-xs text-gray-400">High complexity, detailed analysis, context understanding</div>
                </div>
                <div className="text-xs text-gray-500">~3-5s</div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
                <ZapIcon size={24} className="text-emerald-400" />
                <div className="flex-1">
                  <div className="text-sm font-bold text-emerald-400">Hybrid Mode</div>
                  <div className="text-xs text-gray-400">Complex scenes, ML detection + LLM understanding</div>
                </div>
                <div className="text-xs text-gray-500">~4-6s</div>
              </div>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* ML Analysis */}
      <FeatureSection title="ML Object Detection (YOLO)" icon={<CpuIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Fast object detection using YOLO11 Medium model for real-time inference.
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="text-md font-bold text-purple-400 mb-3">Model Specifications</h4>
              <ul className="text-sm text-gray-300 space-y-2">
                <li className="flex justify-between">
                  <span>Model</span>
                  <span className="text-white font-mono">YOLO11m</span>
                </li>
                <li className="flex justify-between">
                  <span>Classes</span>
                  <span className="text-white">80 COCO classes</span>
                </li>
                <li className="flex justify-between">
                  <span>Confidence Threshold</span>
                  <span className="text-white">0.25</span>
                </li>
                <li className="flex justify-between">
                  <span>IOU Threshold</span>
                  <span className="text-white">0.45</span>
                </li>
              </ul>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="text-md font-bold text-purple-400 mb-3">Capabilities</h4>
              <ul className="text-sm text-gray-300 space-y-2">
                <li className="flex items-center gap-2">
                  <CheckCircleIcon size={14} className="text-emerald-400" />
                  Bounding box detection
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircleIcon size={14} className="text-emerald-400" />
                  Object classification
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircleIcon size={14} className="text-emerald-400" />
                  Confidence scoring
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircleIcon size={14} className="text-emerald-400" />
                  GPU acceleration
                </li>
              </ul>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* LLM Analysis */}
      <FeatureSection title="LLM Vision Analysis (Gemini)" icon={<BotIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Advanced scene understanding using Google Gemini 2.0 Flash with vision capabilities.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-blue-400 mb-3">LLM Output</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Scene Overview</div>
                <div className="text-xs text-gray-400">Natural language description of the entire scene</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Object Detection</div>
                <div className="text-xs text-gray-400">Identified objects with counts and types</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Bounding Boxes</div>
                <div className="text-xs text-gray-400">Normalized coordinates for object locations</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Scene Classification</div>
                <div className="text-xs text-gray-400">Urban, forest, coastal, rural, etc.</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Time of Day</div>
                <div className="text-xs text-gray-400">Morning, afternoon, evening, night</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="text-sm font-bold text-white mb-2">Environment Analysis</div>
                <div className="text-xs text-gray-400">Weather, terrain, vegetation assessment</div>
              </div>
            </div>
          </div>

          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
            <h4 className="text-md font-bold text-blue-400 mb-2">Provider Support</h4>
            <p className="text-sm text-gray-300 mb-3">
              Multi-provider fallback for reliability:
            </p>
            <div className="flex gap-3">
              <span className="px-3 py-1 bg-blue-600/20 text-blue-400 rounded-full text-xs font-semibold">Google Gemini (Primary)</span>
              <span className="px-3 py-1 bg-slate-600/20 text-gray-400 rounded-full text-xs">OpenAI GPT-4V (Fallback)</span>
              <span className="px-3 py-1 bg-slate-600/20 text-gray-400 rounded-full text-xs">Claude (Fallback)</span>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* Database Storage */}
      <FeatureSection title="Data Persistence & Storage" icon={<DatabaseIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            All analysis results are stored in MySQL database for historical tracking and reporting.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-orange-400 mb-3">Data Schema</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                <span className="text-sm text-white font-mono">missions</span>
                <span className="text-xs text-gray-400">Analysis sessions</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                <span className="text-sm text-white font-mono">detections</span>
                <span className="text-xs text-gray-400">Individual detection results</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                <span className="text-sm text-white font-mono">batch_jobs</span>
                <span className="text-xs text-gray-400">Batch processing tasks</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                <span className="text-sm text-white font-mono">users</span>
                <span className="text-xs text-gray-400">User accounts</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                <span className="text-sm text-white font-mono">organizations</span>
                <span className="text-xs text-gray-400">Multi-tenant organizations</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-3">
              <h5 className="text-sm font-bold text-emerald-400 mb-2">Stored Data</h5>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Scene descriptions</li>
                <li>• Object counts</li>
                <li>• Bounding boxes (JSON)</li>
                <li>• Confidence scores</li>
                <li>• Analysis method used</li>
                <li>• Timestamps</li>
              </ul>
            </div>
            <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-3">
              <h5 className="text-sm font-bold text-cyan-400 mb-2">Features</h5>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Historical tracking</li>
                <li>• Report generation</li>
                <li>• Export to CSV/JSON</li>
                <li>• Dashboard analytics</li>
                <li>• Trend analysis</li>
              </ul>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* Batch Processing */}
      <FeatureSection title="Batch Processing" icon={<RefreshCwIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Process multiple files from various sources with background job handling.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-emerald-400 mb-3">Supported Sources</h4>
            <div className="grid grid-cols-4 gap-3">
              <div className="text-center p-3 bg-slate-700/50 rounded-lg">
                <div className="text-2xl mb-1">💻</div>
                <div className="text-xs text-white font-bold">Local Upload</div>
              </div>
              <div className="text-center p-3 bg-slate-700/50 rounded-lg">
                <div className="text-2xl mb-1">☁️</div>
                <div className="text-xs text-white font-bold">AWS S3</div>
              </div>
              <div className="text-center p-3 bg-slate-700/50 rounded-lg">
                <div className="text-2xl mb-1">📁</div>
                <div className="text-xs text-white font-bold">Google Drive</div>
              </div>
              <div className="text-center p-3 bg-slate-700/50 rounded-lg">
                <div className="text-2xl mb-1">🌐</div>
                <div className="text-xs text-white font-bold">Azure Blob</div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-purple-400 mb-3">Processing Pipeline</h4>
            <ol className="text-sm text-gray-300 space-y-2">
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">1</span>
                <span>Files queued for processing (Celery task queue)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">2</span>
                <span>Worker processes files in parallel</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">3</span>
                <span>Progress tracked in real-time via WebSocket</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">4</span>
                <span>Results aggregated and stored in database</span>
              </li>
            </ol>
          </div>
        </div>
      </FeatureSection>

      {/* Cloud Storage */}
      <FeatureSection title="Cloud Storage Integration" icon={<CloudIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Connect to cloud storage providers for media file access and result storage.
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-4">
              <h4 className="text-md font-bold text-orange-400 mb-3">AWS S3</h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Bucket configuration</li>
                <li>• Access key authentication</li>
                <li>• Folder polling</li>
                <li>• Automatic sync</li>
              </ul>
            </div>
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <h4 className="text-md font-bold text-blue-400 mb-3">Google Drive</h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• OAuth2 authentication</li>
                <li>• Folder selection</li>
                <li>• Shared drives support</li>
                <li>• Real-time updates</li>
              </ul>
            </div>
            <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-4">
              <h4 className="text-md font-bold text-cyan-400 mb-3">Google Cloud Storage</h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Service account auth</li>
                <li>• Bucket browsing</li>
                <li>• Prefix filtering</li>
              </ul>
            </div>
            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
              <h4 className="text-md font-bold text-purple-400 mb-3">Azure Blob</h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Connection string auth</li>
                <li>• Container management</li>
                <li>• SAS token support</li>
              </ul>
            </div>
          </div>
        </div>
      </FeatureSection>

      {/* Compare Analysis */}
      <FeatureSection title="Image Comparison" icon={<RefreshCwIcon size={24} />}>
        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            Compare two images to identify changes, differences, and environmental shifts.
          </p>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-emerald-400 mb-3">Comparison Features</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Object count differences
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                New/removed objects
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Environmental changes
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Structural changes
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Side-by-side view
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Change report export
              </div>
            </div>
          </div>
        </div>
      </FeatureSection>
    </div>
  );
};

export default FeaturesPage;
