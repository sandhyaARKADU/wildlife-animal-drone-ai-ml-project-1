import React from 'react';

const DeploymentPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4">🚢 Deployment Guide</h1>
      
      <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4 mb-6">
        <p className="text-yellow-300 text-sm">
          <strong>Note:</strong> This guide covers deployment options for production environments. For development, see Quick Start guide.
        </p>
      </div>

      <div className="space-y-6">
        <Section title="Prerequisites" step={1}>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">✓</span>
              <span><strong>Python 3.10+</strong> installed</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">✓</span>
              <span><strong>Node.js 18+</strong> and npm installed</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">✓</span>
              <span><strong>MySQL 8.0+</strong> database server</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">✓</span>
              <span><strong>Google Gemini API key</strong> for AI analysis</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">✓</span>
              <span><strong>Storage credentials</strong> (AWS S3, Google Drive, or Azure - optional)</span>
            </li>
          </ul>
        </Section>

        <Section title="Backend Deployment" step={2}>
          <div className="space-y-4">
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h5 className="text-md font-bold text-white mb-3">Option 1: Docker Deployment</h5>
              <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto mb-3">
                <pre className="text-emerald-400">
{`# Build and run with Docker Compose
docker-compose up -d

# Or build individually
cd backend
docker build -t ecoscan-backend .
docker run -p 5001:5001 --env-file .env ecoscan-backend`}
                </pre>
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4">
              <h5 className="text-md font-bold text-white mb-3">Option 2: Manual Deployment</h5>
              <ol className="space-y-2 text-sm text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
                  <div>
                    <strong>Install dependencies:</strong>
                    <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                      <code className="text-emerald-400">cd backend && pip install -r requirements.txt</code>
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
                  <div>
                    <strong>Configure environment:</strong> Create <code className="text-emerald-400">.env</code> file with all required variables
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
                  <div>
                    <strong>Run migrations:</strong>
                    <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                      <code className="text-emerald-400">mysql -u root -p ecoscan_db &lt; database/init.sql</code>
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">4</span>
                  <div>
                    <strong>Start server:</strong>
                    <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                      <code className="text-emerald-400">uvicorn app.main:app --host 0.0.0.0 --port 5001</code>
                    </div>
                  </div>
                </li>
              </ol>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4">
              <h5 className="text-md font-bold text-white mb-3">Production Considerations</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>• Use a process manager like <strong>PM2</strong> or <strong>systemd</strong></li>
                <li>• Set up <strong>reverse proxy</strong> (Nginx) for SSL/HTTPS</li>
                <li>• Configure <strong>environment variables</strong> securely</li>
                <li>• Enable <strong>database connection pooling</strong></li>
                <li>• Set up <strong>logging</strong> and <strong>monitoring</strong></li>
              </ul>
            </div>
          </div>
        </Section>

        <Section title="Frontend Deployment" step={3}>
          <div className="space-y-4">
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h5 className="text-md font-bold text-white mb-3">Option 1: Static Hosting (Vercel/Netlify)</h5>
              <ol className="space-y-2 text-sm text-gray-300">
                <li>Build the project: <code className="text-emerald-400">npm run build</code></li>
                <li>Deploy the <code className="text-emerald-400">dist/</code> folder to your hosting provider</li>
                <li>Configure environment variables in hosting dashboard</li>
                <li>Set up custom domain and SSL</li>
              </ol>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-4">
              <h5 className="text-md font-bold text-white mb-3">Option 2: Self-Hosted</h5>
              <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                <pre className="text-emerald-400">
{`# Build for production
cd frontend
npm run build

# Serve with Nginx
# Configure Nginx to serve dist/ folder
# Add SSL certificate for HTTPS`}
                </pre>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Environment Variables" step={4}>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h5 className="text-md font-bold text-white mb-3">Backend (.env)</h5>
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto">
              <pre className="text-gray-300">
{`GEMINI_API_KEY=your-gemini-api-key-here
DATABASE_URL=mysql+pymysql://user:password@host:3306/ecoscan_db
SECRET_KEY=generate-random-secret-key
JWT_SECRET_KEY=generate-random-jwt-secret
ENVIRONMENT=production
DEBUG=false
PORT=5001
HOST=0.0.0.0

# Storage (optional)
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
S3_BUCKET=your-bucket-name`}
              </pre>
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 mt-4">
            <h5 className="text-md font-bold text-white mb-3">Frontend (.env)</h5>
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto">
              <pre className="text-gray-300">
{`VITE_API_URL=https://api.yourdomain.com/api/v1
VITE_GOOGLE_MAPS_KEY=your-google-maps-key`}
              </pre>
            </div>
          </div>
        </Section>

        <Section title="Database Setup" step={5}>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <ol className="space-y-3 text-sm text-gray-300">
              <li className="flex items-start gap-2">
                <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
                <div>
                  <strong>Create database:</strong>
                  <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                    <code className="text-emerald-400">CREATE DATABASE ecoscan_db;</code>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
                <div>
                  <strong>Run initialization script:</strong>
                  <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                    <code className="text-emerald-400">mysql -u root -p ecoscan_db &lt; database/init.sql</code>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-gray-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
                <div>
                  <strong>Run migrations:</strong>
                  <div className="bg-gray-900 rounded p-2 mt-1 font-mono text-xs">
                    <code className="text-emerald-400">mysql -u root -p ecoscan_db &lt; database/migrations/001_create_mangrove_tables_SIMPLE.sql</code><br/>
                    <code className="text-emerald-400">mysql -u root -p ecoscan_db &lt; database/migrations/002_create_plantation_tables_SIMPLE.sql</code>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </Section>

        <Section title="Monitoring & Maintenance" step={6}>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <ul className="space-y-2 text-sm text-gray-300">
              <li>• Set up <strong>health check endpoints</strong> monitoring</li>
              <li>• Configure <strong>log rotation</strong> and aggregation</li>
              <li>• Set up <strong>database backups</strong> (daily recommended)</li>
              <li>• Monitor <strong>API usage</strong> and costs (Gemini API)</li>
              <li>• Set up <strong>alerts</strong> for errors and downtime</li>
              <li>• Regular <strong>security updates</strong> for dependencies</li>
            </ul>
          </div>
        </Section>
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; step: number; children: React.ReactNode }> = ({ title, step, children }) => (
  <div className="space-y-4">
    <h3 className="text-xl font-bold text-white flex items-center gap-2">
      <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">{step}</span>
      {title}
    </h3>
    {children}
  </div>
);

export default DeploymentPage;
