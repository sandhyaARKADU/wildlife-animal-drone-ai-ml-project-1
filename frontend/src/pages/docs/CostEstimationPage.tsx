import React from 'react';
import { ZapIcon, CpuIcon, BotIcon, ServerIcon, DatabaseIcon, CloudIcon } from '../../components/icons/Icons';

const CostEstimationPage: React.FC = () => {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold text-white mb-6">Cost Estimation</h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 m-0">
          Complete cost analysis for running the Image/Video Analysis platform. 
          This pricing is tailored for a single organization with full ownership of the codebase.
          The Smart Analysis Engine optimizes costs by auto-selecting the most efficient analysis method.
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Cost Per Image Analysis</h2>
      
      <p className="text-gray-300 mb-4">
        Below is the estimated cost breakdown based on the number of images processed. 
        These costs include AI/ML analysis, infrastructure, and storage.
      </p>

      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-emerald-400">Images</th>
              <th className="text-left py-3 px-4 text-emerald-400">ML Only Cost</th>
              <th className="text-left py-3 px-4 text-emerald-400">LLM Only Cost</th>
              <th className="text-left py-3 px-4 text-emerald-400">Hybrid (Smart)</th>
              <th className="text-left py-3 px-4 text-emerald-400">Cost per Image</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">100</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$0.30</td>
              <td className="py-3 px-4 text-blue-400">$0.12</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">500</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$1.50</td>
              <td className="py-3 px-4 text-blue-400">$0.60</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">1,000</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$3.00</td>
              <td className="py-3 px-4 text-blue-400">$1.20</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">5,000</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$15.00</td>
              <td className="py-3 px-4 text-blue-400">$6.00</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">10,000</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$30.00</td>
              <td className="py-3 px-4 text-blue-400">$12.00</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">100,000</td>
              <td className="py-3 px-4 text-emerald-400">$0</td>
              <td className="py-3 px-4">$300.00</td>
              <td className="py-3 px-4 text-blue-400">$120.00</td>
              <td className="py-3 px-4 text-gray-400">$0.0012</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
        <p className="text-sm text-gray-300 m-0">
          <strong className="text-emerald-400">ML Only:</strong> Uses local YOLO model - completely free, no API calls. 
          Best for standard object detection.<br />
          <strong className="text-blue-400">LLM Only:</strong> Uses Google Gemini API at ~$0.003 per image. 
          Best for detailed scene understanding.<br />
          <strong className="text-cyan-400">Hybrid (Smart):</strong> Decision Engine auto-routes ~60% of images to free ML, 
          using LLM only when needed. Saves 60% on API costs.
        </p>
      </div>

      {/* Smart Analysis Cost Savings */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-5 mb-6">
        <h3 className="text-xl font-bold text-emerald-400 mb-3 flex items-center gap-2">
          <ZapIcon size={24} />
          Smart Analysis Cost Breakdown
        </h3>
        <p className="text-sm text-gray-300 mb-4">
          The Decision Engine automatically routes images to the most cost-effective analysis method:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <CpuIcon size={24} className="mx-auto mb-2 text-purple-400" />
            <div className="font-bold text-white">ML Only</div>
            <div className="text-2xl font-bold text-emerald-400">$0.00</div>
            <div className="text-xs text-gray-400">per image</div>
            <div className="text-xs text-gray-500 mt-1">Local YOLO processing</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <BotIcon size={24} className="mx-auto mb-2 text-blue-400" />
            <div className="font-bold text-white">LLM Only</div>
            <div className="text-2xl font-bold text-blue-400">$0.003</div>
            <div className="text-xs text-gray-400">per image</div>
            <div className="text-xs text-gray-500 mt-1">Google Gemini API</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <ZapIcon size={24} className="mx-auto mb-2 text-emerald-400" />
            <div className="font-bold text-white">Hybrid Average</div>
            <div className="text-2xl font-bold text-yellow-400">$0.0012</div>
            <div className="text-xs text-gray-400">per image</div>
            <div className="text-xs text-gray-500 mt-1">~60% ML, ~40% LLM</div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Infrastructure Costs (Monthly)</h2>
      
      <p className="text-gray-300 mb-4">
        One-time setup with ongoing monthly infrastructure costs. 
        As the codebase owner, you have full control over deployment.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-orange-400 mb-3 flex items-center gap-2">
            <CloudIcon size={20} />
            AWS (Recommended)
          </h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>EC2 (t3.medium)</span>
              <span className="text-white">$35</span>
            </li>
            <li className="flex justify-between">
              <span>RDS MySQL (db.t3.micro)</span>
              <span className="text-white">$15</span>
            </li>
            <li className="flex justify-between">
              <span>S3 Storage (50GB)</span>
              <span className="text-white">$1.15</span>
            </li>
            <li className="flex justify-between">
              <span>Data Transfer</span>
              <span className="text-white">$5</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-orange-400">Total</span>
              <span className="text-white">~$56/mo</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-blue-400 mb-3 flex items-center gap-2">
            <ServerIcon size={20} />
            Google Cloud
          </h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Compute (e2-medium)</span>
              <span className="text-white">$28</span>
            </li>
            <li className="flex justify-between">
              <span>Cloud SQL (db-f1-micro)</span>
              <span className="text-white">$10</span>
            </li>
            <li className="flex justify-between">
              <span>Cloud Storage (50GB)</span>
              <span className="text-white">$1.30</span>
            </li>
            <li className="flex justify-between">
              <span>Egress</span>
              <span className="text-white">$4</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-blue-400">Total</span>
              <span className="text-white">~$43/mo</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-purple-400 mb-3 flex items-center gap-2">
            <DatabaseIcon size={20} />
            DigitalOcean (Budget)
          </h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Droplet (2GB)</span>
              <span className="text-white">$18</span>
            </li>
            <li className="flex justify-between">
              <span>Managed MySQL</span>
              <span className="text-white">$15</span>
            </li>
            <li className="flex justify-between">
              <span>Spaces (50GB)</span>
              <span className="text-white">$5</span>
            </li>
            <li className="flex justify-between">
              <span>Bandwidth</span>
              <span className="text-white">$0</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-purple-400">Total</span>
              <span className="text-white">~$38/mo</span>
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Total Monthly Cost Examples</h2>
      
      <p className="text-gray-300 mb-4">
        Combined infrastructure + analysis costs for different usage levels (using AWS + Hybrid analysis):
      </p>

      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-emerald-400">Monthly Images</th>
              <th className="text-left py-3 px-4 text-emerald-400">Infrastructure</th>
              <th className="text-left py-3 px-4 text-emerald-400">Analysis (Hybrid)</th>
              <th className="text-left py-3 px-4 text-emerald-400">Total Monthly</th>
              <th className="text-left py-3 px-4 text-emerald-400">Per Image</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">100</td>
              <td className="py-3 px-4">$56</td>
              <td className="py-3 px-4">$0.12</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$56.12</td>
              <td className="py-3 px-4 text-gray-400">$0.56</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">500</td>
              <td className="py-3 px-4">$56</td>
              <td className="py-3 px-4">$0.60</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$56.60</td>
              <td className="py-3 px-4 text-gray-400">$0.11</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">1,000</td>
              <td className="py-3 px-4">$56</td>
              <td className="py-3 px-4">$1.20</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$57.20</td>
              <td className="py-3 px-4 text-gray-400">$0.06</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">5,000</td>
              <td className="py-3 px-4">$56</td>
              <td className="py-3 px-4">$6.00</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$62.00</td>
              <td className="py-3 px-4 text-gray-400">$0.012</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">10,000</td>
              <td className="py-3 px-4">$56</td>
              <td className="py-3 px-4">$12.00</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$68.00</td>
              <td className="py-3 px-4 text-gray-400">$0.007</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">100,000</td>
              <td className="py-3 px-4">$100*</td>
              <td className="py-3 px-4">$120.00</td>
              <td className="py-3 px-4 text-emerald-400 font-bold">$220.00</td>
              <td className="py-3 px-4 text-gray-400">$0.002</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500 mb-6">
        * Higher volume processing may require upgraded infrastructure (~$100/mo for 100K+ images)
      </p>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">API Costs Detail</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-cyan-400 mb-3">Google Gemini API</h4>
          <p className="text-sm text-gray-400 mb-3">Primary LLM for image/video analysis</p>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Free tier</span>
              <span className="text-emerald-400">60 req/min</span>
            </li>
            <li className="flex justify-between">
              <span>Input tokens</span>
              <span className="text-white">$0.075/1M tokens</span>
            </li>
            <li className="flex justify-between">
              <span>Output tokens</span>
              <span className="text-white">$0.30/1M tokens</span>
            </li>
            <li className="flex justify-between">
              <span>Avg per image</span>
              <span className="text-white">~$0.003</span>
            </li>
          </ul>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-purple-400 mb-3">ML Model (YOLO)</h4>
          <p className="text-sm text-gray-400 mb-3">Local object detection - no API cost</p>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Processing cost</span>
              <span className="text-emerald-400">$0 (local)</span>
            </li>
            <li className="flex justify-between">
              <span>Speed</span>
              <span className="text-white">~50ms/image</span>
            </li>
            <li className="flex justify-between">
              <span>Objects detected</span>
              <span className="text-white">80+ classes</span>
            </li>
            <li className="flex justify-between">
              <span>Best for</span>
              <span className="text-white">Standard detection</span>
            </li>
          </ul>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">One-Time Costs</h2>

      <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
        <p className="text-gray-300 mb-4">
          As the codebase owner, you receive complete source code with no licensing fees:
        </p>
        <ul className="text-sm text-gray-300 space-y-2">
          <li className="flex justify-between">
            <span>Codebase License</span>
            <span className="text-emerald-400 font-bold">Included</span>
          </li>
          <li className="flex justify-between">
            <span>Documentation</span>
            <span className="text-emerald-400 font-bold">Included</span>
          </li>
          <li className="flex justify-between">
            <span>Initial Setup/Deployment</span>
            <span className="text-white">Self-service or Custom</span>
          </li>
          <li className="flex justify-between">
            <span>Domain + SSL</span>
            <span className="text-white">~$15-50/year</span>
          </li>
        </ul>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Cost Optimization Tips</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4">
          <h4 className="text-emerald-400 font-bold mb-2 flex items-center gap-2">
            <ZapIcon size={16} />
            Use Smart Analysis
          </h4>
          <p className="text-sm text-gray-300">
            Decision Engine auto-routes simple images to free ML. Saves 60% on API costs compared to LLM-only.
          </p>
        </div>
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
          <h4 className="text-blue-400 font-bold mb-2">Use ML-Only for Bulk</h4>
          <p className="text-sm text-gray-300">
            For large batches of standard images, use ML-only mode for zero API costs.
          </p>
        </div>
        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
          <h4 className="text-purple-400 font-bold mb-2">Batch Processing</h4>
          <p className="text-sm text-gray-300">
            Process images in batches to reduce API overhead and improve efficiency.
          </p>
        </div>
        <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-4">
          <h4 className="text-orange-400 font-bold mb-2">Choose Budget Hosting</h4>
          <p className="text-sm text-gray-300">
            DigitalOcean costs ~$38/mo vs AWS ~$56/mo - 32% savings on infrastructure.
          </p>
        </div>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4 mt-6">
        <p className="text-sm text-gray-400 m-0">
          <strong className="text-white">Summary:</strong> With full codebase ownership, your primary ongoing costs are 
          infrastructure (~$40-60/mo) and API usage (~$0.0012/image with Hybrid analysis). 
          At 10,000 images/month, expect approximately $68/month total cost. 
          Using ML-only mode reduces API costs to $0.
        </p>
      </div>
    </div>
  );
};

export default CostEstimationPage;
