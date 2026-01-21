/**
 * Documentation Page Component
 * Technical documentation and system architecture flow
 */
import React, { useState } from 'react';

type DocSection = 'overview' | 'architecture' | 'api' | 'models' | 'training' | 'flow';

const DocumentationPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<DocSection>('overview');

  const sections: { id: DocSection; title: string; icon: string }[] = [
    { id: 'overview', title: 'System Overview', icon: '📖' },
    { id: 'architecture', title: 'Architecture', icon: '🏗️' },
    { id: 'api', title: 'API Reference', icon: '🔌' },
    { id: 'models', title: 'ML Models', icon: '🧠' },
    { id: 'training', title: 'Training Guide', icon: '🎯' },
    { id: 'flow', title: 'Technical Flow', icon: '🔄' },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <span className="text-4xl">📚</span>
          Documentation
        </h2>
        <p className="text-gray-400">Technical documentation, system architecture, and API reference</p>
      </div>

      {/* Navigation Tabs */}
      <div className="glass-panel rounded-xl p-2 mb-6">
        <div className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                activeSection === section.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <span>{section.icon}</span>
              {section.title}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="glass-panel rounded-xl p-6">
        {activeSection === 'overview' && <OverviewSection />}
        {activeSection === 'architecture' && <ArchitectureSection />}
        {activeSection === 'api' && <APIReferenceSection />}
        {activeSection === 'models' && <MLModelsSection />}
        {activeSection === 'training' && <TrainingGuideSection />}
        {activeSection === 'flow' && <TechnicalFlowSection />}
      </div>
    </div>
  );
};

// Overview Section
const OverviewSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h3 className="text-2xl font-bold text-white mb-4">🌳 Image/Video Analysis - System Overview</h3>
      <p className="text-gray-300 leading-relaxed">
        Image/Video Analysis is an AI-powered analysis system for <span className="text-emerald-400 font-semibold">mangrove forest health monitoring</span> and <span className="text-emerald-400 font-semibold">wildlife detection</span> from drone imagery.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <FeatureCard
        icon="🔍"
        title="Object Detection"
        description="Detect animals, trees, and environmental features using AI-powered vision analysis."
      />
      <FeatureCard
        icon="🌳"
        title="Mangrove Health"
        description="Monitor forest health with disease detection, canopy analysis, and health scoring."
      />
      <FeatureCard
        icon="📊"
        title="Historical Analysis"
        description="Track changes over time with month-to-month comparison and trend analysis."
      />
    </div>

    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-3">Tech Stack</h4>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <TechBadge name="FastAPI" version="0.115" color="emerald" />
        <TechBadge name="React" version="19" color="blue" />
        <TechBadge name="Python" version="3.10+" color="yellow" />
        <TechBadge name="MySQL" version="8.0" color="orange" />
        <TechBadge name="Gemini AI" version="2.0 Flash" color="purple" />
        <TechBadge name="YOLO11" version="Nano" color="pink" />
        <TechBadge name="PyTorch" version="2.0" color="red" />
        <TechBadge name="Tailwind" version="4.0" color="cyan" />
      </div>
    </div>
  </div>
);

// Architecture Section
const ArchitectureSection: React.FC = () => (
  <div className="space-y-6">
    <h3 className="text-2xl font-bold text-white mb-4">🏗️ System Architecture</h3>
    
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
        ]}
        color="orange"
      />
    </div>
  </div>
);

// API Reference Section
const APIReferenceSection: React.FC = () => (
  <div className="space-y-6">
    <h3 className="text-2xl font-bold text-white mb-4">API Reference</h3>
    
    <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-4">
      <p className="text-emerald-300 text-sm">
        v3.0: Smart Analysis Engine auto-selects the optimal method (ML/LLM/Hybrid) based on image characteristics.
      </p>
    </div>
    
    <div className="space-y-4">
      <APIEndpointGroup
        title="Analysis Endpoints (Smart)"
        endpoints={[
          { method: 'POST', path: '/api/v1/analyze/image', description: 'Analyze image with auto method selection' },
          { method: 'POST', path: '/api/v1/analyze/video', description: 'Analyze video frames' },
          { method: 'GET', path: '/api/v1/analyze/methods', description: 'Get available analysis methods' },
        ]}
      />
      
      <APIEndpointGroup
        title="Batch Processing"
        endpoints={[
          { method: 'POST', path: '/api/v1/batch/analyze', description: 'Batch analyze uploaded files' },
          { method: 'POST', path: '/api/v1/batch/storage/{id}', description: 'Process files from cloud storage' },
          { method: 'GET', path: '/api/v1/batch/jobs/{id}', description: 'Get batch job status' },
        ]}
      />

      <APIEndpointGroup
        title="Reports & Analytics"
        endpoints={[
          { method: 'GET', path: '/api/v1/reports/dashboard', description: 'Get dashboard statistics' },
          { method: 'GET', path: '/api/v1/reports/detections', description: 'Get detection history' },
          { method: 'GET', path: '/api/v1/reports/export', description: 'Export data (CSV/JSON)' },
        ]}
      />

      <APIEndpointGroup
        title="ML Models"
        endpoints={[
          { method: 'GET', path: '/api/v1/ml/models', description: 'List available YOLO models' },
          { method: 'POST', path: '/api/v1/ml/models/load', description: 'Load a specific model' },
          { method: 'POST', path: '/api/v1/ml/models/train', description: 'Start model training' },
          { method: 'GET', path: '/api/v1/ml/models/train/{job_id}/status', description: 'Get training status' },
        ]}
      />
    </div>

    {/* Example Request */}
    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-3">Example Request (v3.0 - No Mode Selection)</h4>
      <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
        <pre className="text-emerald-400">
{`POST /api/v1/analyze/image
Content-Type: multipart/form-data

{
  "file": <image_file>,
  "mission_id": "mission-123456",
  "sensitivity": "medium"  // optional: low, medium, high
  // NOTE: Method auto-selected by Decision Engine
}`}
        </pre>
      </div>
    </div>
  </div>
);

// ML Models Section
const MLModelsSection: React.FC = () => (
  <div className="space-y-6">
    <h3 className="text-2xl font-bold text-white mb-4">ML Models</h3>
    
    <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-4">
      <p className="text-emerald-300 text-sm">
        The Decision Engine automatically selects the optimal model based on image characteristics.
      </p>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <ModelCard
        name="YOLO11 Medium (Default)"
        description="Balanced object detection with good accuracy and speed"
        specs={[
          { label: 'Framework', value: 'Ultralytics YOLO11' },
          { label: 'Model Size', value: 'Medium (yolo11m.pt) - 38MB' },
          { label: 'Classes', value: '80 COCO classes' },
          { label: 'Inference', value: '~20ms on MPS' },
        ]}
        status="active"
      />
      
      <ModelCard
        name="YOLO11 Nano"
        description="Fast object detection optimized for speed"
        specs={[
          { label: 'Framework', value: 'Ultralytics YOLO11' },
          { label: 'Model Size', value: 'Nano (yolo11n.pt) - 6.2MB' },
          { label: 'Classes', value: '80 COCO classes' },
          { label: 'Inference', value: '~10ms on MPS' },
        ]}
        status="active"
      />
      
      <ModelCard
        name="Gemini Vision AI"
        description="Google's multimodal AI for comprehensive scene analysis"
        specs={[
          { label: 'Model', value: 'gemini-2.0-flash-exp' },
          { label: 'Type', value: 'Cloud API' },
          { label: 'Features', value: 'Scene understanding, species ID' },
          { label: 'Cost', value: '~$0.002-0.003/image' },
        ]}
        status="cloud"
      />

      <ModelCard
        name="Custom Training"
        description="Train custom models on your own dataset"
        specs={[
          { label: 'Supported', value: 'YOLO, ResNet, Custom' },
          { label: 'Data', value: 'Upload labeled images' },
          { label: 'Hardware', value: 'MPS, CUDA, CPU' },
          { label: 'Export', value: '.pt, ONNX' },
        ]}
        status="training"
      />
    </div>

    {/* Model Pipeline */}
    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-3">Model Pipeline</h4>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="bg-blue-600 text-white px-3 py-1 rounded-lg">Image Input</span>
        <span className="text-gray-500">→</span>
        <span className="bg-purple-600 text-white px-3 py-1 rounded-lg">Preprocessing</span>
        <span className="text-gray-500">→</span>
        <span className="bg-emerald-600 text-white px-3 py-1 rounded-lg">Model Inference</span>
        <span className="text-gray-500">→</span>
        <span className="bg-orange-600 text-white px-3 py-1 rounded-lg">Post-processing</span>
        <span className="text-gray-500">→</span>
        <span className="bg-cyan-600 text-white px-3 py-1 rounded-lg">Results</span>
      </div>
    </div>
  </div>
);

// Technical Flow Section
const TechnicalFlowSection: React.FC = () => (
  <div className="space-y-6">
    <h3 className="text-2xl font-bold text-white mb-4">🔄 Technical Flow</h3>
    
    {/* Object Detection Flow */}
    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-4">Object Detection Flow</h4>
      <div className="bg-gray-900 rounded-xl p-4 font-mono text-xs overflow-x-auto">
        <pre className="text-gray-300 whitespace-pre">
{`┌──────────────────────────────────────────────────────────────────────────┐
│                       OBJECT DETECTION PIPELINE                           │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│   ┌─────────┐     ┌─────────────┐     ┌─────────────────────────────┐   │
│   │  User   │────▶│   Upload    │────▶│   Analysis Mode Selection   │   │
│   │ Action  │     │   Media     │     │   ┌─────────┐ ┌─────────┐  │   │
│   └─────────┘     └─────────────┘     │   │   LLM   │ │   ML    │  │   │
│                                        │   │ Gemini  │ │ YOLO11  │  │   │
│                                        │   └────┬────┘ └────┬────┘  │   │
│                                        └────────┼───────────┼───────┘   │
│                                                 │           │           │
│                         ┌───────────────────────┘           │           │
│                         ▼                                   ▼           │
│   ┌─────────────────────────────────┐   ┌─────────────────────────────┐ │
│   │        Gemini AI Service        │   │       ML Service            │ │
│   │  - Comprehensive scene analysis │   │  - Fast object detection    │ │
│   │  - Behavior recognition         │   │  - Bounding boxes           │ │
│   │  - Ecological assessment        │   │  - Real-time inference      │ │
│   │  - Structured JSON output       │   │  - Local processing         │ │
│   └───────────────┬─────────────────┘   └─────────────┬───────────────┘ │
│                   │                                   │                 │
│                   └─────────────┬─────────────────────┘                 │
│                                 ▼                                       │
│                   ┌─────────────────────────┐                          │
│                   │     DetectionResult     │                          │
│                   │  - scene_summary        │                          │
│                   │  - primary_objects      │                          │
│                   │  - environment          │                          │
│                   │  - bounding_boxes       │                          │
│                   │  - confidence           │                          │
│                   └───────────┬─────────────┘                          │
│                               ▼                                         │
│                   ┌─────────────────────────┐                          │
│                   │   Save to Database &    │                          │
│                   │   Return to Frontend    │                          │
│                   └─────────────────────────┘                          │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘`}
        </pre>
      </div>
    </div>

    {/* Mangrove Analysis Flow */}
    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-4">Mangrove Health Analysis Flow</h4>
      <div className="bg-gray-900 rounded-xl p-4 font-mono text-xs overflow-x-auto">
        <pre className="text-gray-300 whitespace-pre">
{`┌──────────────────────────────────────────────────────────────────────────┐
│                    MANGROVE HEALTH ANALYSIS PIPELINE                      │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│   ┌─────────┐                                                            │
│   │ Upload  │                                                            │
│   │ Image   │                                                            │
│   └────┬────┘                                                            │
│        │                                                                  │
│        ▼                                                                  │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                    MangroveAIService                             │   │
│   │                                                                  │   │
│   │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐       │   │
│   │  │  Tree Count   │  │Health Analysis│  │Disease Detect │       │   │
│   │  │  & Canopy     │  │  & Scoring    │  │  & Severity   │       │   │
│   │  └───────────────┘  └───────────────┘  └───────────────┘       │   │
│   │                                                                  │   │
│   │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐       │   │
│   │  │ Leaf Color    │  │ Defoliation   │  │ Environmental │       │   │
│   │  │ Distribution  │  │  Analysis     │  │ Observations  │       │   │
│   │  └───────────────┘  └───────────────┘  └───────────────┘       │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│        │                                                                  │
│        ▼                                                                  │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                  MangroveDetectionResult                         │   │
│   │  - tree_count, canopy_density                                    │   │
│   │  - health_status, health_score (0-100)                          │   │
│   │  - diseases_detected, disease_severity                          │   │
│   │  - leaf_color_distribution (green/yellow/brown %)               │   │
│   │  - defoliation_percentage, water_level                          │   │
│   │  - human_impact, storm_damage                                    │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│        │                                                                  │
│        ▼                                                                  │
│   ┌───────────────────┐     ┌───────────────────────────────────────┐   │
│   │  Historical       │────▶│  Compare with baseline if area set    │   │
│   │  Comparison       │     │  Generate alerts & recommendations     │   │
│   └───────────────────┘     └───────────────────────────────────────┘   │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘`}
        </pre>
      </div>
    </div>

    {/* Model Training Flow */}
    <div className="bg-gray-800/50 rounded-lg p-4">
      <h4 className="text-lg font-bold text-white mb-4">Model Training Flow</h4>
      <div className="flex flex-wrap items-center gap-4 p-4">
        <FlowStep step={1} title="Upload Dataset" description="Labeled images with annotations" />
        <FlowArrow />
        <FlowStep step={2} title="Configure Training" description="Select model, epochs, batch size" />
        <FlowArrow />
        <FlowStep step={3} title="Train Model" description="GPU/MPS accelerated training" />
        <FlowArrow />
        <FlowStep step={4} title="Evaluate" description="Validation metrics & accuracy" />
        <FlowArrow />
        <FlowStep step={5} title="Deploy" description="Export and activate model" />
      </div>
    </div>
  </div>
);

// Training Guide Section
const TrainingGuideSection: React.FC = () => (
  <div className="space-y-6">
    <h3 className="text-2xl font-bold text-white mb-4">🎯 ML Model Training Guide</h3>
    
    <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mb-6">
      <p className="text-blue-300 text-sm">
        This guide covers how to train and fine-tune ML models for wildlife detection and mangrove health classification.
      </p>
    </div>

    {/* Getting Started */}
    <div className="space-y-4">
      <h4 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">1</span>
        Getting Started
      </h4>
      
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Prerequisites</h5>
        <ul className="space-y-2 text-sm text-gray-300">
          <li className="flex items-start gap-2">
            <span className="text-emerald-400 mt-1">✓</span>
            <span><strong>Python 3.10+</strong> with PyTorch 2.0 installed</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400 mt-1">✓</span>
            <span><strong>Hardware</strong>: Apple Silicon (MPS), NVIDIA GPU (CUDA), or CPU</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400 mt-1">✓</span>
            <span><strong>Storage</strong>: At least 10GB for models and training data</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400 mt-1">✓</span>
            <span><strong>Dataset</strong>: Labeled images in COCO or custom format</span>
          </li>
        </ul>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Supported Models</h5>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-gray-900/50 rounded-lg p-3 border border-purple-500/30">
            <div className="text-purple-400 font-bold text-sm mb-1">YOLO11 Object Detector</div>
            <p className="text-xs text-gray-400">For detecting animals, trees, structures</p>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3 border border-emerald-500/30">
            <div className="text-emerald-400 font-bold text-sm mb-1">Mangrove Health Classifier</div>
            <p className="text-xs text-gray-400">ResNet50-based health classification</p>
          </div>
        </div>
      </div>
    </div>

    {/* Preparing Dataset */}
    <div className="space-y-4">
      <h4 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">2</span>
        Preparing Your Dataset
      </h4>
      
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Dataset Format for Object Detection (YOLO)</h5>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto mb-3">
          <pre className="text-emerald-400">
{`dataset/
├── images/
│   ├── train/
│   │   ├── image_001.jpg
│   │   ├── image_002.jpg
│   │   └── ...
│   └── val/
│       ├── image_100.jpg
│       └── ...
├── labels/
│   ├── train/
│   │   ├── image_001.txt  # YOLO format: class x_center y_center width height
│   │   └── ...
│   └── val/
│       └── ...
└── data.yaml  # Dataset configuration`}
          </pre>
        </div>
        <p className="text-sm text-gray-400">
          Each label file contains one line per object: <code className="text-emerald-400">class_id x_center y_center width height</code> (normalized 0-1)
        </p>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Dataset Format for Health Classification</h5>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto mb-3">
          <pre className="text-emerald-400">
{`dataset/
├── train/
│   ├── healthy/
│   │   ├── img_001.jpg
│   │   └── ...
│   ├── stressed/
│   │   └── ...
│   ├── declining/
│   │   └── ...
│   └── dead/
│       └── ...
└── val/
    ├── healthy/
    ├── stressed/
    ├── declining/
    └── dead/`}
          </pre>
        </div>
        <p className="text-sm text-gray-400">
          Organize images into folders by class name. Recommended: 80% train, 20% validation split.
        </p>
      </div>

      <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
        <h5 className="text-yellow-400 font-bold text-sm mb-2">💡 Tips for Better Results</h5>
        <ul className="text-sm text-gray-300 space-y-1">
          <li>• Use at least <strong>500+ images</strong> per class for classification</li>
          <li>• Include diverse lighting conditions and angles</li>
          <li>• Balance your dataset (similar number of images per class)</li>
          <li>• Use data augmentation to expand limited datasets</li>
        </ul>
      </div>
    </div>

    {/* Training Process */}
    <div className="space-y-4">
      <h4 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">3</span>
        Training Process
      </h4>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Using the Training Interface</h5>
        <ol className="space-y-3 text-sm text-gray-300">
          <li className="flex items-start gap-3">
            <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
            <div>
              <strong>Navigate to Training Tab</strong>: Click the 🧠 Training button in the navigation
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
            <div>
              <strong>Select Model</strong>: Choose YOLO11 for object detection or Mangrove Health for classification
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
            <div>
              <strong>Configure Training</strong>:
              <ul className="mt-1 ml-4 text-gray-400 text-xs space-y-1">
                <li>• Epochs: 10-100 (more = better accuracy, longer training)</li>
                <li>• Batch Size: 16-64 (higher = faster, more memory)</li>
                <li>• Learning Rate: 0.001-0.01 (lower = more stable)</li>
                <li>• Validation Split: 0.2 (20% for validation)</li>
              </ul>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">4</span>
            <div>
              <strong>Upload Dataset</strong>: Upload your labeled images or a ZIP archive
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">5</span>
            <div>
              <strong>Start Training</strong>: Monitor progress via the live dashboard
            </div>
          </li>
        </ol>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Training via Command Line</h5>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto">
          <pre className="text-emerald-400">
{`# For YOLO11 Object Detection
cd backend
python -m app.services.train_yolo \\
  --data /path/to/data.yaml \\
  --epochs 50 \\
  --batch 32 \\
  --imgsz 640

# For Mangrove Health Classifier
python -m app.services.train_classifier \\
  --data /path/to/dataset \\
  --epochs 30 \\
  --batch 16 \\
  --lr 0.001`}
          </pre>
        </div>
      </div>
    </div>

    {/* Fine-tuning */}
    <div className="space-y-4">
      <h4 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">4</span>
        Fine-Tuning Pre-trained Models
      </h4>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">When to Fine-Tune</h5>
        <ul className="space-y-2 text-sm text-gray-300">
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">→</span>
            <span>You have a <strong>small dataset</strong> (100-1000 images)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">→</span>
            <span>Your domain is <strong>similar to pre-training data</strong></span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">→</span>
            <span>You need <strong>faster training</strong> with good results</span>
          </li>
        </ul>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Fine-Tuning Strategy</h5>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3">
            <div className="text-blue-400 font-bold text-sm mb-2">Feature Extraction</div>
            <p className="text-xs text-gray-400">Freeze base layers, train only classifier head</p>
            <p className="text-xs text-gray-500 mt-2">Best for: Very small datasets</p>
          </div>
          <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3">
            <div className="text-purple-400 font-bold text-sm mb-2">Partial Fine-Tuning</div>
            <p className="text-xs text-gray-400">Freeze early layers, train later layers + head</p>
            <p className="text-xs text-gray-500 mt-2">Best for: Medium datasets</p>
          </div>
          <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-3">
            <div className="text-emerald-400 font-bold text-sm mb-2">Full Fine-Tuning</div>
            <p className="text-xs text-gray-400">Train all layers with lower learning rate</p>
            <p className="text-xs text-gray-500 mt-2">Best for: Large datasets</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Recommended Hyperparameters</h5>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-900">
              <tr>
                <th className="text-left text-gray-400 p-2 rounded-tl">Parameter</th>
                <th className="text-left text-gray-400 p-2">Small Dataset</th>
                <th className="text-left text-gray-400 p-2">Medium Dataset</th>
                <th className="text-left text-gray-400 p-2 rounded-tr">Large Dataset</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              <tr className="border-b border-gray-700">
                <td className="p-2 font-medium">Epochs</td>
                <td className="p-2">10-20</td>
                <td className="p-2">30-50</td>
                <td className="p-2">50-100</td>
              </tr>
              <tr className="border-b border-gray-700">
                <td className="p-2 font-medium">Learning Rate</td>
                <td className="p-2">0.0001</td>
                <td className="p-2">0.001</td>
                <td className="p-2">0.01</td>
              </tr>
              <tr className="border-b border-gray-700">
                <td className="p-2 font-medium">Batch Size</td>
                <td className="p-2">8-16</td>
                <td className="p-2">16-32</td>
                <td className="p-2">32-64</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">Freeze Layers</td>
                <td className="p-2">All but head</td>
                <td className="p-2">First 50%</td>
                <td className="p-2">None</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Export & Deploy */}
    <div className="space-y-4">
      <h4 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">5</span>
        Export & Deployment
      </h4>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Export Formats</h5>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-gray-900/50 rounded-lg p-3">
            <div className="text-white font-bold text-sm mb-1">.pt (PyTorch)</div>
            <p className="text-xs text-gray-400">Native format, best for inference with PyTorch</p>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3">
            <div className="text-white font-bold text-sm mb-1">.onnx (ONNX)</div>
            <p className="text-xs text-gray-400">Cross-platform, runs on many frameworks</p>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3">
            <div className="text-white font-bold text-sm mb-1">TorchScript</div>
            <p className="text-xs text-gray-400">Optimized for production deployment</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4">
        <h5 className="text-md font-bold text-white mb-3">Activating Trained Model</h5>
        <ol className="space-y-2 text-sm text-gray-300">
          <li>1. Export your trained model from the Training interface</li>
          <li>2. Copy the .pt file to <code className="text-emerald-400">~/.ecoscan_models/</code></li>
          <li>3. Register the model in the Models tab</li>
          <li>4. Load and use for inference</li>
        </ol>
      </div>
    </div>

    {/* Troubleshooting */}
    <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
      <h4 className="text-red-400 font-bold text-md mb-3">🔧 Troubleshooting</h4>
      <div className="space-y-3 text-sm">
        <div>
          <p className="text-white font-medium">Out of Memory Error</p>
          <p className="text-gray-400 text-xs">Reduce batch size or image resolution</p>
        </div>
        <div>
          <p className="text-white font-medium">Loss Not Decreasing</p>
          <p className="text-gray-400 text-xs">Try lower learning rate, check data quality, add augmentation</p>
        </div>
        <div>
          <p className="text-white font-medium">Overfitting (high train acc, low val acc)</p>
          <p className="text-gray-400 text-xs">Add dropout, use data augmentation, reduce model size, early stopping</p>
        </div>
      </div>
    </div>
  </div>
);

// Helper Components
const FeatureCard: React.FC<{ icon: string; title: string; description: string }> = ({ icon, title, description }) => (
  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:border-emerald-500/50 transition-colors">
    <div className="text-3xl mb-2">{icon}</div>
    <h4 className="text-lg font-bold text-white mb-1">{title}</h4>
    <p className="text-sm text-gray-400">{description}</p>
  </div>
);

const TechBadge: React.FC<{ name: string; version: string; color: string }> = ({ name, version, color }) => {
  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30',
    blue: 'bg-blue-600/20 text-blue-400 border-blue-500/30',
    yellow: 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30',
    orange: 'bg-orange-600/20 text-orange-400 border-orange-500/30',
    purple: 'bg-purple-600/20 text-purple-400 border-purple-500/30',
    pink: 'bg-pink-600/20 text-pink-400 border-pink-500/30',
    red: 'bg-red-600/20 text-red-400 border-red-500/30',
    cyan: 'bg-cyan-600/20 text-cyan-400 border-cyan-500/30',
  };
  
  return (
    <div className={`${colorClasses[color]} border rounded-lg px-3 py-2 text-center`}>
      <div className="font-bold text-sm">{name}</div>
      <div className="text-xs opacity-80">{version}</div>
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

const APIEndpointGroup: React.FC<{ title: string; endpoints: Array<{ method: string; path: string; description: string }> }> = ({ title, endpoints }) => (
  <div className="bg-gray-800/50 rounded-lg p-4">
    <h4 className="text-lg font-bold text-white mb-3">{title}</h4>
    <div className="space-y-2">
      {endpoints.map((endpoint, idx) => (
        <div key={idx} className="flex items-start gap-3 text-sm">
          <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
            endpoint.method === 'GET' ? 'bg-blue-600' :
            endpoint.method === 'POST' ? 'bg-emerald-600' :
            endpoint.method === 'PUT' ? 'bg-yellow-600' :
            'bg-red-600'
          } text-white`}>
            {endpoint.method}
          </span>
          <code className="text-emerald-400 font-mono">{endpoint.path}</code>
          <span className="text-gray-400">- {endpoint.description}</span>
        </div>
      ))}
    </div>
  </div>
);

const ModelCard: React.FC<{ name: string; description: string; specs: Array<{ label: string; value: string }>; status: string }> = ({ name, description, specs, status }) => {
  const statusColors: Record<string, string> = {
    active: 'bg-emerald-600 text-white',
    cloud: 'bg-blue-600 text-white',
    training: 'bg-purple-600 text-white',
    inactive: 'bg-gray-600 text-white',
  };
  
  return (
    <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-white">{name}</h4>
        <span className={`${statusColors[status]} px-2 py-0.5 rounded text-xs font-bold`}>
          {status.toUpperCase()}
        </span>
      </div>
      <p className="text-sm text-gray-400 mb-3">{description}</p>
      <div className="space-y-1">
        {specs.map((spec, idx) => (
          <div key={idx} className="flex justify-between text-xs">
            <span className="text-gray-500">{spec.label}</span>
            <span className="text-gray-300 font-medium">{spec.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const FlowStep: React.FC<{ step: number; title: string; description: string }> = ({ step, title, description }) => (
  <div className="text-center">
    <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold mx-auto mb-2">
      {step}
    </div>
    <div className="text-sm font-bold text-white">{title}</div>
    <div className="text-xs text-gray-400 max-w-[100px]">{description}</div>
  </div>
);

const FlowArrow: React.FC = () => (
  <div className="text-gray-500 text-xl">→</div>
);

export default DocumentationPage;

