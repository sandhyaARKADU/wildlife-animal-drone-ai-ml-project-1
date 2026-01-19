/**
 * Model Training Page Component
 * Interface for loading, training, and managing ML models
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  BrainIcon,
  BoxIcon,
  TargetIcon,
  ChartIcon,
  UploadIcon,
  SpinnerIcon,
  PlusIcon,
  CpuIcon,
} from './icons/Icons';

type ModelType = 'object_detector' | 'custom';
type TrainingStatus = 'idle' | 'loading' | 'training' | 'completed' | 'error';

interface ModelInfo {
  id: string;
  name: string;
  type: ModelType;
  version: string;
  status: 'loaded' | 'unloaded' | 'available' | 'training';
  accuracy?: number;
  lastTrained?: string;
  size?: string;
  speed?: string;
}

interface TrainingConfig {
  epochs: number;
  batchSize: number;
  learningRate: number;
  validationSplit: number;
}

interface TrainingProgress {
  currentEpoch: number;
  totalEpochs: number;
  loss: number;
  accuracy: number;
  timeElapsed: string;
  status: TrainingStatus;
}

const ModelTrainingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'models' | 'train' | 'evaluate'>('models');
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState<ModelInfo | null>(null);
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    epochs: 10,
    batchSize: 32,
    learningRate: 0.001,
    validationSplit: 0.2,
  });
  const [trainingProgress, setTrainingProgress] = useState<TrainingProgress | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch available models on mount
  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5001/api/v1/ml/models');
      if (response.ok) {
        const data = await response.json();
        setModels(data.models || []);
      } else {
        // Mock data if API not available
        setModels([
          {
            id: 'yolo11n',
            name: 'YOLO11 Nano',
            type: 'object_detector',
            version: 'v1.0',
            status: 'available',
            accuracy: 0.82,
            lastTrained: '2024-12-15',
            size: '6.2 MB',
            speed: 'fast',
          },
          {
            id: 'yolo11m',
            name: 'YOLO11 Medium (Default)',
            type: 'object_detector',
            version: 'v1.0',
            status: 'loaded',
            accuracy: 0.89,
            lastTrained: '2024-12-15',
            size: '38 MB',
            speed: 'balanced',
          },
          {
            id: 'yolo11l',
            name: 'YOLO11 Large',
            type: 'object_detector',
            version: 'v1.0',
            status: 'available',
            accuracy: 0.92,
            lastTrained: '2024-12-15',
            size: '86 MB',
            speed: 'accurate',
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to fetch models:', err);
      // Set mock data on error
      setModels([
        {
          id: 'yolo11n',
          name: 'YOLO11 Nano',
          type: 'object_detector',
          version: 'v1.0',
          status: 'available',
          accuracy: 0.82,
          lastTrained: '2024-12-15',
          size: '6.2 MB',
          speed: 'fast',
        },
        {
          id: 'yolo11m',
          name: 'YOLO11 Medium (Default)',
          type: 'object_detector',
          version: 'v1.0',
          status: 'loaded',
          accuracy: 0.89,
          lastTrained: '2024-12-15',
          size: '38 MB',
          speed: 'balanced',
        },
        {
          id: 'yolo11l',
          name: 'YOLO11 Large',
          type: 'object_detector',
          version: 'v1.0',
          status: 'available',
          accuracy: 0.92,
          lastTrained: '2024-12-15',
          size: '86 MB',
          speed: 'accurate',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadModel = async (model: ModelInfo) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5001/api/v1/ml/models/load', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_id: model.id }),
      });
      
      if (response.ok) {
        setModels(models.map(m => 
          m.id === model.id ? { ...m, status: 'loaded' } : m
        ));
      } else {
        throw new Error('Failed to load model');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load model');
      // Mock success for demo
      setModels(models.map(m => 
        m.id === model.id ? { ...m, status: 'loaded' } : m
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleUnloadModel = async (model: ModelInfo) => {
    setModels(models.map(m => 
      m.id === model.id ? { ...m, status: 'unloaded' } : m
    ));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const handleStartTraining = async () => {
    if (!selectedModel || uploadedFiles.length === 0) {
      setError('Please select a model and upload training data');
      return;
    }

    setTrainingProgress({
      currentEpoch: 0,
      totalEpochs: trainingConfig.epochs,
      loss: 1.0,
      accuracy: 0,
      timeElapsed: '0:00',
      status: 'training',
    });

    // Simulate training progress
    let epoch = 0;
    const interval = setInterval(() => {
      epoch++;
      if (epoch > trainingConfig.epochs) {
        clearInterval(interval);
        setTrainingProgress(prev => prev ? {
          ...prev,
          status: 'completed',
          accuracy: 0.92,
        } : null);
        return;
      }

      setTrainingProgress({
        currentEpoch: epoch,
        totalEpochs: trainingConfig.epochs,
        loss: Math.max(0.1, 1.0 - (epoch * 0.08)),
        accuracy: Math.min(0.95, 0.5 + (epoch * 0.04)),
        timeElapsed: `${Math.floor(epoch * 0.5)}:${(epoch * 30) % 60}`,
        status: 'training',
      });
    }, 1000);
  };

  const handleStopTraining = () => {
    setTrainingProgress(prev => prev ? { ...prev, status: 'idle' } : null);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white shadow-lg">
            <BrainIcon size={26} />
          </div>
          Model Training
        </h2>
        <p className="text-gray-400">Load, train, and manage ML models for detection and analysis</p>
      </div>

      {/* Navigation Tabs */}
      <div className="glass-panel rounded-xl p-2 mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('models')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === 'models'
                ? 'bg-emerald-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <BoxIcon size={16} />
            Available Models
          </button>
          <button
            onClick={() => setActiveTab('train')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === 'train'
                ? 'bg-emerald-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <TargetIcon size={16} />
            Train Model
          </button>
          <button
            onClick={() => setActiveTab('evaluate')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === 'evaluate'
                ? 'bg-emerald-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <ChartIcon size={16} />
            Evaluate
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-4 bg-red-900/30 border border-red-500 rounded-lg text-red-200">
          <p className="font-medium">Error:</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Content Area */}
      <div className="glass-panel rounded-xl p-6">
        {activeTab === 'models' && (
          <ModelsTab
            models={models}
            loading={loading}
            onLoadModel={handleLoadModel}
            onUnloadModel={handleUnloadModel}
            onSelectModel={(model) => {
              setSelectedModel(model);
              setActiveTab('train');
            }}
          />
        )}
        
        {activeTab === 'train' && (
          <TrainTab
            selectedModel={selectedModel}
            models={models}
            trainingConfig={trainingConfig}
            setTrainingConfig={setTrainingConfig}
            trainingProgress={trainingProgress}
            uploadedFiles={uploadedFiles}
            fileInputRef={fileInputRef}
            onFileUpload={handleFileUpload}
            onRemoveFile={(idx) => setUploadedFiles(files => files.filter((_, i) => i !== idx))}
            onSelectModel={setSelectedModel}
            onStartTraining={handleStartTraining}
            onStopTraining={handleStopTraining}
          />
        )}
        
        {activeTab === 'evaluate' && (
          <EvaluateTab models={models.filter(m => m.status === 'loaded')} />
        )}
      </div>
    </div>
  );
};

// Models Tab Component
const ModelsTab: React.FC<{
  models: ModelInfo[];
  loading: boolean;
  onLoadModel: (model: ModelInfo) => void;
  onUnloadModel: (model: ModelInfo) => void;
  onSelectModel: (model: ModelInfo) => void;
}> = ({ models, loading, onLoadModel, onUnloadModel, onSelectModel }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h3 className="text-xl font-bold text-white">Available Models</h3>
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
        <span>{models.filter(m => m.status === 'loaded').length} loaded</span>
      </div>
    </div>

    {loading ? (
      <div className="text-center py-12">
        <SpinnerIcon size={32} className="text-emerald-500 mx-auto" />
        <p className="text-gray-400 mt-4">Loading models...</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {models.map((model) => (
          <div
            key={model.id}
            className={`bg-gray-800/50 rounded-xl p-4 border transition-all ${
              model.status === 'loaded' 
                ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/10' 
                : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-bold text-white">{model.name}</h4>
                <p className="text-xs text-gray-400">{model.version}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                  model.status === 'loaded' ? 'bg-emerald-600 text-white' :
                  model.status === 'training' ? 'bg-purple-600 text-white' :
                  model.status === 'available' ? 'bg-blue-600 text-white' :
                  'bg-gray-600 text-gray-300'
                }`}>
                  {model.status.toUpperCase()}
                </span>
                {model.speed && (
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    model.speed === 'fast' ? 'bg-yellow-600/20 text-yellow-400' :
                    model.speed === 'balanced' ? 'bg-emerald-600/20 text-emerald-400' :
                    'bg-purple-600/20 text-purple-400'
                  }`}>
                    {model.speed}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Type</span>
                <span className="text-gray-300">{model.type.replace('_', ' ')}</span>
              </div>
              {model.size && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Size</span>
                  <span className="text-gray-300">{model.size}</span>
                </div>
              )}
              {model.accuracy && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Accuracy</span>
                  <span className="text-emerald-400 font-medium">{(model.accuracy * 100).toFixed(1)}%</span>
                </div>
              )}
              {model.lastTrained && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Last trained</span>
                  <span className="text-gray-300">{model.lastTrained}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {model.status === 'loaded' ? (
                <>
                  <button
                    onClick={() => onUnloadModel(model)}
                    className="flex-1 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm font-medium transition-all"
                  >
                    Unload
                  </button>
                  <button
                    onClick={() => onSelectModel(model)}
                    className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-all"
                  >
                    Train
                  </button>
                </>
              ) : (
                <button
                  onClick={() => onLoadModel(model)}
                  className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all"
                >
                  {model.status === 'available' ? 'Load Model' : 'Load Model'}
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Add New Model Card */}
        <div className="bg-gray-800/30 rounded-xl p-4 border border-dashed border-gray-600 flex flex-col items-center justify-center min-h-[200px] hover:border-emerald-500/50 transition-colors cursor-pointer">
          <div className="w-12 h-12 rounded-full bg-gray-700/50 flex items-center justify-center mb-2">
            <PlusIcon size={24} className="text-gray-400" />
          </div>
          <p className="text-gray-400 font-medium">Add Custom Model</p>
          <p className="text-xs text-gray-500 mt-1">Upload .pt or .onnx file</p>
        </div>
      </div>
    )}
  </div>
);

// Train Tab Component
const TrainTab: React.FC<{
  selectedModel: ModelInfo | null;
  models: ModelInfo[];
  trainingConfig: TrainingConfig;
  setTrainingConfig: React.Dispatch<React.SetStateAction<TrainingConfig>>;
  trainingProgress: TrainingProgress | null;
  uploadedFiles: File[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (idx: number) => void;
  onSelectModel: (model: ModelInfo) => void;
  onStartTraining: () => void;
  onStopTraining: () => void;
}> = ({
  selectedModel,
  models,
  trainingConfig,
  setTrainingConfig,
  trainingProgress,
  uploadedFiles,
  fileInputRef,
  onFileUpload,
  onRemoveFile,
  onSelectModel,
  onStartTraining,
  onStopTraining,
}) => (
  <div className="space-y-6">
    <h3 className="text-xl font-bold text-white">Train Model</h3>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left Column - Configuration */}
      <div className="space-y-4">
        {/* Model Selection */}
        <div className="bg-gray-800/50 rounded-lg p-4">
          <label className="block text-sm font-semibold text-gray-300 mb-2">
            Select Model to Train
          </label>
          <select
            value={selectedModel?.id || ''}
            onChange={(e) => {
              const model = models.find(m => m.id === e.target.value);
              if (model) onSelectModel(model);
            }}
            className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Choose a model...</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.version})
              </option>
            ))}
          </select>
        </div>

        {/* Training Configuration */}
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3">Training Configuration</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Epochs</label>
              <input
                type="number"
                value={trainingConfig.epochs}
                onChange={(e) => setTrainingConfig({ ...trainingConfig, epochs: parseInt(e.target.value) || 1 })}
                className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                min="1"
                max="1000"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Batch Size</label>
              <input
                type="number"
                value={trainingConfig.batchSize}
                onChange={(e) => setTrainingConfig({ ...trainingConfig, batchSize: parseInt(e.target.value) || 1 })}
                className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                min="1"
                max="256"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Learning Rate</label>
              <input
                type="number"
                value={trainingConfig.learningRate}
                onChange={(e) => setTrainingConfig({ ...trainingConfig, learningRate: parseFloat(e.target.value) || 0.001 })}
                className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                step="0.0001"
                min="0.0001"
                max="1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Validation Split</label>
              <input
                type="number"
                value={trainingConfig.validationSplit}
                onChange={(e) => setTrainingConfig({ ...trainingConfig, validationSplit: parseFloat(e.target.value) || 0.2 })}
                className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                step="0.05"
                min="0.05"
                max="0.5"
              />
            </div>
          </div>
        </div>

        {/* Dataset Upload */}
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3">Training Dataset</h4>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.zip,.json"
            onChange={onFileUpload}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3 px-4 border-2 border-dashed border-gray-600 rounded-lg text-gray-400 hover:border-emerald-500 hover:text-emerald-400 transition-all flex items-center justify-center gap-2"
          >
            <UploadIcon size={20} />
            Upload Training Data
          </button>

          {uploadedFiles.length > 0 && (
            <div className="mt-3 space-y-2 max-h-[200px] overflow-y-auto scrollbar-thin">
              {uploadedFiles.map((file, idx) => (
                <div key={idx} className="flex items-center justify-between bg-gray-900/50 rounded-lg px-3 py-2 text-sm">
                  <span className="text-gray-300 truncate">{file.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</span>
                    <button
                      onClick={() => onRemoveFile(idx)}
                      className="text-red-400 hover:text-red-300 w-5 h-5 flex items-center justify-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6 6 18M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <p className="text-xs text-gray-500 mt-2">
            Supported: Images (JPG, PNG), ZIP archives, COCO JSON annotations
          </p>
        </div>
      </div>

      {/* Right Column - Progress & Controls */}
      <div className="space-y-4">
        {/* Training Progress */}
        {trainingProgress && (
          <div className="bg-gray-800/50 rounded-lg p-4">
            <h4 className="text-md font-bold text-white mb-3">Training Progress</h4>
            
            <div className="space-y-3">
              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-400">Epoch {trainingProgress.currentEpoch}/{trainingProgress.totalEpochs}</span>
                  <span className="text-emerald-400">{((trainingProgress.currentEpoch / trainingProgress.totalEpochs) * 100).toFixed(0)}%</span>
                </div>
                <div className="h-3 bg-gray-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-600 to-cyan-500 transition-all duration-500"
                    style={{ width: `${(trainingProgress.currentEpoch / trainingProgress.totalEpochs) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-900/50 rounded-lg p-3">
                  <div className="text-xs text-gray-400">Loss</div>
                  <div className="text-xl font-bold text-white">{trainingProgress.loss.toFixed(4)}</div>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-3">
                  <div className="text-xs text-gray-400">Accuracy</div>
                  <div className="text-xl font-bold text-emerald-400">{(trainingProgress.accuracy * 100).toFixed(1)}%</div>
                </div>
              </div>

              {/* Time */}
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Time Elapsed</span>
                <span className="text-white">{trainingProgress.timeElapsed}</span>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                {trainingProgress.status === 'training' && (
                  <>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-emerald-400 text-sm">Training in progress...</span>
                  </>
                )}
                {trainingProgress.status === 'completed' && (
                  <>
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-blue-400 text-sm">Training completed!</span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Training Controls */}
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3">Controls</h4>
          
          <div className="space-y-2">
            {trainingProgress?.status === 'training' ? (
              <button
                onClick={onStopTraining}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition-all"
              >
                Stop Training
              </button>
            ) : (
              <button
                onClick={onStartTraining}
                disabled={!selectedModel || uploadedFiles.length === 0}
                className={`w-full py-3 font-bold rounded-lg transition-all ${
                  !selectedModel || uploadedFiles.length === 0
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                Start Training
              </button>
            )}
            
            {trainingProgress?.status === 'completed' && (
              <button
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition-all"
              >
                Export Trained Model
              </button>
            )}
          </div>
        </div>

        {/* Hardware Info */}
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3 flex items-center gap-2">
            <CpuIcon size={18} className="text-gray-400" />
            Hardware
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Device</span>
              <span className="text-emerald-400 font-medium">Apple MPS (M4)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Memory</span>
              <span className="text-gray-300">32 GB Unified</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Backend</span>
              <span className="text-gray-300">PyTorch 2.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Evaluate Tab Component
const EvaluateTab: React.FC<{ models: ModelInfo[] }> = ({ models }) => (
  <div className="space-y-6">
    <h3 className="text-xl font-bold text-white">Model Evaluation</h3>

    {models.length === 0 ? (
      <div className="text-center py-12 text-gray-500">
        <p>No models loaded. Load a model first to evaluate it.</p>
      </div>
    ) : (
      <div className="space-y-4">
        {models.map((model) => (
          <div key={model.id} className="bg-gray-800/50 rounded-lg p-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h4 className="font-bold text-white">{model.name}</h4>
                <p className="text-sm text-gray-400">{model.version}</p>
              </div>
              <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all">
                Run Evaluation
              </button>
            </div>

            {/* Mock Metrics */}
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-gray-900/50 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">Accuracy</div>
                <div className="text-lg font-bold text-emerald-400">{model.accuracy ? `${(model.accuracy * 100).toFixed(1)}%` : 'N/A'}</div>
              </div>
              <div className="bg-gray-900/50 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">Precision</div>
                <div className="text-lg font-bold text-blue-400">87.2%</div>
              </div>
              <div className="bg-gray-900/50 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">Recall</div>
                <div className="text-lg font-bold text-purple-400">82.5%</div>
              </div>
              <div className="bg-gray-900/50 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">F1 Score</div>
                <div className="text-lg font-bold text-orange-400">84.8%</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

export default ModelTrainingPage;
