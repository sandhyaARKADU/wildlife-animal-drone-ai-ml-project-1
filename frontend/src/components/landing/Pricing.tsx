import React, { useState } from 'react';
import {
  CheckCircleIcon,
  XCircleIcon,
  ZapIcon,
  ServerIcon,
  CloudIcon,
} from '../icons/Icons';

type PricingTab = 'saas' | 'self-hosted';

interface SaasPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  popular?: boolean;
  color: string;
}

const saasPlans: SaasPlan[] = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    description: '100 images, 5 min video',
    features: ['Basic ML analysis', 'Community support', 'Single user', '100 API calls/month', 'CSV export'],
    cta: 'Get Started Free',
    color: 'slate',
  },
  {
    name: 'Starter',
    price: '$49',
    period: '/month',
    description: '2,000 images, 30 min video',
    features: ['All analysis modes', 'Email support', 'Cloud storage (S3)', '2,000 API calls/month', 'CSV + JSON export', 'Batch upload'],
    cta: 'Start Trial',
    color: 'blue',
  },
  {
    name: 'Professional',
    price: '$149',
    period: '/month',
    description: '10,000 images, 2 hrs video',
    features: ['Full API access', 'Webhooks', 'Priority support', '10,000 API calls/month', 'All export formats', 'Custom models', 'SSE streaming'],
    cta: 'Start Trial',
    popular: true,
    color: 'emerald',
  },
  {
    name: 'Business',
    price: '$399',
    period: '/month',
    description: '50,000 images, 8 hrs video',
    features: ['Multi-user teams', 'Role-based access', 'Dedicated support', '50,000 API calls/month', 'All integrations', 'Activity detection', 'People counting', 'Audit logging'],
    cta: 'Contact Sales',
    color: 'purple',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'Unlimited everything',
    features: ['Unlimited API calls', 'SSO / SAML', 'SLA guarantee', 'On-premise option', 'Dedicated CSM', 'Custom integrations', 'White-label', 'Training support'],
    cta: 'Contact Sales',
    color: 'amber',
  },
];

interface SelfHostedPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  deployment: string[];
  support: string;
  color: string;
}

const selfHostedPlans: SelfHostedPlan[] = [
  {
    name: 'Starter',
    price: '$999',
    period: 'one-time',
    description: 'Single server deployment',
    features: ['All analysis modes', '1 year updates', 'Docker deployment', 'Community support', 'Up to 5 users', 'Basic model training'],
    deployment: ['Docker', 'Bare metal'],
    support: 'Community forums',
    color: 'blue',
  },
  {
    name: 'Professional',
    price: '$4,999',
    period: 'one-time',
    description: 'Multi-server, unlimited users',
    features: ['Everything in Starter', '2 years updates', 'Kubernetes support', 'Email support', 'Unlimited users', 'Custom model training', 'API access', 'All integrations'],
    deployment: ['Docker', 'Kubernetes', 'Bare metal'],
    support: 'Email support',
    color: 'emerald',
  },
  {
    name: 'Enterprise',
    price: '$14,999',
    period: 'one-time',
    description: 'Unlimited servers, white-label',
    features: ['Everything in Professional', 'Lifetime updates', 'White-label branding', 'Priority support', 'Custom integrations', 'SSO / SAML', 'SLA guarantee', 'Installation assistance'],
    deployment: ['Docker', 'Kubernetes', 'Bare metal', 'Air-gapped'],
    support: 'Priority with SLA',
    color: 'purple',
  },
];

type FeatureAvailability = boolean | 'Limited' | 'Add-on';
interface ComparisonRow {
  feature: string;
  free: FeatureAvailability;
  starter: FeatureAvailability;
  pro: FeatureAvailability;
  business: FeatureAvailability;
  enterprise: FeatureAvailability;
  shPro: FeatureAvailability;
  shEnterprise: FeatureAvailability;
}

const comparisonData: ComparisonRow[] = [
  { feature: 'Smart Analysis (ML+LLM)', free: true, starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Video Streaming', free: 'Limited', starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Bulk Upload', free: false, starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Cloud Storage', free: false, starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Model Training', free: false, starter: false, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'API Access', free: false, starter: 'Limited', pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'SSE Real-Time Progress', free: false, starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Reports & Export', free: 'Limited', starter: true, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Activity Detection', free: false, starter: false, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'People Counting', free: false, starter: false, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Multi-Tenancy', free: false, starter: false, pro: false, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'Custom Models', free: false, starter: false, pro: true, business: true, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'White-Label', free: false, starter: false, pro: false, business: false, enterprise: true, shPro: false, shEnterprise: true },
  { feature: 'On-Premise', free: false, starter: false, pro: false, business: false, enterprise: true, shPro: true, shEnterprise: true },
  { feature: 'SSO / SAML', free: false, starter: false, pro: false, business: false, enterprise: true, shPro: false, shEnterprise: true },
  { feature: 'SLA', free: false, starter: false, pro: false, business: 'Add-on', enterprise: true, shPro: false, shEnterprise: true },
];

function CellValue({ value }: { value: FeatureAvailability }) {
  if (value === true) return <CheckCircleIcon size={18} className="text-emerald-400 mx-auto" />;
  if (value === false) return <XCircleIcon size={16} className="text-slate-600 mx-auto" />;
  return <span className="text-xs text-amber-400 font-medium">{value}</span>;
}

const planColorBorder: Record<string, string> = {
  slate: 'border-slate-600/50',
  blue: 'border-blue-500/30',
  emerald: 'border-emerald-500/50',
  purple: 'border-purple-500/30',
  amber: 'border-amber-500/30',
};

const planColorButton: Record<string, string> = {
  slate: 'bg-slate-700 hover:bg-slate-600 text-white',
  blue: 'bg-blue-600 hover:bg-blue-500 text-white',
  emerald: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  purple: 'bg-purple-600 hover:bg-purple-500 text-white',
  amber: 'bg-amber-600 hover:bg-amber-500 text-white',
};

const Pricing: React.FC = () => {
  const [tab, setTab] = useState<PricingTab>('saas');

  return (
    <section id="pricing" className="py-24 px-6 border-t border-slate-800/50" aria-labelledby="pricing-heading">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 id="pricing-heading" className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-8">
            Choose a subscription plan for our cloud platform, or purchase a self-hosted license to deploy on your own infrastructure.
          </p>

          {/* Tab Toggle */}
          <div className="inline-flex rounded-xl bg-slate-800/60 border border-slate-700/50 p-1">
            <button
              onClick={() => setTab('saas')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tab === 'saas' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              <CloudIcon size={16} />
              Cloud Subscription
            </button>
            <button
              onClick={() => setTab('self-hosted')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tab === 'self-hosted' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ServerIcon size={16} />
              Self-Hosted License
            </button>
          </div>
        </div>

        {/* SaaS Plans */}
        {tab === 'saas' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 mb-20">
            {saasPlans.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-2xl border ${planColorBorder[plan.color]} bg-slate-800/40 p-6 ${
                  plan.popular ? 'ring-2 ring-emerald-500/60' : ''
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-emerald-600 text-white text-xs font-bold rounded-full">
                    Most Popular
                  </div>
                )}
                <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-3xl font-extrabold text-white">{plan.price}</span>
                  <span className="text-sm text-slate-400">{plan.period}</span>
                </div>
                <p className="text-xs text-slate-400 mb-5">{plan.description}</p>

                <ul className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircleIcon size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>

                <button className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${planColorButton[plan.color]}`}>
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Self-Hosted Plans */}
        {tab === 'self-hosted' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
            {selfHostedPlans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border ${planColorBorder[plan.color]} bg-slate-800/40 p-6`}
              >
                <h3 className="text-lg font-bold text-white mb-1">{plan.name} Self-Hosted</h3>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-3xl font-extrabold text-white">{plan.price}</span>
                  <span className="text-sm text-slate-400">{plan.period}</span>
                </div>
                <p className="text-xs text-slate-400 mb-5">{plan.description}</p>

                <ul className="space-y-2.5 mb-5 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircleIcon size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>

                <div className="mb-5 pt-4 border-t border-slate-700/50">
                  <div className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Deployment</div>
                  <div className="flex flex-wrap gap-1.5">
                    {plan.deployment.map((d) => (
                      <span key={d} className="px-2 py-1 text-[11px] rounded-md bg-slate-700/60 text-slate-300 border border-slate-600/50">
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 text-xs text-slate-400">
                    <span className="font-semibold uppercase tracking-wider">Support:</span> {plan.support}
                  </div>
                </div>

                <button className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${planColorButton[plan.color]}`}>
                  Purchase License
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Feature Comparison Matrix */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-white mb-2 flex items-center justify-center gap-2">
              <ZapIcon size={24} className="text-emerald-400" />
              Feature Comparison
            </h3>
            <p className="text-slate-400 text-sm">Detailed breakdown across all plans</p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-700/50">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800/60">
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold min-w-[180px]">Feature</th>
                  <th className="text-center py-3 px-3 text-slate-300 font-semibold">Free</th>
                  <th className="text-center py-3 px-3 text-slate-300 font-semibold">Starter</th>
                  <th className="text-center py-3 px-3 text-emerald-400 font-semibold">Pro</th>
                  <th className="text-center py-3 px-3 text-slate-300 font-semibold">Business</th>
                  <th className="text-center py-3 px-3 text-slate-300 font-semibold">Enterprise</th>
                  <th className="text-center py-3 px-3 text-purple-400 font-semibold whitespace-nowrap">Self-Hosted Pro</th>
                  <th className="text-center py-3 px-3 text-purple-400 font-semibold whitespace-nowrap">Self-Hosted Ent.</th>
                </tr>
              </thead>
              <tbody>
                {comparisonData.map((row, idx) => (
                  <tr key={row.feature} className={idx % 2 === 0 ? 'bg-slate-900/30' : 'bg-slate-800/20'}>
                    <td className="py-2.5 px-4 text-slate-300 font-medium">{row.feature}</td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.free} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.starter} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.pro} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.business} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.enterprise} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.shPro} /></td>
                    <td className="py-2.5 px-3 text-center"><CellValue value={row.shEnterprise} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Pricing;
