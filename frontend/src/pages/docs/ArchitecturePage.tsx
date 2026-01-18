import React from 'react';

const ArchitecturePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4">🏗️ System Architecture</h1>
      
      {/* Architecture Diagram */}
      <div className="bg-gray-900 rounded-xl p-6 font-mono text-sm overflow-x-auto">
        <pre className="text-gray-300 whitespace-pre">
{`┌─────────────────────────────────────────────────────────────────────────────┐
│                            PRESENTATION LAYER                                │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         React Frontend (TypeScript)                    │  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │Detection│  │ Health  │  │ Reports │  │  Docs   │  │Training │   │  │
│  │   │  View   │  │  View   │  │  View   │  │  View   │  │  View   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                              API LAYER (FastAPI)                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │ /analyze│  │/mangrove│  │/training│  │/storage │  │  /auth  │   │  │
│  │   │   API   │  │   API   │  │   API   │  │   API   │  │   API   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                            SERVICE LAYER                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │
│  │   ML Service│  │  AI Service │  │  Mangrove   │  │    Training     │    │
│  │  (YOLO11)   │  │  (Gemini)   │  │   Service   │  │    Service      │    │
│  │             │  │             │  │             │  │                 │    │
│  │  - Object   │  │  - Scene    │  │  - Health   │  │  - Load Model   │    │
│  │    Detector │  │    Analysis │  │    Analysis │  │  - Train Model  │    │
│  │  - Health   │  │  - GPS      │  │  - Disease  │  │  - Evaluate     │    │
│  │    Classify │  │    Extract  │  │    Detect   │  │  - Export       │    │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘    │
├─────────────────────────────────────────────────────────────────────────────┤
│                             DATA LAYER                                       │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │         MySQL 8.0           │  │        Model Storage                 │  │
│  │  - Users, Missions          │  │  - YOLO weights (.pt)               │  │
│  │  - Detections               │  │  - ResNet checkpoints               │  │
│  │  - Mangrove Analysis        │  │  - Custom trained models            │  │
│  │  - Historical Data          │  │                                      │  │
│  └─────────────────────────────┘  └─────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘`}
        </pre>
      </div>

      {/* Layer Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LayerCard
          title="Presentation Layer"
          items={[
            'React 19 with TypeScript',
            'Tailwind CSS 4 for styling',
            'Component-based architecture',
            'Real-time state management',
            'React Router for navigation',
          ]}
          color="blue"
        />
        <LayerCard
          title="API Layer"
          items={[
            'FastAPI with async support',
            'RESTful endpoints',
            'JWT authentication',
            'OpenAPI documentation',
            'CORS enabled',
          ]}
          color="emerald"
        />
        <LayerCard
          title="Service Layer"
          items={[
            'ML Service (YOLO11, ResNet)',
            'AI Service (Gemini Vision)',
            'Processing pipelines',
            'Model orchestration',
            'Storage abstraction',
          ]}
          color="purple"
        />
        <LayerCard
          title="Data Layer"
          items={[
            'MySQL with SQLAlchemy ORM',
            'Model versioning & caching',
            'File storage management',
            'Migration support',
            'Multi-provider storage',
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
            title="Media Ingestion"
            description="Upload from local, S3, Google Drive, or Azure. Extract metadata (GPS, timestamps)."
          />
          <FlowStep
            step={2}
            title="AI Processing"
            description="Choose ML (YOLO11) or LLM (Gemini). Analyze scene, detect objects, assess environment."
          />
          <FlowStep
            step={3}
            title="Data Storage"
            description="Save detections, analysis results, and metadata to MySQL. Store files in configured storage."
          />
          <FlowStep
            step={4}
            title="Visualization"
            description="Display results, comparisons, and trends in React frontend with interactive charts."
          />
        </div>
      </div>
    </div>
  );
};

const LayerCard: React.FC<{ title: string; items: string[]; color: string }> = ({ title, items, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'border-blue-500/30 bg-blue-900/10',
    emerald: 'border-emerald-500/30 bg-emerald-900/10',
    purple: 'border-purple-500/30 bg-purple-900/10',
    orange: 'border-orange-500/30 bg-orange-900/10',
  };
  
  return (
    <div className={`${colorClasses[color]} border rounded-lg p-4`}>
      <h4 className="font-bold text-white mb-2">{title}</h4>
      <ul className="space-y-1">
        {items.map((item, idx) => (
          <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
            <span className="text-emerald-400 mt-1">•</span>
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
