import React from 'react';
import type { Node, Edge } from '@xyflow/react';
import ReactFlowDiagram from '../../components/docs/ReactFlowDiagram';
import {
  ZapIcon,
  CpuIcon,
  BotIcon,
  DatabaseIcon,
  ServerIcon,
} from '../../components/icons/Icons';

const archNodes: Node[] = [
  // Presentation layer
  { id: 'p-detection', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Detection', description: 'Analysis UI', color: 'blue' } },
  { id: 'p-compare', position: { x: 160, y: 0 }, type: 'custom', data: { label: 'Compare', description: 'Environment', color: 'blue' } },
  { id: 'p-reports', position: { x: 320, y: 0 }, type: 'custom', data: { label: 'Reports', description: 'Analytics', color: 'blue' } },
  { id: 'p-bulk', position: { x: 480, y: 0 }, type: 'custom', data: { label: 'Bulk Upload', description: 'Batch processing', color: 'blue' } },
  { id: 'p-storage', position: { x: 640, y: 0 }, type: 'custom', data: { label: 'Storage', description: 'Cloud configs', color: 'blue' } },
  { id: 'p-training', position: { x: 800, y: 0 }, type: 'custom', data: { label: 'Training', description: 'ML models', color: 'blue' } },
  { id: 'p-docs', position: { x: 960, y: 0 }, type: 'custom', data: { label: 'Docs', description: 'Documentation', color: 'blue' } },

  // API layer
  { id: 'a-analyze', position: { x: 80, y: 150 }, type: 'custom', data: { label: '/analyze', description: 'Analysis API', color: 'emerald' } },
  { id: 'a-batch', position: { x: 270, y: 150 }, type: 'custom', data: { label: '/batch', description: 'Batch API', color: 'emerald' } },
  { id: 'a-reports', position: { x: 460, y: 150 }, type: 'custom', data: { label: '/reports', description: 'Reports API', color: 'emerald' } },
  { id: 'a-storage', position: { x: 650, y: 150 }, type: 'custom', data: { label: '/storage', description: 'Storage API', color: 'emerald' } },
  { id: 'a-auth', position: { x: 840, y: 150 }, type: 'custom', data: { label: '/auth', description: 'Auth API', color: 'emerald' } },

  // Core layer
  { id: 'c-decision', position: { x: 280, y: 310 }, type: 'custom', data: { label: 'Decision Engine', description: 'Method selection', color: 'yellow' } },
  { id: 'c-orchestrator', position: { x: 560, y: 310 }, type: 'custom', data: { label: 'Orchestrator', description: 'ML + LLM coordination', color: 'yellow' } },

  // Service layer
  { id: 's-ml', position: { x: 60, y: 460 }, type: 'custom', data: { label: 'ML Service', description: 'YOLO11 detection', color: 'purple' } },
  { id: 's-llm', position: { x: 270, y: 460 }, type: 'custom', data: { label: 'LLM Service', description: 'Gemini / GPT-4V', color: 'purple' } },
  { id: 's-batch', position: { x: 480, y: 460 }, type: 'custom', data: { label: 'Batch Processor', description: 'Async jobs', color: 'purple' } },
  { id: 's-storage', position: { x: 690, y: 460 }, type: 'custom', data: { label: 'Storage Services', description: 'S3 / GCS / Azure', color: 'purple' } },
  { id: 's-training', position: { x: 900, y: 460 }, type: 'custom', data: { label: 'Training Service', description: 'Custom models', color: 'purple' } },

  // Data layer
  { id: 'd-mysql', position: { x: 280, y: 610 }, type: 'custom', data: { label: 'MySQL 8.0', description: 'Detections, missions, jobs', color: 'orange' } },
  { id: 'd-cloud', position: { x: 560, y: 610 }, type: 'custom', data: { label: 'Cloud Storage', description: 'S3, GCS, Azure, GDrive', color: 'orange' } },
];

const archEdges: Edge[] = [
  // Presentation -> API
  { id: 'p1', source: 'p-detection', target: 'a-analyze' },
  { id: 'p2', source: 'p-bulk', target: 'a-batch' },
  { id: 'p3', source: 'p-reports', target: 'a-reports' },
  { id: 'p4', source: 'p-storage', target: 'a-storage' },
  { id: 'p5', source: 'p-training', target: 'a-auth' },
  // API -> Core
  { id: 'ac1', source: 'a-analyze', target: 'c-decision' },
  { id: 'ac2', source: 'a-batch', target: 'c-orchestrator' },
  // Core internal
  { id: 'cc1', source: 'c-decision', target: 'c-orchestrator', label: 'Select method' },
  // Core -> Services
  { id: 'cs1', source: 'c-orchestrator', target: 's-ml' },
  { id: 'cs2', source: 'c-orchestrator', target: 's-llm' },
  { id: 'cs3', source: 'a-batch', target: 's-batch' },
  { id: 'cs4', source: 'a-storage', target: 's-storage' },
  // Services -> Data
  { id: 'sd1', source: 's-ml', target: 'd-mysql' },
  { id: 'sd2', source: 's-llm', target: 'd-mysql' },
  { id: 'sd3', source: 's-batch', target: 'd-mysql' },
  { id: 'sd4', source: 's-storage', target: 'd-cloud' },
  { id: 'sd5', source: 's-training', target: 'd-mysql' },
];

const ArchitecturePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
        <ServerIcon size={32} className="text-emerald-400" />
        System Architecture
      </h1>

      {/* Interactive Architecture Diagram */}
      <div>
        <div className="flex items-center gap-4 mb-3">
          <span className="text-xs text-slate-400">Pan and zoom to explore the system layers</span>
          <div className="flex items-center gap-3 ml-auto">
            <span className="flex items-center gap-1.5 text-[10px] text-blue-400"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500/30 border border-blue-500" />Frontend</span>
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-400"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-500" />API</span>
            <span className="flex items-center gap-1.5 text-[10px] text-yellow-400"><span className="w-2.5 h-2.5 rounded-sm bg-yellow-500/30 border border-yellow-500" />Core</span>
            <span className="flex items-center gap-1.5 text-[10px] text-purple-400"><span className="w-2.5 h-2.5 rounded-sm bg-purple-500/30 border border-purple-500" />Services</span>
            <span className="flex items-center gap-1.5 text-[10px] text-orange-400"><span className="w-2.5 h-2.5 rounded-sm bg-orange-500/30 border border-orange-500" />Data</span>
          </div>
        </div>
        <ReactFlowDiagram nodes={archNodes} edges={archEdges} height={720} />
      </div>

      {/* Smart Analysis Engine Detail */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-5">
        <h3 className="text-xl font-bold text-emerald-400 mb-4 flex items-center gap-2">
          <ZapIcon size={24} />
          Smart Analysis Engine (Core)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h4 className="font-bold text-white mb-2">Decision Engine</h4>
            <ul className="text-sm text-gray-300 space-y-1">
              <li className="flex items-center gap-2"><span className="text-emerald-400">1.</span>Analyzes image size, complexity</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">2.</span>Detects color distribution (HSV)</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">3.</span>Calculates edge density</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">4.</span>Infers scene type (urban/nature)</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">5.</span>Returns: ML, LLM, or Hybrid</li>
            </ul>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h4 className="font-bold text-white mb-2">Analysis Orchestrator</h4>
            <ul className="text-sm text-gray-300 space-y-1">
              <li className="flex items-center gap-2"><span className="text-emerald-400">1.</span>Receives decision from engine</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">2.</span>Calls ML service (YOLO11)</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">3.</span>Calls LLM service (Gemini)</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">4.</span>Merges results for Hybrid mode</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">5.</span>Returns unified AnalysisResult</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Layer Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LayerCard title="Presentation Layer" icon={<ServerIcon size={20} />} items={['React 19 with TypeScript', 'Tailwind CSS for styling', 'No manual mode selection', 'Real-time state management', 'React Router for navigation']} color="blue" />
        <LayerCard title="API Layer" icon={<ServerIcon size={20} />} items={['FastAPI with async support', '/analyze - Unified analysis', '/batch - Batch processing', '/reports - Analytics', 'JWT authentication']} color="emerald" />
        <LayerCard title="Service Layer" icon={<CpuIcon size={20} />} items={['ML: YOLO11 Medium model', 'LLM: Gemini 2.0 Flash', 'Batch: Storage polling', 'Assets: File management', 'Scene: Color/texture analysis']} color="purple" />
        <LayerCard title="Data Layer" icon={<DatabaseIcon size={20} />} items={['MySQL with SQLAlchemy ORM', 'Batch jobs tracking', 'Detection history', 'Multi-provider storage', 'Migration support']} color="orange" />
      </div>

      {/* Method Selection Logic */}
      <div className="bg-gray-800/50 rounded-lg p-6">
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <BotIcon size={24} className="text-blue-400" />
          Auto Method Selection Logic
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-2 px-3 text-emerald-400">Condition</th>
                <th className="text-left py-2 px-3 text-emerald-400">Selected Method</th>
                <th className="text-left py-2 px-3 text-emerald-400">Reason</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              <tr className="border-b border-gray-800"><td className="py-2 px-3">Small image + Low complexity</td><td className="py-2 px-3 text-purple-400 font-medium">ML Only</td><td className="py-2 px-3">Fast processing sufficient</td></tr>
              <tr className="border-b border-gray-800"><td className="py-2 px-3">High complexity or many objects</td><td className="py-2 px-3 text-emerald-400 font-medium">Hybrid</td><td className="py-2 px-3">Needs both accuracy and detail</td></tr>
              <tr className="border-b border-gray-800"><td className="py-2 px-3">Wildlife/nature scene</td><td className="py-2 px-3 text-blue-400 font-medium">LLM Only</td><td className="py-2 px-3">Species identification needed</td></tr>
              <tr className="border-b border-gray-800"><td className="py-2 px-3">Urban/industrial scene</td><td className="py-2 px-3 text-purple-400 font-medium">ML Only</td><td className="py-2 px-3">Known object types, fast</td></tr>
              <tr className="border-b border-gray-800"><td className="py-2 px-3">Contains text/signs</td><td className="py-2 px-3 text-blue-400 font-medium">LLM Only</td><td className="py-2 px-3">OCR capabilities</td></tr>
              <tr><td className="py-2 px-3">Unknown/default</td><td className="py-2 px-3 text-emerald-400 font-medium">Hybrid</td><td className="py-2 px-3">Best overall results</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const LayerCard: React.FC<{ title: string; icon: React.ReactNode; items: string[]; color: string }> = ({ title, icon, items, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'border-blue-500/30 bg-blue-900/10',
    emerald: 'border-emerald-500/30 bg-emerald-900/10',
    purple: 'border-purple-500/30 bg-purple-900/10',
    orange: 'border-orange-500/30 bg-orange-900/10',
  };
  return (
    <div className={`${colorClasses[color]} border rounded-lg p-4`}>
      <h4 className="font-bold text-white mb-2 flex items-center gap-2">{icon}{title}</h4>
      <ul className="space-y-1">
        {items.map((item, idx) => (
          <li key={idx} className="text-sm text-gray-300 flex items-start gap-2"><span className="text-emerald-400 mt-1">-</span>{item}</li>
        ))}
      </ul>
    </div>
  );
};

export default ArchitecturePage;
