import React from 'react';
import {
  ShipIcon,
  CheckCircleIcon,
  ServerIcon,
  CloudIcon,
  LockIcon,
  ZapIcon,
} from '../../components/icons/Icons';

const DeploymentPage: React.FC = () => {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
        <ShipIcon size={32} className="text-emerald-400" />
        Deployment Guide
      </h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 m-0">
          Complete step-by-step guide for deploying Image/Video Analysis v3.0 with Smart Analysis Engine in production environments.
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Prerequisites</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2 flex items-center gap-2">
            <ServerIcon size={18} />
            Required Software
          </h4>
          <ul className="text-gray-300 text-sm space-y-1">
            <li>Python 3.10+</li>
            <li>Node.js 18+</li>
            <li>MySQL 8.0+</li>
            <li>Git (latest)</li>
          </ul>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2 flex items-center gap-2">
            <LockIcon size={18} />
            Required API Keys
          </h4>
          <ul className="text-gray-300 text-sm space-y-1">
            <li>Google Gemini API Key</li>
            <li>Google Maps API Key (optional)</li>
            <li>Cloud Storage credentials (optional)</li>
          </ul>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Quick Start Deployment</h2>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 1: Clone & Setup Backend</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Clone repository
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project

# Setup Python environment
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: .\\venv\\Scripts\\activate
pip install -r requirements.txt`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 2: Configure Environment</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Create .env file in backend directory with:
DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/ecoscan_db
GEMINI_API_KEY=your-gemini-api-key
SECRET_KEY=your-secret-key-min-32-characters
JWT_SECRET_KEY=your-jwt-secret-key
ENVIRONMENT=production
DEBUG=false`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 3: Setup Database</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Create database
mysql -u root -p
CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4;
EXIT;

# Run migrations (including batch jobs)
mysql -u root -p ecoscan_db < database/init.sql
mysql -u root -p ecoscan_db < database/migrations/004_complete_schema.sql
mysql -u root -p ecoscan_db < database/migrations/007_add_batch_jobs.sql`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 4: Start Backend</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Development
uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload

# Production
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:5001`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 5: Setup Frontend</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`cd ../frontend
npm install
npm run build  # For production
npm run dev    # For development`}</code>
      </pre>

      {/* Smart Analysis Engine Info */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-5 my-6">
        <h3 className="text-lg font-bold text-emerald-400 mb-3 flex items-center gap-2">
          <ZapIcon size={20} />
          Smart Analysis Engine (v3.0)
        </h3>
        <p className="text-sm text-gray-300 mb-3">
          The Decision Engine is automatically enabled. No additional configuration required.
        </p>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="bg-gray-800/50 rounded p-2 text-center">
            <div className="text-purple-400 font-bold">ML Mode</div>
            <div className="text-xs text-gray-400">Simple images</div>
          </div>
          <div className="bg-gray-800/50 rounded p-2 text-center">
            <div className="text-blue-400 font-bold">LLM Mode</div>
            <div className="text-xs text-gray-400">Nature/wildlife</div>
          </div>
          <div className="bg-gray-800/50 rounded p-2 text-center">
            <div className="text-emerald-400 font-bold">Hybrid</div>
            <div className="text-xs text-gray-400">Complex scenes</div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4 flex items-center gap-2">
        <CloudIcon size={24} />
        Production Deployment Options
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-orange-400 mb-2">AWS</h4>
          <p className="text-sm text-gray-300">EC2 + RDS + S3 + CloudFront</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Enterprise scale</p>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-blue-400 mb-2">Google Cloud</h4>
          <p className="text-sm text-gray-300">Cloud Run + Cloud SQL + GCS</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Gemini integration</p>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-purple-400 mb-2">DigitalOcean</h4>
          <p className="text-sm text-gray-300">Droplets + Managed MySQL</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Budget-friendly</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4 flex items-center gap-2">
        <LockIcon size={24} />
        Security Checklist
      </h2>
      
      <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
        <ul className="space-y-2 text-sm text-gray-300">
          <SecurityItem>Change all default passwords</SecurityItem>
          <SecurityItem>Use HTTPS with valid SSL certificates</SecurityItem>
          <SecurityItem>Configure CORS for your domains only</SecurityItem>
          <SecurityItem>Set DEBUG=false in production</SecurityItem>
          <SecurityItem>Use environment variables for secrets</SecurityItem>
          <SecurityItem>Enable rate limiting</SecurityItem>
          <SecurityItem>Setup database backups</SecurityItem>
          <SecurityItem>Configure firewall rules</SecurityItem>
          <SecurityItem>Run all database migrations (007_add_batch_jobs.sql)</SecurityItem>
        </ul>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Verify Deployment</h2>
      
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Check API health
curl http://localhost:5001/health

# Expected response:
{
  "status": "healthy",
  "service": "ecoscan-api",
  "version": "3.0.0"
}

# Verify Smart Analysis Engine
curl http://localhost:5001/api/v1/analyze/methods

# Response shows ML, LLM, and Hybrid methods with auto-selection info`}</code>
      </pre>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">New API Endpoints (v3.0)</h2>
      
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-2 px-3 text-emerald-400">Endpoint</th>
              <th className="text-left py-2 px-3 text-emerald-400">Description</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-b border-gray-800">
              <td className="py-2 px-3 font-mono text-xs">/api/v1/analyze/image</td>
              <td className="py-2 px-3">Unified analysis (auto method selection)</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-2 px-3 font-mono text-xs">/api/v1/analyze/methods</td>
              <td className="py-2 px-3">Get available methods info</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-2 px-3 font-mono text-xs">/api/v1/batch/analyze</td>
              <td className="py-2 px-3">Batch process uploaded files</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-2 px-3 font-mono text-xs">/api/v1/batch/storage/{'{id}'}</td>
              <td className="py-2 px-3">Process from cloud storage</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-2 px-3 font-mono text-xs">/api/v1/batch/jobs/{'{id}'}</td>
              <td className="py-2 px-3">Get batch job status</td>
            </tr>
            <tr>
              <td className="py-2 px-3 font-mono text-xs">/api/v1/reports/dashboard</td>
              <td className="py-2 px-3">Dashboard analytics</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mt-6">
        <h4 className="text-blue-400 font-bold mb-2">API Documentation</h4>
        <p className="text-sm text-gray-300 m-0">
          Access Swagger UI at <code className="text-blue-300">/api/docs</code> and ReDoc at <code className="text-blue-300">/api/redoc</code>
        </p>
      </div>
    </div>
  );
};

const SecurityItem: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex items-center gap-2">
    <CheckCircleIcon size={16} className="text-emerald-400 flex-shrink-0" />
    <span>{children}</span>
  </li>
);

export default DeploymentPage;
