import React from 'react';
import {
  ImageIcon,
  VideoIcon,
  LayersIcon,
  RefreshCwIcon,
  UploadIcon,
  ZapIcon,
  CpuIcon,
  BotIcon,
  DatabaseIcon,
  TargetIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  ClockIcon,
  FilterIcon,
} from '../../components/icons/Icons';

const FlowDiagram: React.FC<{ steps: Array<{ icon: React.ReactNode; label: string; description: string; color: string }> }> = ({ steps }) => (
  <div className="relative">
    <div className="flex items-start justify-between">
      {steps.map((step, idx) => (
        <React.Fragment key={idx}>
          <div className="flex flex-col items-center text-center flex-1">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-2 ${step.color}`}>
              {step.icon}
            </div>
            <div className="text-xs font-bold text-white mb-1">{step.label}</div>
            <div className="text-[10px] text-gray-400 max-w-[80px]">{step.description}</div>
          </div>
          {idx < steps.length - 1 && (
            <div className="flex items-center pt-5 px-1">
              <ArrowRightIcon size={16} className="text-gray-600" />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  </div>
);

const UserFlowsPage: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <LayersIcon size={32} className="text-emerald-400" />
          User Flows & Diagrams
        </h1>
        <p className="text-gray-300 leading-relaxed">
          Visual representation of user interactions and system flows for all platform features.
        </p>
      </div>

      {/* Image Analysis Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <ImageIcon size={24} className="text-emerald-400" />
          Image Analysis Flow
        </h2>
        
        <FlowDiagram steps={[
          { icon: <UploadIcon size={24} className="text-white" />, label: "Upload", description: "Select image file", color: "bg-blue-600" },
          { icon: <ZapIcon size={24} className="text-white" />, label: "Analyze", description: "Decision engine", color: "bg-yellow-600" },
          { icon: <CpuIcon size={24} className="text-white" />, label: "ML/LLM", description: "Process image", color: "bg-purple-600" },
          { icon: <TargetIcon size={24} className="text-white" />, label: "Detect", description: "Find objects", color: "bg-cyan-600" },
          { icon: <DatabaseIcon size={24} className="text-white" />, label: "Store", description: "Save results", color: "bg-orange-600" },
          { icon: <CheckCircleIcon size={24} className="text-white" />, label: "Display", description: "Show analysis", color: "bg-emerald-600" },
        ]} />

        <div className="mt-6 bg-slate-900/50 rounded-lg p-4">
          <h3 className="text-sm font-bold text-emerald-400 mb-3">Detailed Steps</h3>
          <ol className="text-sm text-gray-300 space-y-3">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">1</span>
              <div>
                <strong className="text-white">User uploads image</strong>
                <p className="text-xs text-gray-400 mt-1">Supports JPEG, PNG, WebP formats. Image is validated for size and format.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-yellow-600 rounded-full flex items-center justify-center text-white text-xs font-bold">2</span>
              <div>
                <strong className="text-white">Decision Engine analyzes image characteristics</strong>
                <p className="text-xs text-gray-400 mt-1">Calculates complexity (edge density), scene type, estimated object count, and color distribution.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">3</span>
              <div>
                <strong className="text-white">Optimal analysis method selected</strong>
                <p className="text-xs text-gray-400 mt-1">
                  <strong>ML Mode:</strong> Simple scenes, fast detection<br />
                  <strong>LLM Mode:</strong> Complex scenes, detailed understanding<br />
                  <strong>Hybrid:</strong> Best of both for comprehensive analysis
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 rounded-full flex items-center justify-center text-white text-xs font-bold">4</span>
              <div>
                <strong className="text-white">Objects detected with bounding boxes</strong>
                <p className="text-xs text-gray-400 mt-1">Each object labeled with confidence score and category.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center text-white text-xs font-bold">5</span>
              <div>
                <strong className="text-white">Results stored in database</strong>
                <p className="text-xs text-gray-400 mt-1">Mission record created with all detection data for historical tracking.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">6</span>
              <div>
                <strong className="text-white">Results displayed to user</strong>
                <p className="text-xs text-gray-400 mt-1">Annotated image with bounding boxes, scene overview, object counts, and confidence scores.</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      {/* Video Analysis Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <VideoIcon size={24} className="text-cyan-400" />
          Video Analysis Flow
        </h2>
        
        <FlowDiagram steps={[
          { icon: <UploadIcon size={24} className="text-white" />, label: "Upload", description: "Video file", color: "bg-blue-600" },
          { icon: <LayersIcon size={24} className="text-white" />, label: "Extract", description: "Get frames", color: "bg-purple-600" },
          { icon: <FilterIcon size={24} className="text-white" />, label: "Dedupe", description: "Skip similar", color: "bg-cyan-600" },
          { icon: <ZapIcon size={24} className="text-white" />, label: "Analyze", description: "Each frame", color: "bg-yellow-600" },
          { icon: <RefreshCwIcon size={24} className="text-white" />, label: "Aggregate", description: "Combine results", color: "bg-orange-600" },
          { icon: <CheckCircleIcon size={24} className="text-white" />, label: "Display", description: "Video summary", color: "bg-emerald-600" },
        ]} />

        <div className="mt-6 bg-slate-900/50 rounded-lg p-4">
          <h3 className="text-sm font-bold text-cyan-400 mb-3">Frame Deduplication Process</h3>
          <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-cyan-400">Step 1</div>
                <div className="text-xs text-gray-400 mt-1">Perceptual Hash</div>
                <p className="text-[10px] text-gray-500 mt-1">Creates fingerprint of each frame for quick comparison</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-cyan-400">Step 2</div>
                <div className="text-xs text-gray-400 mt-1">Histogram Compare</div>
                <p className="text-[10px] text-gray-500 mt-1">Analyzes color distribution differences</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-cyan-400">Step 3</div>
                <div className="text-xs text-gray-400 mt-1">Structural Check</div>
                <p className="text-[10px] text-gray-500 mt-1">Pixel-level similarity scoring</p>
              </div>
            </div>
            <div className="mt-4 text-center">
              <span className="px-4 py-2 bg-cyan-600/20 text-cyan-400 rounded-full text-sm font-semibold">
                Frames with {'>'}92% similarity are skipped
              </span>
            </div>
          </div>

          <h3 className="text-sm font-bold text-emerald-400 mb-3">Processing Details</h3>
          <ol className="text-sm text-gray-300 space-y-2">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">1</span>
              <span>Video uploaded (MP4, AVI, MOV, MKV, WebM supported)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">2</span>
              <span>Frames extracted at 2 FPS (configurable)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">3</span>
              <span>Similar frames detected and skipped (saves API calls)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">4</span>
              <span>Key frames receive detailed AI analysis</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">5</span>
              <span>Other frames get ML-only analysis (faster)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 bg-slate-700 rounded-full flex items-center justify-center text-white text-xs">6</span>
              <span>Results aggregated into video summary</span>
            </li>
          </ol>
        </div>
      </div>

      {/* Decision Engine Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <ZapIcon size={24} className="text-yellow-400" />
          Decision Engine Flow
        </h2>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="text-center mb-6">
            <div className="inline-block px-6 py-3 bg-blue-600 rounded-lg text-white font-bold mb-4">
              Input Image
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-800/50 rounded-lg p-3 text-center">
              <div className="text-2xl mb-2">📊</div>
              <div className="text-xs font-bold text-white">Complexity</div>
              <div className="text-[10px] text-gray-400">Edge detection</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3 text-center">
              <div className="text-2xl mb-2">🎨</div>
              <div className="text-xs font-bold text-white">Colors</div>
              <div className="text-[10px] text-gray-400">Histogram analysis</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3 text-center">
              <div className="text-2xl mb-2">🏞️</div>
              <div className="text-xs font-bold text-white">Scene Type</div>
              <div className="text-[10px] text-gray-400">Classification</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3 text-center">
              <div className="text-2xl mb-2">🔢</div>
              <div className="text-xs font-bold text-white">Objects</div>
              <div className="text-[10px] text-gray-400">Count estimation</div>
            </div>
          </div>

          <div className="text-center mb-6">
            <ArrowRightIcon size={24} className="text-gray-600 mx-auto rotate-90" />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-4 text-center">
              <CpuIcon size={32} className="mx-auto mb-2 text-purple-400" />
              <div className="text-sm font-bold text-purple-400">ML Mode</div>
              <div className="text-xs text-gray-400 mt-1">Low complexity</div>
              <div className="text-xs text-gray-400">Standard objects</div>
              <div className="mt-2 px-2 py-1 bg-purple-600/20 rounded text-xs text-purple-300">~1-2 seconds</div>
            </div>
            <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-4 text-center">
              <BotIcon size={32} className="mx-auto mb-2 text-blue-400" />
              <div className="text-sm font-bold text-blue-400">LLM Mode</div>
              <div className="text-xs text-gray-400 mt-1">High complexity</div>
              <div className="text-xs text-gray-400">Context needed</div>
              <div className="mt-2 px-2 py-1 bg-blue-600/20 rounded text-xs text-blue-300">~3-5 seconds</div>
            </div>
            <div className="bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-4 text-center">
              <ZapIcon size={32} className="mx-auto mb-2 text-emerald-400" />
              <div className="text-sm font-bold text-emerald-400">Hybrid Mode</div>
              <div className="text-xs text-gray-400 mt-1">Complex scene</div>
              <div className="text-xs text-gray-400">Multiple objects</div>
              <div className="mt-2 px-2 py-1 bg-emerald-600/20 rounded text-xs text-emerald-300">~4-6 seconds</div>
            </div>
          </div>
        </div>
      </div>

      {/* Batch Processing Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <RefreshCwIcon size={24} className="text-purple-400" />
          Batch Processing Flow
        </h2>
        
        <FlowDiagram steps={[
          { icon: <UploadIcon size={24} className="text-white" />, label: "Source", description: "Select files", color: "bg-blue-600" },
          { icon: <LayersIcon size={24} className="text-white" />, label: "Queue", description: "Add to batch", color: "bg-purple-600" },
          { icon: <ClockIcon size={24} className="text-white" />, label: "Process", description: "Worker handles", color: "bg-yellow-600" },
          { icon: <ZapIcon size={24} className="text-white" />, label: "Analyze", description: "Each file", color: "bg-cyan-600" },
          { icon: <DatabaseIcon size={24} className="text-white" />, label: "Store", description: "Save results", color: "bg-orange-600" },
          { icon: <CheckCircleIcon size={24} className="text-white" />, label: "Report", description: "Batch summary", color: "bg-emerald-600" },
        ]} />

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <h3 className="text-sm font-bold text-blue-400 mb-3">Source Options</h3>
            <ul className="text-sm text-gray-300 space-y-2">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                Local file upload (drag & drop)
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                AWS S3 bucket
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                Google Drive folder
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-cyan-400 rounded-full"></span>
                Google Cloud Storage
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                Azure Blob Storage
              </li>
            </ul>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <h3 className="text-sm font-bold text-emerald-400 mb-3">Processing Features</h3>
            <ul className="text-sm text-gray-300 space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Parallel processing
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Real-time progress
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Error handling & retry
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Aggregated reports
              </li>
              <li className="flex items-center gap-2">
                <CheckCircleIcon size={14} className="text-emerald-400" />
                Export to CSV/JSON
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Data Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <DatabaseIcon size={24} className="text-orange-400" />
          Data Storage Flow
        </h2>

        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="grid grid-cols-5 gap-4 items-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-blue-600 rounded-xl flex items-center justify-center mb-2">
                <ImageIcon size={28} className="text-white" />
              </div>
              <div className="text-xs text-white font-bold">Media Input</div>
            </div>
            <div className="text-center text-gray-600">→</div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-purple-600 rounded-xl flex items-center justify-center mb-2">
                <ZapIcon size={28} className="text-white" />
              </div>
              <div className="text-xs text-white font-bold">Analysis</div>
            </div>
            <div className="text-center text-gray-600">→</div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-orange-600 rounded-xl flex items-center justify-center mb-2">
                <DatabaseIcon size={28} className="text-white" />
              </div>
              <div className="text-xs text-white font-bold">MySQL Database</div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-700 pt-4">
            <h3 className="text-sm font-bold text-orange-400 mb-3">Stored Data</h3>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-800/50 rounded p-2">
                <span className="text-white font-bold">missions</span>
                <p className="text-gray-400">Session info, timestamps, user</p>
              </div>
              <div className="bg-slate-800/50 rounded p-2">
                <span className="text-white font-bold">detections</span>
                <p className="text-gray-400">Objects, boxes, confidence</p>
              </div>
              <div className="bg-slate-800/50 rounded p-2">
                <span className="text-white font-bold">batch_jobs</span>
                <p className="text-gray-400">Batch status, progress</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserFlowsPage;
