import React from 'react';
import {
  ZapIcon,
  CpuIcon,
  BotIcon,
  DatabaseIcon,
  ServerIcon,
} from '../../components/icons/Icons';

const ArchitecturePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
        <ServerIcon size={32} className="text-emerald-400" />
        System Architecture
      </h1>
      
      {/* Architecture Diagram */}
      <div className="bg-gray-900 rounded-xl p-6 font-mono text-sm overflow-x-auto">
        <pre className="text-gray-300 whitespace-pre">
{`┌─────────────────────────────────────────────────────────────────────────────┐
│                            PRESENTATION LAYER                                │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         React Frontend (TypeScript)                    │  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │Detection│  │Compare  │  │ Reports │  │  Docs   │  │ Storage │   │  │
│  │   │  View   │  │  View   │  │  View   │  │  View   │  │  View   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                              API LAYER (FastAPI)                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │/analyze │  │ /batch  │  │/reports │  │/storage │  │  /auth  │   │  │
│  │   │   API   │  │   API   │  │   API   │  │   API   │  │   API   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                            CORE LAYER (Smart Engine)                         │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │ ┌────────────────────┐     ┌────────────────────────────────────────┐ │ │
│  │ │   Decision Engine  │────▶│       Analysis Orchestrator            │ │ │
│  │ │                    │     │                                        │ │ │
│  │ │  - Image Analysis  │     │  - Coordinates ML + LLM               │ │ │
│  │ │  - Method Selection│     │  - Merges Results                     │ │ │
│  │ │  - Complexity Score│     │  - Saves to Database                  │ │ │
│  │ └────────────────────┘     └────────────────────────────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────┤
│                            SERVICE LAYER                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │
│  │   ML Service│  │  LLM Service│  │    Batch    │  │     Assets      │    │
│  │  (YOLO11)   │  │  (Gemini)   │  │  Processing │  │    Manager      │    │
│  │             │  │             │  │             │  │                 │    │
│  │  - Detector │  │  - Vision   │  │  - Processor│  │  - File Store   │    │
│  │  - Scene    │  │    Analysis │  │  - Poller   │  │  - Thumbnails   │    │
│  │    Analyzer │  │  - Prompts  │  │  - Scheduler│  │  - Metadata     │    │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘    │
├─────────────────────────────────────────────────────────────────────────────┤
│                             DATA LAYER                                       │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │         MySQL 8.0           │  │        Cloud Storage                 │  │
│  │  - Detections               │  │  - AWS S3                           │  │
│  │  - Batch Jobs               │  │  - Google Cloud Storage             │  │
│  │  - Missions                 │  │  - Azure Blob                       │  │
│  │  - Storage Configs          │  │  - Google Drive                     │  │
│  └─────────────────────────────┘  └─────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘`}
        </pre>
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
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">1.</span>
                Analyzes image size, complexity
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">2.</span>
                Detects color distribution (HSV)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">3.</span>
                Calculates edge density
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">4.</span>
                Infers scene type (urban/nature)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">5.</span>
                Returns: ML, LLM, or Hybrid
              </li>
            </ul>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h4 className="font-bold text-white mb-2">Analysis Orchestrator</h4>
            <ul className="text-sm text-gray-300 space-y-1">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">1.</span>
                Receives decision from engine
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">2.</span>
                Calls ML service (YOLO11)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">3.</span>
                Calls LLM service (Gemini)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">4.</span>
                Merges results for Hybrid mode
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">5.</span>
                Returns unified AnalysisResult
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Layer Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LayerCard
          title="Presentation Layer"
          icon={<ServerIcon size={20} />}
          items={[
            'React 19 with TypeScript',
            'Tailwind CSS for styling',
            'No manual mode selection',
            'Real-time state management',
            'React Router for navigation',
          ]}
          color="blue"
        />
        <LayerCard
          title="API Layer"
          icon={<ServerIcon size={20} />}
          items={[
            'FastAPI with async support',
            '/analyze - Unified analysis',
            '/batch - Batch processing',
            '/reports - Analytics',
            'JWT authentication',
          ]}
          color="emerald"
        />
        <LayerCard
          title="Service Layer"
          icon={<CpuIcon size={20} />}
          items={[
            'ML: YOLO11 Medium model',
            'LLM: Gemini 2.0 Flash',
            'Batch: Storage polling',
            'Assets: File management',
            'Scene: Color/texture analysis',
          ]}
          color="purple"
        />
        <LayerCard
          title="Data Layer"
          icon={<DatabaseIcon size={20} />}
          items={[
            'MySQL with SQLAlchemy ORM',
            'Batch jobs tracking',
            'Detection history',
            'Multi-provider storage',
            'Migration support',
          ]}
          color="orange"
        />
      </div>

      {/* Data Flow */}
      <div className="bg-gray-800/50 rounded-lg p-6">
        <h3 className="text-xl font-bold text-white mb-4">Data Flow</h3>
        <div className="space-y-4">
          <FlowStep
            step={1}
            title="Media Upload"
            description="Image uploaded via frontend or batch processor polls cloud storage for new files."
          />
          <FlowStep
            step={2}
            title="Smart Analysis"
            description="Decision Engine analyzes image characteristics and selects optimal method (ML/LLM/Hybrid)."
          />
          <FlowStep
            step={3}
            title="Processing"
            description="Orchestrator coordinates ML (YOLO11) and/or LLM (Gemini) based on decision. Results merged for Hybrid."
          />
          <FlowStep
            step={4}
            title="Storage"
            description="Detections, bounding boxes, and metadata saved to MySQL. Files stored in configured storage."
          />
          <FlowStep
            step={5}
            title="Visualization"
            description="Results displayed with method used, decision factors, and detailed analysis in React frontend."
          />
        </div>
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
              <tr className="border-b border-gray-800">
                <td className="py-2 px-3">Small image + Low complexity</td>
                <td className="py-2 px-3 text-purple-400 font-medium">ML Only</td>
                <td className="py-2 px-3">Fast processing sufficient</td>
              </tr>
              <tr className="border-b border-gray-800">
                <td className="py-2 px-3">High complexity or many objects</td>
                <td className="py-2 px-3 text-emerald-400 font-medium">Hybrid</td>
                <td className="py-2 px-3">Needs both accuracy and detail</td>
              </tr>
              <tr className="border-b border-gray-800">
                <td className="py-2 px-3">Wildlife/nature scene</td>
                <td className="py-2 px-3 text-blue-400 font-medium">LLM Only</td>
                <td className="py-2 px-3">Species identification needed</td>
              </tr>
              <tr className="border-b border-gray-800">
                <td className="py-2 px-3">Urban/industrial scene</td>
                <td className="py-2 px-3 text-purple-400 font-medium">ML Only</td>
                <td className="py-2 px-3">Known object types, fast</td>
              </tr>
              <tr className="border-b border-gray-800">
                <td className="py-2 px-3">Contains text/signs</td>
                <td className="py-2 px-3 text-blue-400 font-medium">LLM Only</td>
                <td className="py-2 px-3">OCR capabilities</td>
              </tr>
              <tr>
                <td className="py-2 px-3">Unknown/default</td>
                <td className="py-2 px-3 text-emerald-400 font-medium">Hybrid</td>
                <td className="py-2 px-3">Best overall results</td>
              </tr>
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
      <h4 className="font-bold text-white mb-2 flex items-center gap-2">
        {icon}
        {title}
      </h4>
      <ul className="space-y-1">
        {items.map((item, idx) => (
          <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
            <span className="text-emerald-400 mt-1">-</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

const FlowStep: React.FC<{ step: number; title: string; description: string }> = ({ step, title, description }) => (
  <div className="flex items-start gap-4">
    <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
      {step}
    </div>
    <div>
      <h4 className="text-lg font-bold text-white mb-1">{title}</h4>
      <p className="text-sm text-gray-400">{description}</p>
    </div>
  </div>
);

export default ArchitecturePage;
