import React from 'react';

const QuickStartPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4">🚀 Quick Start Guide</h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 text-sm">
          Get EcoScan up and running in minutes. This guide covers the essential setup steps for local development.
        </p>
      </div>

      <div className="space-y-6">
        <QuickStartSection
          step={1}
          title="Prerequisites"
          content={
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-1">✓</span>
                <span><strong>Python 3.10+</strong> - <a href="https://www.python.org/downloads/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-1">✓</span>
                <span><strong>Node.js 18+</strong> - <a href="https://nodejs.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-1">✓</span>
                <span><strong>MySQL 8.0+</strong> - <a href="https://dev.mysql.com/downloads/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Download</a></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-1">✓</span>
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
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">mysql -u root -p -e "CREATE DATABASE ecoscan_db;"</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Run Initialization Script</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <code className="text-emerald-400">mysql -u root -p ecoscan_db &lt; backend/database/init.sql</code>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">3. Run Migrations</h5>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs space-y-1">
                  <code className="text-emerald-400 block">mysql -u root -p ecoscan_db &lt; backend/database/migrations/001_create_mangrove_tables_SIMPLE.sql</code>
                  <code className="text-emerald-400 block">mysql -u root -p ecoscan_db &lt; backend/database/migrations/002_create_plantation_tables_SIMPLE.sql</code>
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
                  <code className="text-emerald-400">python -m venv .venv</code><br/>
                  <code className="text-emerald-400">source .venv/bin/activate  # On Windows: .venv\Scripts\activate</code>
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
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <pre className="text-gray-300">
{`GEMINI_API_KEY=your-gemini-api-key-here
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/ecoscan_db
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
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
                <p className="text-xs text-gray-400 mt-2">Backend will be available at <code className="text-emerald-400">http://localhost:5001</code></p>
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
                <h5 className="text-md font-bold text-white mb-2">3. Configure Environment</h5>
                <p className="text-sm text-gray-400 mb-2">Create a <code className="text-emerald-400">.env</code> file in the frontend directory:</p>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs">
                  <pre className="text-gray-300">
{`VITE_API_URL=http://localhost:5001/api/v1`}
                  </pre>
                </div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">4. Start Development Server</h5>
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
                <p className="text-sm text-gray-400 mb-2">Visit: <a href="http://localhost:5001/health" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">http://localhost:5001/health</a></p>
                <p className="text-xs text-gray-500">Should return: <code className="text-emerald-400">{"{ \"status\": \"healthy\" }"}</code></p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">2. Check API Documentation</h5>
                <p className="text-sm text-gray-400 mb-2">Visit: <a href="http://localhost:5001/api/docs" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">http://localhost:5001/api/docs</a></p>
                <p className="text-xs text-gray-500">Should show Swagger UI with all API endpoints</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h5 className="text-md font-bold text-white mb-2">3. Test Frontend</h5>
                <p className="text-sm text-gray-400 mb-2">Visit: <a href="http://localhost:5173" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">http://localhost:5173</a></p>
                <p className="text-xs text-gray-500">Should show the EcoScan application interface</p>
              </div>
            </div>
          }
        />

        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4">
          <h4 className="text-lg font-bold text-emerald-400 mb-2">🎉 You're All Set!</h4>
          <p className="text-sm text-gray-300">
            You can now start using EcoScan. Try uploading an image in the Detection tab to test the analysis functionality.
          </p>
        </div>

        <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
          <h4 className="text-lg font-bold text-yellow-400 mb-2">⚠️ Troubleshooting</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>• <strong>Backend won't start:</strong> Check MySQL is running and .env file has correct database credentials</li>
            <li>• <strong>Frontend errors:</strong> Ensure backend is running on port 5001 and VITE_API_URL is correct</li>
            <li>• <strong>Analysis fails:</strong> Verify GEMINI_API_KEY is valid and has quota remaining</li>
            <li>• <strong>Database errors:</strong> Ensure all migrations have been run successfully</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

const QuickStartSection: React.FC<{ step: number; title: string; content: React.ReactNode }> = ({ step, title, content }) => (
  <div className="space-y-4">
    <h3 className="text-xl font-bold text-white flex items-center gap-2">
      <span className="bg-emerald-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">{step}</span>
      {title}
    </h3>
    {content}
  </div>
);

export default QuickStartPage;
