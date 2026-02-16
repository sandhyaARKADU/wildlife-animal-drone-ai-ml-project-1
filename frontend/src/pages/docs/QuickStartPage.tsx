import React from 'react';
import { Link } from 'react-router-dom';
import {
  RocketIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ZapIcon,
} from '../../components/icons/Icons';
import { BACKEND_BASE } from './config';

const QuickStartPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
        <RocketIcon size={32} className="text-emerald-400" />
        Quick Start Guide
      </h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 text-sm">
          Get VisionAI up and running in minutes. This guide covers the essential setup steps for local development.
          For full setup, contribution, and testing details see <Link to="/docs/setup-testing" className="text-white font-medium hover:underline">Setup & Testing</Link> and <code className="bg-slate-800 px-1 rounded text-xs">docs/SETUP_CONTRIBUTE_AND_TEST.md</code>.
        </p>
      </div>

      {/* What's New in v3.0 */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <ZapIcon size={20} className="text-emerald-400" />
          <span className="font-bold text-emerald-400">What's New in v3.0</span>
        </div>
        <ul className="text-sm text-gray-300 space-y-1">
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">-</span>
            Smart Analysis Engine with auto method selection
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">-</span>
            Batch processing with cloud storage polling
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">-</span>
            Simplified frontend - no manual mode selection needed
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald-400">-</span>
            Comprehensive reports and analytics
          </li>
        </ul>
      </div>

      <div className="space-y-6">
        <QuickStartSection
          step={1}
          title="Prerequisites"
          content={
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <span><strong>Python 3.10+</strong> - <a href="https://www.python.org/downloads/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <span><strong>Node.js 18+</strong> - <a href="https://nodejs.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <span><strong>MySQL 8.0+</strong> - <a href="https://dev.mysql.com/downloads/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <span><strong>Google Gemini API Key</strong> - <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Get API Key</a></span>
              </li>
            </ul>
          }
        />

        <QuickStartSection
          step={2}
          title="Database Setup"
          content={
            <div className="space-y-3">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">1. Create Database</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs overflow-x-auto">
                  <code className="text-emerald-400">mysql -u root -p -e "CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4;"</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Run Migrations (including batch jobs)</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs overflow-x-auto">
                  <pre className="text-emerald-400">{`mysql -u root -p ecoscan_db < backend/database/init.sql
mysql -u root -p ecoscan_db < backend/database/migrations/004_complete_schema.sql
mysql -u root -p ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql`}</pre>
                </div>
              </div>
            </div>
          }
        />

        <QuickStartSection
          step={3}
          title="Backend Setup"
          content={
            <div className="space-y-3">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">1. Navigate to Backend Directory</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">cd backend</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Create Virtual Environment</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">python -m venv venv</code><br/>
                  <code className="text-emerald-400">source venv/bin/activate  # On Windows: venv\Scripts\activate</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">3. Install Dependencies</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">pip install -r requirements.txt</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">4. Configure Environment</h5>
                <p className="text-sm text-gray-400 mb-2">Create a <code className="text-emerald-400">.env</code> file in the backend directory:</p>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs overflow-x-auto">
                  <pre className="text-gray-300">
{`GEMINI_API_KEY=your-gemini-api-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=your-secret-key-min-32-chars
JWT_SECRET_KEY=your-jwt-secret-key
ENVIRONMENT=development
DEBUG=true`}
                  </pre>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">5. Start Backend Server</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">uvicorn app.main:app --reload --host 0.0.0.0 --port 5001</code>
                </div>
                <p className="text-xs text-gray-400 mt-2">Backend will be available at <code className="text-emerald-400">{BACKEND_BASE}</code></p>
                <p className="text-xs text-emerald-400 mt-1">You should see: "[OK] Analysis Engine: Decision Engine + ML/LLM Orchestrator"</p>
              </div>
            </div>
          }
        />

        <QuickStartSection
          step={4}
          title="Frontend Setup"
          content={
            <div className="space-y-3">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">1. Navigate to Frontend Directory</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">cd frontend</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Install Dependencies</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">npm install</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">3. Start Development Server</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">npm run dev</code>
                </div>
                <p className="text-xs text-gray-400 mt-2">Frontend will be available at <code className="text-emerald-400">http://localhost:5173</code></p>
              </div>
            </div>
          }
        />

        <QuickStartSection
          step={5}
          title="Verify Installation"
          content={
            <div className="space-y-3">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">1. Check Backend Health</h5>
                <p className="text-sm text-gray-400 mb-2">Visit: <a href={`${BACKEND_BASE}/health`} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{BACKEND_BASE}/health</a></p>
                <p className="text-xs text-gray-500">Should return: <code className="text-emerald-400">{"{ \"status\": \"healthy\", \"version\": \"4.1.0\" }"}</code></p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Verify Smart Analysis Engine</h5>
                <p className="text-sm text-gray-400 mb-2">Visit: <a href={`${BACKEND_BASE}/api/v1/analyze/methods`} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{BACKEND_BASE}/api/v1/analyze/methods</a></p>
                <p className="text-xs text-gray-500">Should show ML, LLM, and Hybrid methods with auto-selection info</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">3. Check API Documentation</h5>
                <p className="text-sm text-gray-400 mb-2">Visit: <a href={`${BACKEND_BASE}/api/docs`} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{BACKEND_BASE}/api/docs</a></p>
                <p className="text-xs text-gray-500">Should show Swagger UI with all API endpoints including /batch</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">4. Test Frontend</h5>
                <p className="text-sm text-gray-400 mb-2">Open the app at your dev URL (e.g. http://localhost:5173). Use <Link to="/" className="text-emerald-400 hover:underline">/</Link> for landing, <Link to="/login" className="text-emerald-400 hover:underline">/login</Link>, <Link to="/app" className="text-emerald-400 hover:underline">/app</Link> for main app. Detection tab should show Smart Analysis Engine.</p>
                <p className="text-xs text-gray-500">Landing at /, Login at /login, main app at /app</p>
              </div>
            </div>
          }
        />

        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2 flex items-center gap-2">
            <CheckCircleIcon size={20} />
            You're All Set!
          </h4>
          <p className="text-sm text-gray-300">
            You can now start using Image/Video Analysis. Upload an image in the Detection tab - the Smart Analysis Engine will 
            automatically select the best method (ML, LLM, or Hybrid) based on image characteristics.
          </p>
        </div>

        <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
          <h4 className="text-lg font-bold text-yellow-400 mb-2 flex items-center gap-2">
            <AlertTriangleIcon size={20} />
            Troubleshooting
          </h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">-</span>
              <span><strong>Backend won't start:</strong> Check MySQL is running and .env file has correct database credentials</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">-</span>
              <span><strong>Frontend errors:</strong> Ensure backend is running on port 5001</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">-</span>
              <span><strong>Analysis fails:</strong> Verify GEMINI_API_KEY is valid and has quota remaining</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">-</span>
              <span><strong>Decision Engine errors:</strong> Ensure numpy, pillow, opencv-python are installed</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">-</span>
              <span><strong>Batch jobs table missing:</strong> Run migration 007_add_batch_jobs.sql</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

const QuickStartSection: React.FC<{ step: number; title: string; content: React.ReactNode }> = ({ step, title, content }) => (
  <div className="space-y-4">
    <h3 className="text-xl font-bold text-white flex items-center gap-3">
      <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">{step}</span>
      {title}
    </h3>
    {content}
  </div>
);

export default QuickStartPage;
