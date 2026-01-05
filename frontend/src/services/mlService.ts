/**
 * ML Service - Frontend service for ML model operations
 * Connects to the backend ML API endpoints
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

export interface ModelInfo {
  id: string;
  name: string;
  type: 'object_detector' | 'mangrove_health' | 'custom';
  version: string;
  status: 'loaded' | 'unloaded' | 'training';
  accuracy?: number;
  description?: string;
  size?: string;
  lastTrained?: string;
  framework?: string;
}

export interface TrainingConfig {
  epochs: number;
  batchSize: number;
  learningRate: number;
  validationSplit: number;
}

export interface TrainingProgress {
  jobId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'stopped';
  currentEpoch: number;
  totalEpochs: number;
  currentLoss: number;
  currentAccuracy: number;
  bestAccuracy: number;
  metricsHistory: Array<{
    epoch: number;
    loss: number;
    accuracy: number;
    timestamp: string;
  }>;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface DetectionResult {
  scene_summary: string;
  primary_objects: {
    animals?: Array<{ species: string; count: number; behavior: string }>;
    trees?: {
      total_count: number;
      types: Array<{ tree_type: string; count: number }>;
      density: string;
    };
  };
  environment: {
    water_bodies?: Array<{ type: string; size: string; condition: string }>;
    terrain_type?: string;
    vegetation_coverage?: string;
    weather_visible?: string;
  };
  notable_features: string[];
  ecological_assessment: string;
  confidence: number;
  bounding_boxes: Array<{
    xmin: number;
    ymin: number;
    xmax: number;
    ymax: number;
    label: string;
    confidence: number;
    category: string;
  }>;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  inference_time_ms: number;
  total_predictions: number;
}

class MLServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/ml`;
  }

  /**
   * Get list of available models
   */
  async getModels(): Promise<{ models: ModelInfo[]; device: string }> {
    const response = await fetch(`${this.baseUrl}/models`);
    if (!response.ok) {
      throw new Error('Failed to fetch models');
    }
    const data = await response.json();
    return {
      models: data.models,
      device: data.device
    };
  }

  /**
   * Get detailed info about a specific model
   */
  async getModelInfo(modelId: string): Promise<ModelInfo> {
    const response = await fetch(`${this.baseUrl}/models/${modelId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch model info for ${modelId}`);
    }
    const data = await response.json();
    return data.model;
  }

  /**
   * Load a model into memory
   */
  async loadModel(modelId: string): Promise<{ success: boolean; message: string }> {
    const formData = new FormData();
    formData.append('model_id', modelId);

    const response = await fetch(`${this.baseUrl}/models/load`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Failed to load model ${modelId}`);
    }
    return response.json();
  }

  /**
   * Unload a model from memory
   */
  async unloadModel(modelId: string): Promise<{ success: boolean; message: string }> {
    const formData = new FormData();
    formData.append('model_id', modelId);

    const response = await fetch(`${this.baseUrl}/models/unload`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Failed to unload model ${modelId}`);
    }
    return response.json();
  }

  /**
   * Run object detection on an image
   */
  async detectObjects(
    file: File,
    modelId: string = 'yolo11n',
    minConfidence: number = 0.3
  ): Promise<DetectionResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_id', modelId);
    formData.append('min_confidence', minConfidence.toString());

    const response = await fetch(`${this.baseUrl}/detect`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Object detection failed');
    }
    const data = await response.json();
    return data.detection;
  }

  /**
   * Classify mangrove health
   */
  async classifyHealth(
    file: File,
    modelId: string = 'mangrove_health'
  ): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_id', modelId);

    const response = await fetch(`${this.baseUrl}/classify/health`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Health classification failed');
    }
    const data = await response.json();
    return data.classification;
  }

  /**
   * Start a training job
   */
  async startTraining(
    modelId: string,
    config: TrainingConfig,
    files?: File[]
  ): Promise<{ jobId: string; message: string }> {
    const formData = new FormData();
    formData.append('model_id', modelId);
    formData.append('epochs', config.epochs.toString());
    formData.append('batch_size', config.batchSize.toString());
    formData.append('learning_rate', config.learningRate.toString());
    formData.append('validation_split', config.validationSplit.toString());
    
    if (files) {
      files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const response = await fetch(`${this.baseUrl}/models/train`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Failed to start training');
    }
    const data = await response.json();
    return {
      jobId: data.job_id,
      message: data.message
    };
  }

  /**
   * Get training job status
   */
  async getTrainingStatus(jobId: string): Promise<TrainingProgress> {
    const response = await fetch(`${this.baseUrl}/models/train/${jobId}/status`);
    if (!response.ok) {
      throw new Error(`Failed to get training status for job ${jobId}`);
    }
    const data = await response.json();
    return {
      jobId: data.status.job_id,
      status: data.status.status,
      currentEpoch: data.status.current_epoch,
      totalEpochs: data.status.total_epochs,
      currentLoss: data.status.current_loss,
      currentAccuracy: data.status.current_accuracy,
      bestAccuracy: data.status.best_accuracy,
      metricsHistory: data.status.metrics_history || [],
      errorMessage: data.status.error_message,
      startedAt: data.status.started_at,
      completedAt: data.status.completed_at
    };
  }

  /**
   * Stop a training job
   */
  async stopTraining(jobId: string): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${this.baseUrl}/models/train/${jobId}/stop`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      throw new Error(`Failed to stop training job ${jobId}`);
    }
    return response.json();
  }

  /**
   * Evaluate a model
   */
  async evaluateModel(
    modelId: string,
    testFiles: File[]
  ): Promise<ModelMetrics> {
    const formData = new FormData();
    testFiles.forEach((file) => {
      formData.append('files', file);
    });

    const response = await fetch(`${this.baseUrl}/models/${modelId}/evaluate`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Failed to evaluate model ${modelId}`);
    }
    const data = await response.json();
    return data.metrics;
  }

  /**
   * Get model metrics
   */
  async getModelMetrics(modelId: string): Promise<ModelMetrics> {
    const response = await fetch(`${this.baseUrl}/models/${modelId}/metrics`);
    if (!response.ok) {
      throw new Error(`Failed to get metrics for model ${modelId}`);
    }
    const data = await response.json();
    return data.metrics;
  }

  /**
   * Export a model
   */
  async exportModel(
    modelId: string,
    format: 'pt' | 'onnx' | 'torchscript' = 'pt'
  ): Promise<{ path: string; message: string }> {
    const formData = new FormData();
    formData.append('export_format', format);

    const response = await fetch(`${this.baseUrl}/models/${modelId}/export`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Failed to export model ${modelId}`);
    }
    const data = await response.json();
    return {
      path: data.path,
      message: data.message
    };
  }
}

// Export singleton instance
export const mlService = new MLServiceClass();
export default mlService;

