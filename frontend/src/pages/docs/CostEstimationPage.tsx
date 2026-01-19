import React from 'react';
import { ZapIcon, CpuIcon, BotIcon } from '../../components/icons/Icons';

const CostEstimationPage: React.FC = () => {
  return (
    <div className="prose prose-invert max-w-none">
      <h1 className="text-3xl font-bold text-white mb-6">Cost Estimation</h1>
      
      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
        <p className="text-emerald-300 m-0">
          Comprehensive cost analysis for deploying and operating EcoScan at various scales. 
          The Smart Analysis Engine optimizes costs by auto-selecting the most efficient method.
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Quick Cost Overview (Monthly)</h2>
      
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-emerald-400">Scale</th>
              <th className="text-left py-3 px-4 text-emerald-400">Users</th>
              <th className="text-left py-3 px-4 text-emerald-400">Images/Month</th>
              <th className="text-left py-3 px-4 text-emerald-400">Est. Monthly Cost</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">Starter</td>
              <td className="py-3 px-4">1-10</td>
              <td className="py-3 px-4">1,000</td>
              <td className="py-3 px-4 text-emerald-400">$50 - $150</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">Small</td>
              <td className="py-3 px-4">10-50</td>
              <td className="py-3 px-4">10,000</td>
              <td className="py-3 px-4 text-emerald-400">$200 - $500</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">Medium</td>
              <td className="py-3 px-4">50-200</td>
              <td className="py-3 px-4">50,000</td>
              <td className="py-3 px-4 text-emerald-400">$800 - $2,000</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4 font-medium">Enterprise</td>
              <td className="py-3 px-4">200+</td>
              <td className="py-3 px-4">200,000+</td>
              <td className="py-3 px-4 text-emerald-400">$3,000 - $10,000+</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Smart Analysis Cost Savings */}
      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-5 mb-6">
        <h3 className="text-xl font-bold text-emerald-400 mb-3 flex items-center gap-2">
          <ZapIcon size={24} />
          Smart Analysis Cost Optimization
        </h3>
        <p className="text-sm text-gray-300 mb-4">
          The Decision Engine automatically routes images to the most cost-effective analysis method:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <CpuIcon size={24} className="mx-auto mb-2 text-purple-400" />
            <div className="font-bold text-white">ML Only</div>
            <div className="text-2xl font-bold text-emerald-400">$0</div>
            <div className="text-xs text-gray-400">Local processing</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <BotIcon size={24} className="mx-auto mb-2 text-blue-400" />
            <div className="font-bold text-white">LLM Only</div>
            <div className="text-2xl font-bold text-blue-400">~$0.003</div>
            <div className="text-xs text-gray-400">Per image (Gemini)</div>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-4 text-center">
            <ZapIcon size={24} className="mx-auto mb-2 text-emerald-400" />
            <div className="font-bold text-white">Hybrid</div>
            <div className="text-2xl font-bold text-yellow-400">~$0.003</div>
            <div className="text-xs text-gray-400">Per image (ML free + LLM)</div>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-4 text-center">
          Simple images auto-route to free ML; complex ones to LLM - saving 40-60% on API costs
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Infrastructure Costs</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-orange-400 mb-3">AWS</h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>EC2 (t3.medium)</span>
              <span className="text-white">$30-40</span>
            </li>
            <li className="flex justify-between">
              <span>RDS MySQL</span>
              <span className="text-white">$25-35</span>
            </li>
            <li className="flex justify-between">
              <span>S3 (100GB)</span>
              <span className="text-white">$2.30</span>
            </li>
            <li className="flex justify-between">
              <span>CloudFront</span>
              <span className="text-white">$8.50</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-orange-400">Total</span>
              <span className="text-white">~$100-150/mo</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-blue-400 mb-3">Google Cloud</h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Compute (e2-medium)</span>
              <span className="text-white">$25-35</span>
            </li>
            <li className="flex justify-between">
              <span>Cloud SQL</span>
              <span className="text-white">$10-15</span>
            </li>
            <li className="flex justify-between">
              <span>Cloud Storage</span>
              <span className="text-white">$2.60</span>
            </li>
            <li className="flex justify-between">
              <span>Cloud CDN</span>
              <span className="text-white">$8</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-blue-400">Total</span>
              <span className="text-white">~$95-140/mo</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-purple-400 mb-3">DigitalOcean</h4>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Droplet (2vCPU)</span>
              <span className="text-white">$24</span>
            </li>
            <li className="flex justify-between">
              <span>Managed MySQL</span>
              <span className="text-white">$15</span>
            </li>
            <li className="flex justify-between">
              <span>Spaces (250GB)</span>
              <span className="text-white">$5</span>
            </li>
            <li className="flex justify-between">
              <span>CDN</span>
              <span className="text-white">$0</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="flex justify-between font-bold">
              <span className="text-purple-400">Total</span>
              <span className="text-white">~$44/mo</span>
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">API Costs</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-cyan-400 mb-3">Google Gemini API</h4>
          <p className="text-sm text-gray-400 mb-3">For AI-powered image analysis (LLM/Hybrid modes)</p>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Free tier</span>
              <span className="text-emerald-400">60 req/min</span>
            </li>
            <li className="flex justify-between">
              <span>Pay-as-you-go</span>
              <span className="text-white">$0.50/million tokens</span>
            </li>
            <li className="flex justify-between">
              <span>10K images (all LLM)</span>
              <span className="text-white">~$30/mo</span>
            </li>
            <li className="flex justify-between">
              <span>10K images (Smart)</span>
              <span className="text-emerald-400">~$12/mo</span>
            </li>
          </ul>
          <p className="text-xs text-gray-500 mt-2">
            Smart Analysis routes ~60% to free ML mode
          </p>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-green-400 mb-3">Google Maps API</h4>
          <p className="text-sm text-gray-400 mb-3">For location features (optional)</p>
          <ul className="text-sm text-gray-300 space-y-2">
            <li className="flex justify-between">
              <span>Maps JavaScript</span>
              <span className="text-emerald-400">28K/mo free</span>
            </li>
            <li className="flex justify-between">
              <span>Geocoding</span>
              <span className="text-emerald-400">40K/mo free</span>
            </li>
            <li className="flex justify-between">
              <span>Typical usage</span>
              <span className="text-white">$0-50/mo</span>
            </li>
          </ul>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">Cost Optimization Tips</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4">
          <h4 className="text-emerald-400 font-bold mb-2 flex items-center gap-2">
            <ZapIcon size={16} />
            Smart Analysis (Built-in)
          </h4>
          <p className="text-sm text-gray-300">Decision Engine auto-routes simple images to free ML. Saves 40-60% on API costs.</p>
        </div>
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
          <h4 className="text-blue-400 font-bold mb-2">Reserved Instances</h4>
          <p className="text-sm text-gray-300">Save 30-70% with 1-3 year commitment on cloud compute.</p>
        </div>
        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
          <h4 className="text-purple-400 font-bold mb-2">Batch Processing</h4>
          <p className="text-sm text-gray-300">Use batch endpoints to process multiple images efficiently with reduced overhead.</p>
        </div>
        <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-4">
          <h4 className="text-orange-400 font-bold mb-2">Auto-scaling</h4>
          <p className="text-sm text-gray-300">Scale down during off-hours to save 40-60% on compute.</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">ROI Analysis</h2>

      <div className="bg-gradient-to-r from-emerald-900/30 to-cyan-900/30 border border-emerald-500/50 rounded-lg p-6 mb-6">
        <h3 className="text-xl font-bold text-emerald-400 mb-4">Time & Cost Savings</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-3xl font-bold text-white">98%</p>
            <p className="text-sm text-gray-400">Less time on analysis</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">93%</p>
            <p className="text-sm text-gray-400">Faster report generation</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">40-60%</p>
            <p className="text-sm text-gray-400">API cost savings (Smart)</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">94:1</p>
            <p className="text-sm text-gray-400">Return on investment</p>
          </div>
        </div>
        <p className="text-sm text-gray-300 mt-4 text-center">
          Based on medium organization processing 50,000 images/month with Smart Analysis
        </p>
      </div>

      <h2 className="text-2xl font-bold text-white mt-8 mb-4">3-Year TCO Summary</h2>

      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-emerald-400">Scale</th>
              <th className="text-left py-3 px-4 text-emerald-400">3-Year Total</th>
              <th className="text-left py-3 px-4 text-emerald-400">Monthly Average</th>
              <th className="text-left py-3 px-4 text-emerald-400">With Smart Analysis</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4">Starter</td>
              <td className="py-3 px-4">$36,944</td>
              <td className="py-3 px-4">$1,026</td>
              <td className="py-3 px-4 text-emerald-400">~$720</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4">Small</td>
              <td className="py-3 px-4">$60,976</td>
              <td className="py-3 px-4">$1,694</td>
              <td className="py-3 px-4 text-emerald-400">~$1,200</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4">Medium</td>
              <td className="py-3 px-4">$159,812</td>
              <td className="py-3 px-4">$4,439</td>
              <td className="py-3 px-4 text-emerald-400">~$3,100</td>
            </tr>
            <tr className="border-b border-gray-800">
              <td className="py-3 px-4">Enterprise</td>
              <td className="py-3 px-4">$393,260</td>
              <td className="py-3 px-4">$10,924</td>
              <td className="py-3 px-4 text-emerald-400">~$7,600</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-gray-800/50 rounded-lg p-4 mt-6">
        <p className="text-sm text-gray-400 m-0">
          <strong className="text-white">Note:</strong> Costs are estimates based on typical usage patterns. 
          "With Smart Analysis" reflects 40% savings from auto-routing simple images to free ML mode.
          Actual costs may vary based on specific requirements, region, and usage patterns. 
          Contact us for custom enterprise pricing.
        </p>
      </div>
    </div>
  );
};

export default CostEstimationPage;
