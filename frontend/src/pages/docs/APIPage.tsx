import React from 'react';

const APIPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4">🔌 API Reference</h1>
      
      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-blue-300 text-sm">
          All API endpoints are available at <code className="bg-gray-900 px-2 py-1 rounded">http://localhost:5001/api/v1</code>
        </p>
        <p className="text-blue-300 text-sm mt-2">
          Interactive API documentation: <a href="http://localhost:5001/api/docs" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">http://localhost:5001/api/docs</a>
        </p>
      </div>

      <div className="space-y-4">
        <APIEndpointGroup
          title="Analysis Endpoints"
          endpoints={[
            { method: 'POST', path: '/api/v1/analyze/image', description: 'Analyze image for object detection and environment analysis' },
            { method: 'POST', path: '/api/v1/analyze/video', description: 'Analyze video frames for detection' },
            { method: 'POST', path: '/api/v1/analyze/batch', description: 'Batch process multiple images' },
          ]}
        />
        
        <APIEndpointGroup
          title="Mangrove Analysis"
          endpoints={[
            { method: 'POST', path: '/api/v1/mangrove/analyze/image', description: 'Analyze mangrove health' },
            { method: 'POST', path: '/api/v1/mangrove/analyze/video', description: 'Analyze mangrove video' },
            { method: 'GET', path: '/api/v1/mangrove/detections', description: 'List all detections' },
            { method: 'GET', path: '/api/v1/mangrove/health/summary', description: 'Get health statistics' },
            { method: 'POST', path: '/api/v1/mangrove/compare/images', description: 'Compare two mangrove images' },
            { method: 'POST', path: '/api/v1/mangrove/areas/{id}/set-baseline', description: 'Set monitoring baseline' },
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
          title="Model Training"
          endpoints={[
            { method: 'GET', path: '/api/v1/ml/models', description: 'List available models' },
            { method: 'POST', path: '/api/v1/ml/models/load', description: 'Load a model' },
            { method: 'POST', path: '/api/v1/ml/models/train', description: 'Start model training' },
            { method: 'GET', path: '/api/v1/ml/models/{id}/status', description: 'Get training status' },
          ]}
        />
      </div>

      {/* Example Request */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Example Request</h4>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-emerald-400">
{`POST /api/v1/analyze/image
Content-Type: multipart/form-data

{
  "file": <image_file>,
  "mission_id": "mission-123456",
  "min_confidence": 0.3,
  "sensitivity": "medium",
  "analysis_mode": "llm"  // or "ml"
}`}
          </pre>
        </div>
      </div>

      {/* Response Example */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-white mb-3">Example Response</h4>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-gray-300">
{`{
  "success": true,
  "detection": {
    "id": "det-123",
    "scene_summary": "Aerial view showing dense mangrove forest...",
    "primary_objects": {
      "animals": [...],
      "trees": {...}
    },
    "environment": {
      "water_bodies": [...],
      "terrain_type": "coastal",
      "vegetation_coverage": "dense"
    },
    "confidence": 0.92,
    "bounding_boxes": [...],
    "timestamp": "2025-01-27T10:30:00Z"
  }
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
          <code className="text-emerald-400 font-mono flex-shrink-0">{endpoint.path}</code>
          <span className="text-gray-400">- {endpoint.description}</span>
        </div>
      ))}
    </div>
  </div>
);

export default APIPage;
