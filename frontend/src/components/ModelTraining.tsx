/**
 * Model Training Component
 * UI for training custom YOLO models on domain-specific datasets
 * 
 * Features:
 * - Dataset creation and management
 * - Training configuration with presets
 * - Real-time training progress
 * - Model validation and export
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  CpuIcon,
  UploadIcon,
  PlayIcon,
  StopIcon,
  SpinnerIcon,
  CheckIcon,
  ChartIcon,
  SettingsIcon,
  FolderIcon,
  FileTextIcon,
  DownloadIcon,
  RefreshIcon,
  AlertIcon,
  ZapIcon,
  TargetIcon,
} from './icons/Icons';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

// Types
interface TrainingConfig {
  base_model: string;
  training_mode: string;
  epochs: number;
  batch_size: number;
  image_size: number;
  learning_rate: number;
  patience: number;
  augment: boolean;
}

interface TrainingJob {
  job_id: string;
  status: string;
  current_epoch: number;
  config: TrainingConfig;
  classes: string[];
  num_train_images: number;
  num_val_images: number;
  best_map50: number;
  best_map50_95: number;
  best_epoch: number;
  best_model_path?: string;
  error_message?: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

interface Dataset {
  name: string;
  yaml_path: string;
  classes: string[];
  stats: {
    num_train_images: number;
    num_val_images: number;
    total_annotations: number;
  };
}

interface ConfigPreset {
  name: string;
  description: string;
  config: TrainingConfig;
}

const ModelTraining: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<'datasets' | 'training' | 'jobs'>('training');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Dataset state
  const [datasetName, setDatasetName] = useState('');
  const [classNames, setClassNames] = useState('');
  const [createdDataset, setCreatedDataset] = useState<Dataset | null>(null);
  
  // Training state
  const [selectedPreset, setSelectedPreset] = useState<string>('default');
  const [configPresets, setConfigPresets] = useState<Record<string, TrainingConfig>>({});
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    base_model: 'yolo11m',
    training_mode: 'fine_tune',
    epochs: 100,
    batch_size: 16,
    image_size: 640,
    learning_rate: 0.01,
    patience: 50,
    augment: true,
  });
  const [datasetYaml, setDatasetYaml] = useState('');
  const [trainingClasses, setTrainingClasses] = useState('');
  
  // Jobs state
  const [jobs, setJobs] = useState<TrainingJob[]>([]);
  const [activeJob, setActiveJob] = useState<TrainingJob | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);

  // Load config presets on mount
  useEffect(() => {
    fetchConfigPresets();
    fetchJobs();
    
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, []);

  // Poll for active job updates
  useEffect(() => {
    if (activeJob && ['running', 'preparing', 'validating'].includes(activeJob.status)) {
      const interval = setInterval(() => {
        fetchJobStatus(activeJob.job_id);
      }, 5000);
      setPollingInterval(interval);
      
      return () => clearInterval(interval);
    }
  }, [activeJob?.job_id, activeJob?.status]);

  const fetchConfigPresets = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/ml/training/configs`);
      if (response.ok) {
        const data = await response.json();
        setConfigPresets(data.configs);
      }
    } catch (err) {
      console.error('Failed to fetch config presets:', err);
    }
  };

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/ml/training/yolo/jobs`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    }
  };

  const fetchJobStatus = async (jobId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/ml/training/yolo/${jobId}`);
      if (response.ok) {
        const data = await response.json();
        setActiveJob(data.job);
        
        // Update in jobs list
        setJobs(prev => prev.map(j => j.job_id === jobId ? data.job : j));
        
        // Stop polling if completed
        if (['completed', 'failed', 'stopped'].includes(data.job.status)) {
          if (pollingInterval) {
            clearInterval(pollingInterval);
            setPollingInterval(null);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch job status:', err);
    }
  };

  const handlePresetChange = (preset: string) => {
    setSelectedPreset(preset);
    if (configPresets[preset]) {
      setTrainingConfig(configPresets[preset]);
    }
  };

  const createDataset = async () => {
    if (!datasetName.trim() || !classNames.trim()) {
      setError('Please enter dataset name and class names');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const classes = classNames.split(',').map(c => c.trim()).filter(c => c);
      
      const response = await fetch(`${API_BASE_URL}/ml/training/datasets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: datasetName,
          classes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to create dataset');
      }

      const data = await response.json();
      setCreatedDataset({
        name: data.dataset_name,
        yaml_path: data.yaml_path,
        classes: data.classes,
        stats: { num_train_images: 0, num_val_images: 0, total_annotations: 0 },
      });
      setSuccess(`Dataset '${datasetName}' created successfully!`);
      setDatasetYaml(data.yaml_path);
      setTrainingClasses(classes.join(', '));
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const startTraining = async () => {
    if (!datasetYaml.trim() || !trainingClasses.trim()) {
      setError('Please specify dataset YAML path and classes');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const classes = trainingClasses.split(',').map(c => c.trim()).filter(c => c);
      
      const response = await fetch(`${API_BASE_URL}/ml/training/yolo/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_yaml: datasetYaml,
          classes,
          ...trainingConfig,
          use_case: selectedPreset !== 'default' ? selectedPreset : undefined,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to start training');
      }

      const data = await response.json();
      setSuccess(`Training job started: ${data.job_id}`);
      setActiveJob({
        job_id: data.job_id,
        status: data.status,
        current_epoch: 0,
        config: data.config,
        classes,
        num_train_images: data.dataset.train_images,
        num_val_images: data.dataset.val_images,
        best_map50: 0,
        best_map50_95: 0,
        best_epoch: 0,
        created_at: new Date().toISOString(),
      });
      setActiveTab('jobs');
      fetchJobs();
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const stopTraining = async (jobId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/ml/training/yolo/${jobId}/stop`, {
        method: 'POST',
      });

      if (response.ok) {
        setSuccess('Training stop signal sent');
        fetchJobStatus(jobId);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-400';
      case 'running': return 'text-cyan-400';
      case 'preparing': return 'text-yellow-400';
      case 'validating': return 'text-purple-400';
      case 'failed': return 'text-red-400';
      case 'stopped': return 'text-orange-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckIcon size={16} className="text-emerald-400" />;
      case 'running': return <SpinnerIcon size={16} className="text-cyan-400" />;
      case 'preparing': return <SettingsIcon size={16} className="text-yellow-400" />;
      case 'validating': return <ChartIcon size={16} className="text-purple-400" />;
      case 'failed': return <AlertIcon size={16} className="text-red-400" />;
      case 'stopped': return <StopIcon size={16} className="text-orange-400" />;
      default: return <CpuIcon size={16} className="text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <CpuIcon size={28} className="text-purple-400" />
            Model Training
          </h2>
          <p className="text-gray-400 mt-1">
            Train custom YOLO models for domain-specific detection
          </p>
        </div>
        <button
          onClick={fetchJobs}
          className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
          title="Refresh"
        >
          <RefreshIcon size={20} />
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg text-red-300 flex items-start gap-3">
          <AlertIcon size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Error</p>
            <p className="text-sm">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-300">×</button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-900/30 border border-emerald-500/50 rounded-lg text-emerald-300 flex items-start gap-3">
          <CheckIcon size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Success</p>
            <p className="text-sm">{success}</p>
          </div>
          <button onClick={() => setSuccess(null)} className="ml-auto text-emerald-400 hover:text-emerald-300">×</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-700 pb-2">
        {[
          { id: 'training', label: 'Start Training', icon: <PlayIcon size={16} /> },
          { id: 'datasets', label: 'Datasets', icon: <FolderIcon size={16} /> },
          { id: 'jobs', label: 'Training Jobs', icon: <ChartIcon size={16} /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-lg transition-colors ${
              activeTab === tab.id
                ? 'bg-purple-600/20 text-purple-400 border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.id === 'jobs' && jobs.filter(j => j.status === 'running').length > 0 && (
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {/* Training Tab */}
      {activeTab === 'training' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Configuration Panel */}
          <div className="bg-gray-900/50 border border-gray-700 rounded-xl p-6 space-y-6">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <SettingsIcon size={20} className="text-purple-400" />
              Training Configuration
            </h3>

            {/* Preset Selection */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Use Case Preset</label>
              <div className="grid grid-cols-2 gap-2">
                {['default', 'wildlife', 'security', 'retail'].map(preset => (
                  <button
                    key={preset}
                    onClick={() => handlePresetChange(preset)}
                    className={`px-4 py-3 rounded-lg border transition-all ${
                      selectedPreset === preset
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                        : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-purple-500/50'
                    }`}
                  >
                    <div className="font-medium capitalize">{preset}</div>
                    <div className="text-xs opacity-70">
                      {preset === 'wildlife' && 'Animals, varied poses'}
                      {preset === 'security' && 'CCTV, lighting'}
                      {preset === 'retail' && 'Products, indoor'}
                      {preset === 'default' && 'General purpose'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Model Selection */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Base Model</label>
              <select
                value={trainingConfig.base_model}
                onChange={e => setTrainingConfig(prev => ({ ...prev, base_model: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              >
                <option value="yolo11n">YOLO11 Nano (Fastest, 82% accuracy)</option>
                <option value="yolo11s">YOLO11 Small (Fast, 85% accuracy)</option>
                <option value="yolo11m">YOLO11 Medium (Balanced, 89% accuracy)</option>
                <option value="yolo11l">YOLO11 Large (Accurate, 92% accuracy)</option>
                <option value="yolo11x">YOLO11 XLarge (Best accuracy, slowest)</option>
              </select>
            </div>

            {/* Training Parameters */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Epochs</label>
                <input
                  type="number"
                  value={trainingConfig.epochs}
                  onChange={e => setTrainingConfig(prev => ({ ...prev, epochs: parseInt(e.target.value) || 100 }))}
                  className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Batch Size</label>
                <input
                  type="number"
                  value={trainingConfig.batch_size}
                  onChange={e => setTrainingConfig(prev => ({ ...prev, batch_size: parseInt(e.target.value) || 16 }))}
                  className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Image Size</label>
                <select
                  value={trainingConfig.image_size}
                  onChange={e => setTrainingConfig(prev => ({ ...prev, image_size: parseInt(e.target.value) }))}
                  className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white focus:border-purple-500"
                >
                  <option value={320}>320 (Fastest)</option>
                  <option value={480}>480</option>
                  <option value={640}>640 (Recommended)</option>
                  <option value={800}>800</option>
                  <option value={1024}>1024 (Slowest)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Learning Rate</label>
                <input
                  type="number"
                  step="0.001"
                  value={trainingConfig.learning_rate}
                  onChange={e => setTrainingConfig(prev => ({ ...prev, learning_rate: parseFloat(e.target.value) || 0.01 }))}
                  className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white focus:border-purple-500"
                />
              </div>
            </div>

            {/* Augmentation Toggle */}
            <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
              <div>
                <span className="text-white">Data Augmentation</span>
                <p className="text-xs text-gray-400">Improves generalization</p>
              </div>
              <button
                onClick={() => setTrainingConfig(prev => ({ ...prev, augment: !prev.augment }))}
                className={`w-12 h-6 rounded-full transition-all ${
                  trainingConfig.augment ? 'bg-purple-600' : 'bg-gray-600'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-all ${
                  trainingConfig.augment ? 'translate-x-6' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
          </div>

          {/* Dataset & Start Panel */}
          <div className="bg-gray-900/50 border border-gray-700 rounded-xl p-6 space-y-6">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <FolderIcon size={20} className="text-cyan-400" />
              Dataset Configuration
            </h3>

            {/* Dataset YAML Path */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Dataset YAML Path</label>
              <input
                type="text"
                value={datasetYaml}
                onChange={e => setDatasetYaml(e.target.value)}
                placeholder="/path/to/dataset/data.yaml"
                className="w-full px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:border-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">Path to your dataset configuration file</p>
            </div>

            {/* Class Names */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Class Names (comma-separated)</label>
              <input
                type="text"
                value={trainingClasses}
                onChange={e => setTrainingClasses(e.target.value)}
                placeholder="tiger, elephant, leopard, deer"
                className="w-full px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:border-purple-500"
              />
            </div>

            {/* Training Mode */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Training Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'fine_tune', label: 'Fine-tune', desc: 'Recommended' },
                  { id: 'transfer', label: 'Transfer', desc: 'Freeze backbone' },
                  { id: 'from_scratch', label: 'Scratch', desc: 'Large dataset' },
                ].map(mode => (
                  <button
                    key={mode.id}
                    onClick={() => setTrainingConfig(prev => ({ ...prev, training_mode: mode.id }))}
                    className={`px-3 py-2 rounded-lg border transition-all ${
                      trainingConfig.training_mode === mode.id
                        ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                        : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-cyan-500/50'
                    }`}
                  >
                    <div className="font-medium text-sm">{mode.label}</div>
                    <div className="text-xs opacity-70">{mode.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hardware Info */}
            <div className="bg-gray-800/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <ZapIcon size={16} className="text-yellow-400" />
                <span>Training will use available GPU (CUDA/MPS) or CPU</span>
              </div>
            </div>

            {/* Start Training Button */}
            <button
              onClick={startTraining}
              disabled={isLoading || !datasetYaml.trim() || !trainingClasses.trim()}
              className={`w-full py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-3 transition-all ${
                isLoading
                  ? 'bg-purple-800 text-purple-200 cursor-wait'
                  : !datasetYaml.trim() || !trainingClasses.trim()
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white shadow-lg'
              }`}
            >
              {isLoading ? (
                <>
                  <SpinnerIcon size={24} />
                  Starting...
                </>
              ) : (
                <>
                  <PlayIcon size={24} />
                  Start Training
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Datasets Tab */}
      {activeTab === 'datasets' && (
        <div className="bg-gray-900/50 border border-gray-700 rounded-xl p-6 space-y-6">
          <h3 className="text-lg font-semibold text-white">Create New Dataset</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Dataset Name</label>
              <input
                type="text"
                value={datasetName}
                onChange={e => setDatasetName(e.target.value)}
                placeholder="my_wildlife_dataset"
                className="w-full px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Class Names (comma-separated)</label>
              <input
                type="text"
                value={classNames}
                onChange={e => setClassNames(e.target.value)}
                placeholder="tiger, elephant, leopard"
                className="w-full px-4 py-3 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:border-purple-500"
              />
            </div>
          </div>

          <button
            onClick={createDataset}
            disabled={isLoading}
            className="px-6 py-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium flex items-center gap-2 transition-colors"
          >
            <FolderIcon size={18} />
            Create Dataset
          </button>

          {createdDataset && (
            <div className="mt-6 p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
              <h4 className="text-emerald-400 font-medium mb-2">Dataset Created!</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-300">
                  <FileTextIcon size={14} />
                  <span>YAML: {createdDataset.yaml_path}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <TargetIcon size={14} />
                  <span>Classes: {createdDataset.classes.join(', ')}</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Add training images to: images/train and images/val folders
              </p>
            </div>
          )}

          {/* Dataset Format Guide */}
          <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
            <h4 className="text-white font-medium mb-3">Dataset Format (YOLO)</h4>
            <pre className="text-xs text-gray-400 font-mono bg-gray-900 p-3 rounded overflow-x-auto">
{`dataset/
├── images/
│   ├── train/
│   │   ├── img001.jpg
│   │   └── ...
│   └── val/
│       └── ...
├── labels/
│   ├── train/
│   │   ├── img001.txt  # class x_center y_center width height
│   │   └── ...
│   └── val/
│       └── ...
└── data.yaml`}
            </pre>
          </div>
        </div>
      )}

      {/* Jobs Tab */}
      {activeTab === 'jobs' && (
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CpuIcon size={48} className="mx-auto mb-4 opacity-50" />
              <p>No training jobs yet</p>
              <p className="text-sm">Start a training job to see it here</p>
            </div>
          ) : (
            jobs.map(job => (
              <div
                key={job.job_id}
                className={`bg-gray-900/50 border rounded-xl p-6 ${
                  activeJob?.job_id === job.job_id ? 'border-purple-500' : 'border-gray-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      {getStatusIcon(job.status)}
                      <span className="font-mono text-white">{job.job_id}</span>
                      <span className={`text-sm ${getStatusColor(job.status)}`}>
                        {job.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-2 text-sm text-gray-400 space-y-1">
                      <div>Classes: {job.classes?.join(', ')}</div>
                      <div>
                        Model: {job.config?.base_model} | 
                        Epochs: {job.current_epoch}/{job.config?.epochs}
                      </div>
                      <div>
                        Dataset: {job.num_train_images} train / {job.num_val_images} val images
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {['running', 'preparing'].includes(job.status) && (
                      <button
                        onClick={() => stopTraining(job.job_id)}
                        className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-500/50 text-red-400 hover:bg-red-600/30 transition-colors flex items-center gap-2"
                      >
                        <StopIcon size={16} />
                        Stop
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress */}
                {['running', 'validating'].includes(job.status) && (
                  <div className="mt-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400">Progress</span>
                      <span className="text-white">
                        {((job.current_epoch / (job.config?.epochs || 100)) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 transition-all"
                        style={{ width: `${(job.current_epoch / (job.config?.epochs || 100)) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Metrics */}
                {(job.best_map50 > 0 || job.status === 'completed') && (
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-emerald-400">
                        {(job.best_map50 * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-400">mAP@0.5</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-cyan-400">
                        {(job.best_map50_95 * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-400">mAP@0.5:0.95</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-purple-400">
                        {job.best_epoch}
                      </div>
                      <div className="text-xs text-gray-400">Best Epoch</div>
                    </div>
                  </div>
                )}

                {/* Model Path */}
                {job.best_model_path && (
                  <div className="mt-4 p-3 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="text-sm">
                        <span className="text-emerald-400">Best Model: </span>
                        <span className="text-gray-300 font-mono text-xs">{job.best_model_path}</span>
                      </div>
                      <button className="p-2 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30">
                        <DownloadIcon size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Error */}
                {job.error_message && (
                  <div className="mt-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                    {job.error_message}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ModelTraining;
