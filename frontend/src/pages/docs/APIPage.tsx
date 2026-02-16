import React from 'react';
import { CodeIcon, ZapIcon } from '../../components/icons/Icons';
import { BACKEND_BASE, SWAGGER_URL } from './config';

const APIPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
        <CodeIcon size={32} className="text-emerald-400" />
        API Reference
      </h1>
      
      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-blue-300 text-sm">
          All API endpoints are available at <code className="bg-gray-900 px-2 py-1 rounded">{BACKEND_BASE}/api/v1</code>
        </p>
        <p className="text-blue-300 text-sm mt-2">
          Interactive API documentation: <a href={SWAGGER_URL} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{SWAGGER_URL}</a>
        </p>
      </div>

      {/* Smart Analysis Note */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <ZapIcon size={20} className="text-emerald-400" />
          <span className="font-bold text-emerald-400">Smart Analysis (v4.1)</span>
        </div>
        <p className="text-sm text-gray-300">
          The analysis endpoints now use automatic method selection. The Decision Engine analyzes image characteristics 
          and selects the optimal method (ML, LLM, or Hybrid). No <code className="text-emerald-400">analysis_mode</code> parameter required.
        </p>
      </div>

      <div className="space-y-4">
        <APIEndpointGroup
          title="Auth"
          endpoints={[
            { method: 'POST', path: '/api/v1/auth/login', description: 'Login (cookie-based session)' },
            { method: 'POST', path: '/api/v1/auth/logout', description: 'Logout' },
            { method: 'GET', path: '/api/v1/auth/me', description: 'Get current user' },
          ]}
        />

        <APIEndpointGroup
          title="Analysis Endpoints (Unified)"
          endpoints={[
            { method: 'POST', path: '/api/v1/analyze/image', description: 'Analyze image with auto method selection' },
            { method: 'POST', path: '/api/v1/analyze/video', description: 'Analyze video frames with auto method selection' },
            { method: 'POST', path: '/api/v1/analyze/batch', description: 'Batch process multiple images' },
            { method: 'GET', path: '/api/v1/analyze/methods', description: 'Get available analysis methods info' },
            { method: 'GET', path: '/api/v1/analyze/history', description: 'Get analysis history' },
          ]}
        />
        
        <APIEndpointGroup
          title="Batch Processing"
          endpoints={[
            { method: 'POST', path: '/api/v1/batch/analyze', description: 'Batch analyze uploaded files' },
            { method: 'POST', path: '/api/v1/batch/storage/{id}', description: 'Process files from cloud storage' },
            { method: 'GET', path: '/api/v1/batch/jobs/{id}', description: 'Get batch job status' },
            { method: 'DELETE', path: '/api/v1/batch/jobs/{id}', description: 'Cancel batch job' },
            { method: 'POST', path: '/api/v1/batch/poll/{id}', description: 'Poll storage for new files' },
          ]}
        />

        <APIEndpointGroup
          title="Environment & Comparison"
          endpoints={[
            { method: 'POST', path: '/api/v1/environment/analyze/image', description: 'Analyze environment from image' },
            { method: 'POST', path: '/api/v1/environment/compare/images', description: 'Compare two images for changes' },
            { method: 'GET', path: '/api/v1/environment/comparisons', description: 'List all comparisons' },
            { method: 'GET', path: '/api/v1/environment/analyses', description: 'List all environment analyses' },
          ]}
        />

        <APIEndpointGroup
          title="Reports & Analytics"
          endpoints={[
            { method: 'GET', path: '/api/v1/reports/dashboard', description: 'Get dashboard statistics' },
            { method: 'GET', path: '/api/v1/reports/detections', description: 'Get detection history with filters' },
            { method: 'GET', path: '/api/v1/reports/missions', description: 'Get mission reports' },
            { method: 'GET', path: '/api/v1/reports/comparisons', description: 'Get comparison reports' },
            { method: 'GET', path: '/api/v1/reports/export', description: 'Export data (CSV/JSON)' },
          ]}
        />

        <APIEndpointGroup
          title="Storage Endpoints"
          endpoints={[
            { method: 'GET', path: '/api/v1/storage/configs', description: 'List storage configurations' },
            { method: 'POST', path: '/api/v1/storage/configs', description: 'Create storage configuration' },
            { method: 'GET', path: '/api/v1/storage/{id}/list', description: 'List files from storage' },
            { method: 'POST', path: '/api/v1/storage/{id}/import', description: 'Import files from storage' },
          ]}
        />

        <APIEndpointGroup
          title="ML Models"
          endpoints={[
            { method: 'GET', path: '/api/v1/ml/models', description: 'List available YOLO models' },
            { method: 'POST', path: '/api/v1/ml/models/load', description: 'Load a specific model' },
            { method: 'GET', path: '/api/v1/ml/models/info', description: 'Get loaded models info' },
          ]}
        />

        <APIEndpointGroup
          title="Batch Scheduler"
          endpoints={[
            { method: 'GET', path: '/api/v1/batch/scheduler/tasks', description: 'List scheduled tasks' },
            { method: 'POST', path: '/api/v1/batch/scheduler/tasks', description: 'Create polling task' },
            { method: 'PUT', path: '/api/v1/batch/scheduler/tasks/{id}/pause', description: 'Pause task' },
            { method: 'PUT', path: '/api/v1/batch/scheduler/tasks/{id}/resume', description: 'Resume task' },
            { method: 'DELETE', path: '/api/v1/batch/scheduler/tasks/{id}', description: 'Delete task' },
          ]}
        />
      </div>

      {/* Example Request - Updated */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Example Request (v4.1 - No Mode Selection)</h4>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-emerald-400">
{`POST /api/v1/analyze/image
Content-Type: multipart/form-data

{
  "file": <image_file>,
  "mission_id": "mission-123456",
  "sensitivity": "medium"     // optional: low, medium, high
  // NOTE: No analysis_mode needed - auto-selected by Decision Engine
}`}
          </pre>
        </div>
      </div>

      {/* Response Example - Updated */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Example Response (with Decision Info)</h4>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-gray-300">
{`{
  "success": true,
  "detection": {
    "id": "det-123",
    "scene_summary": "Aerial view showing forest landscape...",
    "primary_objects": {
      "animals": [...],
      "trees": {...}
    },
    "environment": {
      "scene_type": "forest",
      "vegetation_coverage": "dense"
    },
    "confidence": 0.92,
    "bounding_boxes": [...],
    "decision_method": "hybrid",
    "image_complexity": 0.65,
    "timestamp": "2026-01-19T10:30:00Z"
  },
  "analysis_method": "hybrid",
  "decision_factors": {
    "complexity": 0.65,
    "scene_type": "nature",
    "estimated_objects": 5
  },
  "message": "Image analysis completed using HYBRID mode (auto-selected)"
}`}
          </pre>
        </div>
      </div>

      {/* Batch Processing Example */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Batch Processing Example</h4>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-emerald-400">
{`POST /api/v1/batch/analyze
Content-Type: multipart/form-data

{
  "files": [<image1>, <image2>, <image3>],
  "mission_id": "batch-mission-001"  // optional
}

Response:
{
  "success": true,
  "job_id": "job-abc123",
  "total_files": 3,
  "processed_files": 3,
  "failed_files": 0,
  "detections": [...],
  "duration_seconds": 5.2
}`}
          </pre>
        </div>
      </div>
    </div>
  );
};

const APIEndpointGroup: React.FC<{ title: string; endpoints: Array<{ method: string; path: string; description: string }> }> = ({ title, endpoints }) => (
  <div className="bg-gray-800/50 rounded-lg p-4">
    <h4 className="text-lg font-bold text-white mb-3">{title}</h4>
    <div className="space-y-2">
      {endpoints.map((endpoint, idx) => (
        <div key={idx} className="flex items-start gap-3 text-sm">
          <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs flex-shrink-0 ${
            endpoint.method === 'GET' ? 'bg-blue-600' :
            endpoint.method === 'POST' ? 'bg-emerald-600' :
            endpoint.method === 'PUT' ? 'bg-yellow-600' :
            'bg-red-600'
          } text-white`}>
            {endpoint.method}
          </span>
          <code className="text-emerald-400 font-mono flex-shrink-0 text-xs">{endpoint.path}</code>
          <span className="text-gray-400">- {endpoint.description}</span>
        </div>
      ))}
    </div>
  </div>
);

export default APIPage;
