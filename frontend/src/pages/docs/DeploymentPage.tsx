import React from 'react';

const DeploymentPage: React.FC = () => {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold text-white mb-6">Deployment Guide</h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 m-0">
          Complete step-by-step guide for deploying EcoScan in production environments.
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Prerequisites</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2">Required Software</h4>
          <ul className="text-gray-300 text-sm space-y-1">
            <li>Python 3.10+</li>
            <li>Node.js 18+</li>
            <li>MySQL 8.0+</li>
            <li>Git (latest)</li>
          </ul>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2">Required API Keys</h4>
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
cd wildlife-animal-drone-ai-ml-project/oyp

# Setup Python environment
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: .\\venv\\Scripts\\activate
pip install -r requirements.txt`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 2: Configure Environment</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Create .env file
cp env.example .env

# Edit .env with your settings:
# DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/ecoscan_db
# GEMINI_API_KEY=your-api-key
# SECRET_KEY=your-secret-key`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 3: Setup Database</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Create database
mysql -u root -p
CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4;
EXIT;

# Run migrations
mysql -u root -p ecoscan_db < database/init.sql
mysql -u root -p ecoscan_db < database/migrations/004_complete_schema.sql`}</code>
      </pre>

      <h3 className="text-xl font-bold text-white mt-6 mb-3">Step 4: Start Backend</h3>
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Development
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload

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

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Production Deployment Options</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-blue-400 mb-2">AWS</h4>
          <p className="text-sm text-gray-300">EC2 + RDS + S3 + CloudFront</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Enterprise scale</p>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-green-400 mb-2">GCP</h4>
          <p className="text-sm text-gray-300">Cloud Run + Cloud SQL + GCS</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Gemini integration</p>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-purple-400 mb-2">DigitalOcean</h4>
          <p className="text-sm text-gray-300">Droplets + Managed MySQL</p>
          <p className="text-xs text-gray-500 mt-2">Best for: Budget-friendly</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Security Checklist</h2>
      
      <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
        <ul className="space-y-2 text-sm text-gray-300">
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Change all default passwords
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Use HTTPS with valid SSL certificates
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Configure CORS for your domains only
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Set DEBUG=false in production
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Use environment variables for secrets
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Enable rate limiting
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Setup database backups
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">✓</span> Configure firewall rules
          </li>
        </ul>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Health Check & Monitoring</h2>
      
      <pre className="bg-gray-900 rounded-lg p-4 text-sm overflow-x-auto">
        <code className="text-emerald-300">{`# Check API health
curl http://localhost:5001/health

# Expected response:
{
  "status": "healthy",
  "service": "ecoscan-api",
  "version": "2.0.0"
}`}</code>
      </pre>

      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mt-6">
        <h4 className="text-blue-400 font-bold mb-2">API Documentation</h4>
        <p className="text-sm text-gray-300 m-0">
          Access Swagger UI at <code className="text-blue-300">/api/docs</code> and ReDoc at <code className="text-blue-300">/api/redoc</code>
        </p>
      </div>
    </div>
  );
};

export default DeploymentPage;
