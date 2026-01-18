import React from 'react';

const CostEstimationPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-4">💰 Cost Estimation</h1>
      
      <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-blue-300 text-sm">
          This document provides cost estimates for running EcoScan in production. Costs vary based on usage, scale, and hosting choices.
        </p>
      </div>

      <div className="space-y-6">
        <CostSection
          title="API Costs"
          description="Costs for AI analysis services"
        >
          <CostItem
            name="Google Gemini API"
            description="Per image analysis"
            pricing={[
              { tier: "Per Image", cost: "$0.002 - $0.003" },
              { tier: "1,000 images/month", cost: "$2 - $3" },
              { tier: "10,000 images/month", cost: "$20 - $30" },
              { tier: "100,000 images/month", cost: "$200 - $300" },
            ]}
            notes={[
              "Cost varies by image size and complexity",
              "Video analysis costs more (per frame)",
              "Free tier available for development/testing",
            ]}
          />
        </CostSection>

        <CostSection
          title="Infrastructure Costs"
          description="Server and hosting expenses"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfrastructureOption
              name="Small Scale"
              description="< 1,000 images/month"
              items={[
                { item: "Backend Server", cost: "$10-20/month" },
                { item: "Frontend Hosting", cost: "$0-5/month" },
                { item: "Database", cost: "$5-15/month" },
                { item: "Storage (S3)", cost: "$1-5/month" },
              ]}
              total="$16-45/month"
            />
            <InfrastructureOption
              name="Medium Scale"
              description="1,000 - 10,000 images/month"
              items={[
                { item: "Backend Server", cost: "$30-50/month" },
                { item: "Frontend Hosting", cost: "$5-10/month" },
                { item: "Database", cost: "$20-40/month" },
                { item: "Storage (S3)", cost: "$10-30/month" },
              ]}
              total="$65-130/month"
            />
            <InfrastructureOption
              name="Large Scale"
              description="10,000+ images/month"
              items={[
                { item: "Backend Servers", cost: "$100-200/month" },
                { item: "Frontend Hosting", cost: "$10-20/month" },
                { item: "Database", cost: "$50-100/month" },
                { item: "Storage (S3)", cost: "$50-150/month" },
              ]}
              total="$210-470/month"
            />
            <InfrastructureOption
              name="Enterprise"
              description="100,000+ images/month"
              items={[
                { item: "Backend Cluster", cost: "$500-1000/month" },
                { item: "CDN & Frontend", cost: "$50-100/month" },
                { item: "Database Cluster", cost: "$200-500/month" },
                { item: "Storage (S3)", cost: "$200-500/month" },
              ]}
              total="$950-2100/month"
            />
          </div>
        </CostSection>

        <CostSection
          title="Storage Costs"
          description="Cloud storage provider pricing"
        >
          <div className="space-y-4">
            <StorageProvider
              name="AWS S3"
              pricing={[
                { tier: "First 50 GB", cost: "$0.023/GB/month" },
                { tier: "Next 450 GB", cost: "$0.022/GB/month" },
                { tier: "Over 500 GB", cost: "$0.021/GB/month" },
              ]}
              transfer="First 1 GB free, then $0.09/GB"
            />
            <StorageProvider
              name="Google Drive"
              pricing={[
                { tier: "15 GB", cost: "Free" },
                { tier: "100 GB", cost: "$1.99/month" },
                { tier: "200 GB", cost: "$2.99/month" },
                { tier: "2 TB", cost: "$9.99/month" },
              ]}
              transfer="Included"
            />
            <StorageProvider
              name="Azure Blob"
              pricing={[
                { tier: "Hot Tier", cost: "$0.0184/GB/month" },
                { tier: "Cool Tier", cost: "$0.01/GB/month" },
                { tier: "Archive Tier", cost: "$0.002/GB/month" },
              ]}
              transfer="First 5 GB free, then $0.05-0.087/GB"
            />
          </div>
        </CostSection>

        <CostSection
          title="Database Costs"
          description="MySQL hosting expenses"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <DatabaseOption
              name="Self-Hosted"
              cost="$0-20/month"
              description="Your own server, includes maintenance time"
            />
            <DatabaseOption
              name="Managed (AWS RDS)"
              cost="$15-50/month"
              description="Small instance, automated backups"
            />
            <DatabaseOption
              name="Managed (Large)"
              cost="$100-500/month"
              description="High availability, read replicas"
            />
          </div>
        </CostSection>

        <CostSection
          title="Total Monthly Cost Estimates"
          description="Combined costs for different usage levels"
        >
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-900">
                  <tr>
                    <th className="text-left text-gray-400 p-3">Usage Level</th>
                    <th className="text-left text-gray-400 p-3">API Costs</th>
                    <th className="text-left text-gray-400 p-3">Infrastructure</th>
                    <th className="text-left text-gray-400 p-3">Storage</th>
                    <th className="text-left text-gray-400 p-3">Total</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  <tr className="border-b border-gray-700">
                    <td className="p-3 font-medium">Small (1K images)</td>
                    <td className="p-3">$2-3</td>
                    <td className="p-3">$16-45</td>
                    <td className="p-3">$1-5</td>
                    <td className="p-3 font-bold text-emerald-400">$19-53</td>
                  </tr>
                  <tr className="border-b border-gray-700">
                    <td className="p-3 font-medium">Medium (10K images)</td>
                    <td className="p-3">$20-30</td>
                    <td className="p-3">$65-130</td>
                    <td className="p-3">$10-30</td>
                    <td className="p-3 font-bold text-emerald-400">$95-190</td>
                  </tr>
                  <tr className="border-b border-gray-700">
                    <td className="p-3 font-medium">Large (100K images)</td>
                    <td className="p-3">$200-300</td>
                    <td className="p-3">$210-470</td>
                    <td className="p-3">$50-150</td>
                    <td className="p-3 font-bold text-emerald-400">$460-920</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Enterprise (1M images)</td>
                    <td className="p-3">$2,000-3,000</td>
                    <td className="p-3">$950-2,100</td>
                    <td className="p-3">$200-500</td>
                    <td className="p-3 font-bold text-emerald-400">$3,150-5,600</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </CostSection>

        <CostSection
          title="Cost Optimization Tips"
          description="Ways to reduce expenses"
        >
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Use <strong>ML models (YOLO11)</strong> for simple detections instead of LLM when possible (free vs paid)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Implement <strong>caching</strong> for repeated analyses of same images</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Use <strong>batch processing</strong> to reduce API overhead</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Choose <strong>appropriate storage tier</strong> (hot/cool/archive) based on access frequency</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Use <strong>reserved instances</strong> for predictable workloads (30-50% savings)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-1">•</span>
              <span>Implement <strong>auto-scaling</strong> to scale down during low usage</span>
            </li>
          </ul>
        </CostSection>
      </div>
    </div>
  );
};

const CostSection: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({ title, description, children }) => (
  <div className="space-y-4">
    <div>
      <h3 className="text-xl font-bold text-white mb-1">{title}</h3>
      <p className="text-sm text-gray-400">{description}</p>
    </div>
    {children}
  </div>
);

const CostItem: React.FC<{
  name: string;
  description: string;
  pricing: Array<{ tier: string; cost: string }>;
  notes?: string[];
}> = ({ name, description, pricing, notes }) => (
  <div className="bg-gray-800/50 rounded-lg p-4">
    <h4 className="text-lg font-bold text-white mb-2">{name}</h4>
    <p className="text-sm text-gray-400 mb-3">{description}</p>
    <div className="space-y-2">
      {pricing.map((item, idx) => (
        <div key={idx} className="flex justify-between items-center text-sm">
          <span className="text-gray-300">{item.tier}</span>
          <span className="text-emerald-400 font-bold">{item.cost}</span>
        </div>
      ))}
    </div>
    {notes && (
      <div className="mt-3 pt-3 border-t border-gray-700">
        <ul className="space-y-1 text-xs text-gray-400">
          {notes.map((note, idx) => (
            <li key={idx}>• {note}</li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

const InfrastructureOption: React.FC<{
  name: string;
  description: string;
  items: Array<{ item: string; cost: string }>;
  total: string;
}> = ({ name, description, items, total }) => (
  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
    <h4 className="text-lg font-bold text-white mb-1">{name}</h4>
    <p className="text-xs text-gray-400 mb-3">{description}</p>
    <div className="space-y-2 mb-3">
      {items.map((item, idx) => (
        <div key={idx} className="flex justify-between text-sm">
          <span className="text-gray-300">{item.item}</span>
          <span className="text-emerald-400">{item.cost}</span>
        </div>
      ))}
    </div>
    <div className="pt-3 border-t border-gray-700 flex justify-between items-center">
      <span className="text-sm font-bold text-white">Total</span>
      <span className="text-lg font-bold text-emerald-400">{total}</span>
    </div>
  </div>
);

const StorageProvider: React.FC<{
  name: string;
  pricing: Array<{ tier: string; cost: string }>;
  transfer: string;
}> = ({ name, pricing, transfer }) => (
  <div className="bg-gray-800/50 rounded-lg p-4">
    <h4 className="text-lg font-bold text-white mb-3">{name}</h4>
    <div className="space-y-2 mb-3">
      {pricing.map((item, idx) => (
        <div key={idx} className="flex justify-between text-sm">
          <span className="text-gray-300">{item.tier}</span>
          <span className="text-emerald-400 font-bold">{item.cost}</span>
        </div>
      ))}
    </div>
    <div className="text-xs text-gray-400">
      <strong>Data Transfer:</strong> {transfer}
    </div>
  </div>
);

const DatabaseOption: React.FC<{
  name: string;
  cost: string;
  description: string;
}> = ({ name, cost, description }) => (
  <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
    <h4 className="text-lg font-bold text-white mb-1">{name}</h4>
    <p className="text-xl font-bold text-emerald-400 mb-2">{cost}</p>
    <p className="text-xs text-gray-400">{description}</p>
  </div>
);

export default CostEstimationPage;
