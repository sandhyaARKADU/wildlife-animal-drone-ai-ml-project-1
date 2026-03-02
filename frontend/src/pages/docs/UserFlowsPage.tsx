import React from 'react';
import type { Node, Edge } from '@xyflow/react';
import ReactFlowDiagram from '../../components/docs/ReactFlowDiagram';
import {
  ImageIcon,
  VideoIcon,
  LayersIcon,
  RefreshCwIcon,
  ZapIcon,
  CpuIcon,
  BotIcon,
  DatabaseIcon,
  TargetIcon,
  CheckCircleIcon,
} from '../../components/icons/Icons';

function makeEdge(source: string, target: string, label?: string): Edge {
  return { id: `${source}-${target}`, source, target, label, type: 'default' };
}

const imageAnalysisNodes: Node[] = [
  { id: 'upload', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Upload', description: 'Select image file', color: 'blue' } },
  { id: 'decision', position: { x: 200, y: 0 }, type: 'custom', data: { label: 'Decision Engine', description: 'Analyze complexity', color: 'yellow' } },
  { id: 'ml', position: { x: 400, y: -60 }, type: 'custom', data: { label: 'ML (YOLO11)', description: 'Fast detection', color: 'purple' } },
  { id: 'llm', position: { x: 400, y: 60 }, type: 'custom', data: { label: 'LLM (Gemini)', description: 'Scene understanding', color: 'blue' } },
  { id: 'detect', position: { x: 600, y: 0 }, type: 'custom', data: { label: 'Detect Objects', description: 'Bounding boxes', color: 'cyan' } },
  { id: 'store', position: { x: 800, y: 0 }, type: 'custom', data: { label: 'Store Results', description: 'MySQL database', color: 'orange' } },
  { id: 'display', position: { x: 1000, y: 0 }, type: 'custom', data: { label: 'Display', description: 'Show analysis', color: 'emerald' } },
];
const imageAnalysisEdges: Edge[] = [
  makeEdge('upload', 'decision'),
  makeEdge('decision', 'ml', 'Simple'),
  makeEdge('decision', 'llm', 'Complex'),
  makeEdge('ml', 'detect'),
  makeEdge('llm', 'detect'),
  makeEdge('detect', 'store'),
  makeEdge('store', 'display'),
];

const videoAnalysisNodes: Node[] = [
  { id: 'v-upload', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Upload Video', description: 'MP4, AVI, MOV', color: 'blue' } },
  { id: 'v-extract', position: { x: 200, y: 0 }, type: 'custom', data: { label: 'Extract Frames', description: '2 FPS default', color: 'purple' } },
  { id: 'v-dedupe', position: { x: 400, y: 0 }, type: 'custom', data: { label: 'Deduplicate', description: 'Skip similar >92%', color: 'cyan' } },
  { id: 'v-analyze', position: { x: 600, y: 0 }, type: 'custom', data: { label: 'Analyze Frames', description: 'ML / LLM each', color: 'yellow' } },
  { id: 'v-aggregate', position: { x: 800, y: 0 }, type: 'custom', data: { label: 'Aggregate', description: 'Combine results', color: 'orange' } },
  { id: 'v-display', position: { x: 1000, y: 0 }, type: 'custom', data: { label: 'Video Summary', description: 'Timeline view', color: 'emerald' } },
];
const videoAnalysisEdges: Edge[] = [
  makeEdge('v-upload', 'v-extract'),
  makeEdge('v-extract', 'v-dedupe'),
  makeEdge('v-dedupe', 'v-analyze'),
  makeEdge('v-analyze', 'v-aggregate'),
  makeEdge('v-aggregate', 'v-display'),
];

const decisionEngineNodes: Node[] = [
  { id: 'd-input', position: { x: 250, y: 0 }, type: 'custom', data: { label: 'Input Image', description: 'Uploaded file', color: 'blue' } },
  { id: 'd-complexity', position: { x: 0, y: 120 }, type: 'custom', data: { label: 'Complexity', description: 'Edge detection', color: 'slate' } },
  { id: 'd-colors', position: { x: 170, y: 120 }, type: 'custom', data: { label: 'Colors', description: 'HSV histogram', color: 'slate' } },
  { id: 'd-scene', position: { x: 340, y: 120 }, type: 'custom', data: { label: 'Scene Type', description: 'Classification', color: 'slate' } },
  { id: 'd-objects', position: { x: 510, y: 120 }, type: 'custom', data: { label: 'Object Count', description: 'Estimation', color: 'slate' } },
  { id: 'd-ml', position: { x: 60, y: 260 }, type: 'custom', data: { label: 'ML Mode', description: '~1-2 seconds', color: 'purple' } },
  { id: 'd-llm', position: { x: 250, y: 260 }, type: 'custom', data: { label: 'LLM Mode', description: '~3-5 seconds', color: 'blue' } },
  { id: 'd-hybrid', position: { x: 440, y: 260 }, type: 'custom', data: { label: 'Hybrid Mode', description: '~4-6 seconds', color: 'emerald' } },
];
const decisionEngineEdges: Edge[] = [
  makeEdge('d-input', 'd-complexity'),
  makeEdge('d-input', 'd-colors'),
  makeEdge('d-input', 'd-scene'),
  makeEdge('d-input', 'd-objects'),
  makeEdge('d-complexity', 'd-ml', 'Low'),
  makeEdge('d-colors', 'd-hybrid'),
  makeEdge('d-scene', 'd-llm', 'Complex'),
  makeEdge('d-objects', 'd-hybrid', 'Many'),
];

const batchProcessingNodes: Node[] = [
  { id: 'b-source', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Select Source', description: 'Local / S3 / Drive / Azure', color: 'blue' } },
  { id: 'b-config', position: { x: 220, y: 0 }, type: 'custom', data: { label: 'Configure', description: 'Options & sensitivity', color: 'slate' } },
  { id: 'b-upload', position: { x: 440, y: 0 }, type: 'custom', data: { label: 'Upload / Import', description: 'Submit to server', color: 'purple' } },
  { id: 'b-queue', position: { x: 660, y: 0 }, type: 'custom', data: { label: 'Queue Job', description: 'Background worker', color: 'yellow' } },
  { id: 'b-process', position: { x: 330, y: 130 }, type: 'custom', data: { label: 'Process Files', description: 'Analyze each file', color: 'cyan' } },
  { id: 'b-track', position: { x: 550, y: 130 }, type: 'custom', data: { label: 'Track Progress', description: 'SSE real-time', color: 'orange' } },
  { id: 'b-results', position: { x: 770, y: 130 }, type: 'custom', data: { label: 'View Results', description: 'Summary & export', color: 'emerald' } },
];
const batchProcessingEdges: Edge[] = [
  makeEdge('b-source', 'b-config'),
  makeEdge('b-config', 'b-upload'),
  makeEdge('b-upload', 'b-queue'),
  makeEdge('b-queue', 'b-process'),
  makeEdge('b-process', 'b-track'),
  makeEdge('b-track', 'b-results'),
];

const dataStorageNodes: Node[] = [
  { id: 's-media', position: { x: 0, y: 40 }, type: 'custom', data: { label: 'Media Input', description: 'Images & videos', color: 'blue' } },
  { id: 's-analysis', position: { x: 220, y: 40 }, type: 'custom', data: { label: 'AI Analysis', description: 'ML + LLM', color: 'purple' } },
  { id: 's-mysql', position: { x: 480, y: 0 }, type: 'custom', data: { label: 'MySQL Database', description: 'Structured data', color: 'orange' } },
  { id: 's-cloud', position: { x: 480, y: 100 }, type: 'custom', data: { label: 'Cloud Storage', description: 'S3 / GCS / Azure', color: 'cyan' } },
  { id: 's-missions', position: { x: 720, y: -30 }, type: 'custom', data: { label: 'Missions', description: 'Session tracking', color: 'slate' } },
  { id: 's-detections', position: { x: 720, y: 50 }, type: 'custom', data: { label: 'Detections', description: 'Objects & boxes', color: 'slate' } },
  { id: 's-batch', position: { x: 720, y: 130 }, type: 'custom', data: { label: 'Batch Jobs', description: 'Progress & status', color: 'slate' } },
];
const dataStorageEdges: Edge[] = [
  makeEdge('s-media', 's-analysis'),
  makeEdge('s-analysis', 's-mysql'),
  makeEdge('s-analysis', 's-cloud'),
  makeEdge('s-mysql', 's-missions'),
  makeEdge('s-mysql', 's-detections'),
  makeEdge('s-mysql', 's-batch'),
];

const activityDetectionNodes: Node[] = [
  { id: 'a-zones', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Define Zones', description: 'Draw monitoring areas', color: 'blue' } },
  { id: 'a-upload', position: { x: 220, y: 0 }, type: 'custom', data: { label: 'Upload Image', description: 'Scene to analyze', color: 'purple' } },
  { id: 'a-detect', position: { x: 440, y: 0 }, type: 'custom', data: { label: 'Detect Activity', description: 'People & objects', color: 'cyan' } },
  { id: 'a-zone', position: { x: 660, y: 0 }, type: 'custom', data: { label: 'Zone Analysis', description: 'Intrusion check', color: 'orange' } },
  { id: 'a-alert', position: { x: 880, y: 0 }, type: 'custom', data: { label: 'Alert / Report', description: 'Notifications', color: 'red' } },
];
const activityDetectionEdges: Edge[] = [
  makeEdge('a-zones', 'a-upload'),
  makeEdge('a-upload', 'a-detect'),
  makeEdge('a-detect', 'a-zone'),
  makeEdge('a-zone', 'a-alert'),
];

const UserFlowsPage: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <LayersIcon size={32} className="text-emerald-400" />
          User Flows & Diagrams
        </h1>
        <p className="text-gray-300 leading-relaxed">
          Interactive diagrams showing user interactions and system flows. Pan and zoom to explore.
        </p>
      </div>

      {/* Image Analysis Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <ImageIcon size={24} className="text-emerald-400" />
          Image Analysis Flow
        </h2>
        <ReactFlowDiagram nodes={imageAnalysisNodes} edges={imageAnalysisEdges} height={280} />

        <div className="mt-6 bg-slate-900/50 rounded-lg p-4">
          <h3 className="text-sm font-bold text-emerald-400 mb-3">Detailed Steps</h3>
          <ol className="text-sm text-gray-300 space-y-3">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">1</span>
              <div><strong className="text-white">User uploads image</strong><p className="text-xs text-gray-400 mt-1">Supports JPEG, PNG, WebP formats. Validated for size and format.</p></div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-yellow-600 rounded-full flex items-center justify-center text-white text-xs font-bold">2</span>
              <div><strong className="text-white">Decision Engine analyzes characteristics</strong><p className="text-xs text-gray-400 mt-1">Calculates complexity, scene type, estimated object count, and color distribution.</p></div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">3</span>
              <div><strong className="text-white">Optimal method selected</strong><p className="text-xs text-gray-400 mt-1"><strong>ML:</strong> Simple scenes, fast. <strong>LLM:</strong> Complex scenes, detailed. <strong>Hybrid:</strong> Best of both.</p></div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 rounded-full flex items-center justify-center text-white text-xs font-bold">4</span>
              <div><strong className="text-white">Objects detected with bounding boxes</strong><p className="text-xs text-gray-400 mt-1">Each object labeled with confidence score and category.</p></div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center text-white text-xs font-bold">5</span>
              <div><strong className="text-white">Results stored in database</strong><p className="text-xs text-gray-400 mt-1">Mission record created with all detection data.</p></div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">6</span>
              <div><strong className="text-white">Results displayed</strong><p className="text-xs text-gray-400 mt-1">Annotated image with bounding boxes, scene overview, and confidence scores.</p></div>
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
        <ReactFlowDiagram nodes={videoAnalysisNodes} edges={videoAnalysisEdges} height={240} />

        <div className="mt-6 bg-slate-900/50 rounded-lg p-4">
          <h3 className="text-sm font-bold text-cyan-400 mb-3">Frame Deduplication Process</h3>
          <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div><div className="text-2xl font-bold text-cyan-400">Step 1</div><div className="text-xs text-gray-400 mt-1">Perceptual Hash</div></div>
              <div><div className="text-2xl font-bold text-cyan-400">Step 2</div><div className="text-xs text-gray-400 mt-1">Histogram Compare</div></div>
              <div><div className="text-2xl font-bold text-cyan-400">Step 3</div><div className="text-xs text-gray-400 mt-1">Structural Check</div></div>
            </div>
            <div className="mt-4 text-center">
              <span className="px-4 py-2 bg-cyan-600/20 text-cyan-400 rounded-full text-sm font-semibold">
                Frames with {'>'}92% similarity are skipped
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Engine Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <ZapIcon size={24} className="text-yellow-400" />
          Decision Engine Flow
        </h2>
        <ReactFlowDiagram nodes={decisionEngineNodes} edges={decisionEngineEdges} height={400} />
      </div>

      {/* Batch Processing Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <RefreshCwIcon size={24} className="text-purple-400" />
          Batch Processing Flow
        </h2>
        <ReactFlowDiagram nodes={batchProcessingNodes} edges={batchProcessingEdges} height={300} />

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <h3 className="text-sm font-bold text-blue-400 mb-3">Source Options</h3>
            <ul className="text-sm text-gray-300 space-y-2">
              <li className="flex items-center gap-2"><span className="w-2 h-2 bg-blue-400 rounded-full" />Local file upload (drag & drop)</li>
              <li className="flex items-center gap-2"><span className="w-2 h-2 bg-orange-400 rounded-full" />AWS S3 bucket</li>
              <li className="flex items-center gap-2"><span className="w-2 h-2 bg-green-400 rounded-full" />Google Drive folder</li>
              <li className="flex items-center gap-2"><span className="w-2 h-2 bg-cyan-400 rounded-full" />Google Cloud Storage</li>
              <li className="flex items-center gap-2"><span className="w-2 h-2 bg-purple-400 rounded-full" />Azure Blob Storage</li>
            </ul>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <h3 className="text-sm font-bold text-emerald-400 mb-3">Processing Features</h3>
            <ul className="text-sm text-gray-300 space-y-2">
              <li className="flex items-center gap-2"><CheckCircleIcon size={14} className="text-emerald-400" />Parallel processing</li>
              <li className="flex items-center gap-2"><CheckCircleIcon size={14} className="text-emerald-400" />SSE real-time progress</li>
              <li className="flex items-center gap-2"><CheckCircleIcon size={14} className="text-emerald-400" />Error handling & retry</li>
              <li className="flex items-center gap-2"><CheckCircleIcon size={14} className="text-emerald-400" />Aggregated reports</li>
              <li className="flex items-center gap-2"><CheckCircleIcon size={14} className="text-emerald-400" />Export to CSV/JSON/PDF</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Data Storage Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <DatabaseIcon size={24} className="text-orange-400" />
          Data Storage Flow
        </h2>
        <ReactFlowDiagram nodes={dataStorageNodes} edges={dataStorageEdges} height={300} />
      </div>

      {/* Activity Detection Flow */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <TargetIcon size={24} className="text-red-400" />
          Activity Detection Flow
        </h2>
        <ReactFlowDiagram nodes={activityDetectionNodes} edges={activityDetectionEdges} height={240} />
      </div>
    </div>
  );
};

export default UserFlowsPage;
