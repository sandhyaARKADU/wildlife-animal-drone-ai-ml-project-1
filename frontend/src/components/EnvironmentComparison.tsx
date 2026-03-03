/**
 * Environment Comparison Component
 * Compare two images for environmental change detection
 */
import React, { useState, useRef } from 'react';
import apiService from '../services/apiService';
import { groupDetections, getFriendlyName } from '../utils/nameMapper';
import { sanitizeText } from '../utils/sanitize';
import {
  CompareIcon,
  CameraIcon,
  SpinnerIcon,
  PlusIcon,
  MinusIcon,
  RefreshIcon,
  ArrowRightIcon,
  ChartIcon,
  AlertCircleIcon,
} from './icons/Icons';
import FullPageLoader from './FullPageLoader';

interface ChangeItem {
  type: string;
  category: string;
  description: string;
  before_value?: unknown;
  after_value?: unknown;
  severity: string;
  confidence: number;
  location?: unknown;
}

interface ImageAnalysisInResult {
  scene_summary: string;
  primary_objects: Record<string, unknown>;
  environment: Record<string, unknown>;
  confidence: number;
  timestamp?: string | null;
  detected_objects?: Record<string, unknown>;
  scene_overview?: string;
  scene_classification?: string;
  time_of_day?: string;
}

interface ComparisonResult {
  image1: ImageAnalysisInResult;
  image2: ImageAnalysisInResult;
  changes: ChangeItem[];
  summary: string;
  overall_change_score: number;
  change_categories: Record<string, number>;
}

const EnvironmentComparison: React.FC = () => {
  console.log('EnvironmentComparison component rendered');
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [preview1, setPreview1] = useState<string>('');
  const [preview2, setPreview2] = useState<string>('');
  const [label1, setLabel1] = useState<string>('Before');
  const [label2, setLabel2] = useState<string>('After');
  const [loading, setLoading] = useState(false);
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const file1InputRef = useRef<HTMLInputElement>(null);
  const file2InputRef = useRef<HTMLInputElement>(null);

  const handleFile1Select = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFile1(file);
      setPreview1(URL.createObjectURL(file));
      setComparisonResult(null);
      setError(null);
    }
  };

  const handleFile2Select = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFile2(file);
      setPreview2(URL.createObjectURL(file));
      setComparisonResult(null);
      setError(null);
    }
  };

  const handleCompare = async () => {
    if (!file1 || !file2) {
      setError('Please select both images to compare');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file1', file1);
      formData.append('file2', file2);
      formData.append('label1', label1);
      formData.append('label2', label2);
      formData.append('min_confidence', '0.15');  // Lower for better ML detection
      formData.append('sensitivity', 'medium');

      const result = await apiService.postForm<{ comparison: ComparisonResult }>(
        '/environment/compare/images',
        formData
      );
      setComparisonResult(result.comparison);
    } catch (err: any) {
      setError(err.message || 'Failed to compare images');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile1(null);
    setFile2(null);
    setPreview1('');
    setPreview2('');
    setComparisonResult(null);
    setError(null);
    if (file1InputRef.current) file1InputRef.current.value = '';
    if (file2InputRef.current) file2InputRef.current.value = '';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'bg-red-600';
      case 'major': return 'bg-orange-600';
      case 'moderate': return 'bg-yellow-600';
      case 'minor': return 'bg-blue-600';
      default: return 'bg-gray-600';
    }
  };

  const getChangeTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'added': return <PlusIcon size={20} className="text-green-400" />;
      case 'removed': return <MinusIcon size={20} className="text-red-400" />;
      case 'modified': return <RefreshIcon size={20} className="text-yellow-400" />;
      default: return <ArrowRightIcon size={20} className="text-gray-400" />;
    }
  };

  /** Change score bar: green < 30%, yellow 30–60%, red > 60% */
  const getChangeScoreBarColor = (score: number) => {
    if (score < 0.3) return 'bg-emerald-500';
    if (score < 0.6) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="w-[92%] mx-auto space-y-6">
      {/* Full Page Loader */}
      <FullPageLoader
        isVisible={loading}
        title="Comparing Images..."
        subtitle="AI is analyzing both images — detecting objects, environmental changes, and scene differences."
        mode="compare"
      />

      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white shadow-lg">
            <CompareIcon size={26} />
          </div>
          Environment Comparison & Change Detection
        </h2>
        <p className="text-gray-400">
          Compare two images to detect environmental changes, track ecosystem health, and identify differences
        </p>
      </div>

      {/* Image Upload Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Image 1 */}
        <div className="glass-panel rounded-xl p-5">
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              {label1} Image
            </label>
            <input
              type="text"
              value={label1}
              onChange={(e) => setLabel1(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 border border-gray-700 focus:border-emerald-500 focus:outline-none mb-2"
              placeholder="Label for first image"
            />
          </div>
          
          <input
            ref={file1InputRef}
            type="file"
            accept="image/*"
            onChange={handleFile1Select}
            className="hidden"
          />
          
          <button
            onClick={() => file1InputRef.current?.click()}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-lg transition-all mb-4 flex items-center justify-center gap-2"
          >
            <CameraIcon size={20} /> Select {label1} Image
          </button>

          {preview1 && (
            <div className="relative bg-gray-900 rounded-lg overflow-hidden" style={{ height: '300px' }}>
              <img
                src={preview1}
                alt={label1}
                className="w-full h-full object-contain"
              />
            </div>
          )}
        </div>

        {/* Image 2 */}
        <div className="glass-panel rounded-xl p-5">
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              {label2} Image
            </label>
            <input
              type="text"
              value={label2}
              onChange={(e) => setLabel2(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 border border-gray-700 focus:border-emerald-500 focus:outline-none mb-2"
              placeholder="Label for second image"
            />
          </div>
          
          <input
            ref={file2InputRef}
            type="file"
            accept="image/*"
            onChange={handleFile2Select}
            className="hidden"
          />
          
          <button
            onClick={() => file2InputRef.current?.click()}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 px-6 rounded-lg transition-all mb-4 flex items-center justify-center gap-2"
          >
            <CameraIcon size={20} /> Select {label2} Image
          </button>

          {preview2 && (
            <div className="relative bg-gray-900 rounded-lg overflow-hidden" style={{ height: '300px' }}>
              <img
                src={preview2}
                alt={label2}
                className="w-full h-full object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {/* Compare Button */}
      <div className="flex gap-4 justify-center">
        <button
          onClick={handleCompare}
          disabled={!file1 || !file2 || loading}
          className={`px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-3 transition-all ${
            loading || !file1 || !file2
              ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
          }`}
        >
          {loading ? (
            <>
              <SpinnerIcon size={20} />
              Comparing...
            </>
          ) : (
            <>
              <CompareIcon size={24} />
              Compare Images
            </>
          )}
        </button>
        
        {(file1 || file2) && (
          <button
            onClick={handleClear}
            className="px-6 py-4 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-all"
          >
            Clear
          </button>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-900/30 border border-red-500 rounded-lg p-4 text-red-200 flex items-start gap-3">
          <AlertCircleIcon size={20} className="mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Error:</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Comparison Results */}
      {comparisonResult && (
        <div className="space-y-6">
          {/* Side-by-side images in results */}
          {preview1 && preview2 && (
            <div className="glass-panel rounded-xl p-4">
              <h3 className="text-lg font-bold text-white mb-3">Compared Images</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg overflow-hidden bg-gray-900">
                  <img src={preview1} alt={label1} className="w-full h-48 object-contain" />
                  <div className="px-3 py-2 bg-gray-800/80 text-sm font-medium text-white">{label1}</div>
                </div>
                <div className="rounded-lg overflow-hidden bg-gray-900">
                  <img src={preview2} alt={label2} className="w-full h-48 object-contain" />
                  <div className="px-3 py-2 bg-gray-800/80 text-sm font-medium text-white">{label2}</div>
                </div>
              </div>
            </div>
          )}

          {/* Summary Card with change score visualization */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <ChartIcon size={24} className="text-emerald-400" />
              Comparison Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-1">Overall Change Score</div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-3 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${getChangeScoreBarColor(comparisonResult.overall_change_score)}`}
                      style={{ width: `${Math.min(100, comparisonResult.overall_change_score * 100)}%` }}
                    />
                  </div>
                  <span className="text-2xl font-bold text-white min-w-[3rem]">
                    {(comparisonResult.overall_change_score * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-1">Total Changes</div>
                <div className="text-3xl font-bold text-white">
                  {comparisonResult.changes.length}
                </div>
              </div>
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-2">Changes by Category</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(comparisonResult.change_categories).map(([cat, count]) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-900/40 text-emerald-300 border border-emerald-500/40"
                    >
                      {getFriendlyName(cat)} {count}
                    </span>
                  ))}
                  {Object.keys(comparisonResult.change_categories).length === 0 && (
                    <span className="text-gray-500 text-sm">—</span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-gray-300 leading-relaxed">{comparisonResult.summary}</p>
          </div>

          {/* Changes List */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-2xl font-bold text-white mb-4">Detected Changes</h3>
            <div className="space-y-3">
              {comparisonResult.changes.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  No changes detected between the two images.
                </div>
              ) : (
                comparisonResult.changes.map((change, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:border-emerald-500/50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                          {getChangeTypeIcon(change.type)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getSeverityColor(change.severity)}`}>
                              {change.severity.toUpperCase()}
                            </span>
                            <span className="text-sm text-gray-400 capitalize">{change.category}</span>
                          </div>
                          <p className="text-white font-medium mt-1">{sanitizeText(change.description || '')}</p>
                        </div>
                      </div>
                      <div className="text-sm text-gray-400">
                        {(change.confidence * 100).toFixed(0)}% confidence
                      </div>
                    </div>
                    {(change.before_value !== null || change.after_value !== null) && (
                      <div className="mt-2 flex items-center gap-4 text-sm">
                        {change.before_value !== null && (
                          <div className="text-gray-400">
                            <span className="font-medium">Before:</span> {String(change.before_value)}
                          </div>
                        )}
                        <ArrowRightIcon size={16} className="text-gray-600" />
                        {change.after_value !== null && (
                          <div className="text-gray-400">
                            <span className="font-medium">After:</span> {String(change.after_value)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Image Analyses (rich: detected_objects, scene_classification, time_of_day) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[comparisonResult.image1, comparisonResult.image2].map((img, idx) => {
              const isFirst = idx === 0;
              const imgLabel = isFirst ? label1 : label2;
              const groups = img.detected_objects
                ? groupDetections(img.detected_objects as Record<string, unknown>)
                : [];
              return (
                <div key={idx} className="glass-panel rounded-xl p-5">
                  <h4 className="text-lg font-bold text-white mb-3">{imgLabel} Analysis</h4>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {img.scene_classification && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-cyan-900/40 text-cyan-300 border border-cyan-500/40">
                        {img.scene_classification}
                      </span>
                    )}
                    {img.time_of_day && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-purple-900/40 text-purple-300 border border-purple-500/40">
                        {img.time_of_day.replace(/_/g, ' ')}
                      </span>
                    )}
                    <span className="text-gray-400 text-sm">
                      Confidence: <span className="text-white font-bold">{(img.confidence * 100).toFixed(0)}%</span>
                    </span>
                  </div>
                  <p className="text-gray-300 text-sm mb-3">
                    {sanitizeText(img.scene_overview || img.scene_summary || '')}
                  </p>
                  {groups.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-700">
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Detected</div>
                      <div className="flex flex-wrap gap-2">
                        {groups.map((g) => (
                          <div key={g.group} className="space-y-1">
                            {g.items.map((item) => (
                              <span
                                key={`${g.group}-${item.name}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-800 text-gray-300 text-xs"
                              >
                                <span className="font-medium">{item.displayName}</span>
                                <span className="text-white">{item.count}</span>
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default EnvironmentComparison;
