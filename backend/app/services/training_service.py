"""
Training Service - Handles model training, evaluation, and export operations
Supports YOLO and classification models with background training
"""
import os
import uuid
import json
import time
import shutil
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime
from dataclasses import dataclass, asdict
from enum import Enum
import threading

# Optional imports - training features require these
try:
    import torch
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    TORCH_AVAILABLE = False

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    np = None
    NUMPY_AVAILABLE = False


class TrainingStatus(Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    STOPPED = "stopped"


@dataclass
class TrainingJob:
    """Training job configuration and state"""
    job_id: str
    model_id: str
    status: TrainingStatus
    config: Dict
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    current_epoch: int = 0
    total_epochs: int = 0
    current_loss: float = 0.0
    current_accuracy: float = 0.0
    best_accuracy: float = 0.0
    error_message: Optional[str] = None
    metrics_history: List[Dict] = None
    
    def __post_init__(self):
        if self.metrics_history is None:
            self.metrics_history = []
    
    def to_dict(self) -> Dict:
        data = asdict(self)
        data['status'] = self.status.value
        data['created_at'] = self.created_at.isoformat()
        if self.started_at:
            data['started_at'] = self.started_at.isoformat()
        if self.completed_at:
            data['completed_at'] = self.completed_at.isoformat()
        return data


class TrainingService:
    """Service for managing ML model training"""
    
    def __init__(self, training_dir: str = None):
        """
        Initialize training service.
        
        Args:
            training_dir: Directory for training data and checkpoints
        """
        if training_dir is None:
            home = Path.home()
            self.training_dir = home / '.ecoscan_training'
        else:
            self.training_dir = Path(training_dir)
        
        self.training_dir.mkdir(parents=True, exist_ok=True)
        self.jobs_dir = self.training_dir / 'jobs'
        self.jobs_dir.mkdir(exist_ok=True)
        self.data_dir = self.training_dir / 'data'
        self.data_dir.mkdir(exist_ok=True)
        self.exports_dir = self.training_dir / 'exports'
        self.exports_dir.mkdir(exist_ok=True)
        
        # In-memory job tracking
        self.active_jobs: Dict[str, TrainingJob] = {}
        self.stop_flags: Dict[str, bool] = {}
        
        # Get device
        self.device = self._get_device()
    
    def _get_device(self) -> str:
        """Get best available device"""
        if not TORCH_AVAILABLE:
            return 'cpu'
        if torch.backends.mps.is_available():
            return 'mps'
        elif torch.cuda.is_available():
            return 'cuda'
        return 'cpu'
    
    def create_training_job(
        self, 
        config: Dict, 
        training_data: List[Dict] = None
    ) -> str:
        """
        Create a new training job.
        
        Args:
            config: Training configuration
            training_data: List of training data files
        
        Returns:
            Job ID
        """
        job_id = f"train_{uuid.uuid4().hex[:8]}"
        
        # Create job directory
        job_dir = self.jobs_dir / job_id
        job_dir.mkdir(exist_ok=True)
        
        # Save training data if provided
        if training_data:
            data_dir = job_dir / 'data'
            data_dir.mkdir(exist_ok=True)
            for i, item in enumerate(training_data):
                filename = item.get('filename', f'file_{i}')
                file_path = data_dir / filename
                with open(file_path, 'wb') as f:
                    f.write(item['data'])
        
        # Create job record
        job = TrainingJob(
            job_id=job_id,
            model_id=config.get('model_id', 'unknown'),
            status=TrainingStatus.PENDING,
            config=config,
            created_at=datetime.utcnow(),
            total_epochs=config.get('epochs', 10)
        )
        
        # Save job config
        config_path = job_dir / 'config.json'
        with open(config_path, 'w') as f:
            json.dump(job.to_dict(), f, indent=2)
        
        self.active_jobs[job_id] = job
        self.stop_flags[job_id] = False
        
        return job_id
    
    def run_training(self, job_id: str):
        """
        Run training for a job (intended to be run in background).
        
        Args:
            job_id: ID of the job to run
        """
        job = self.active_jobs.get(job_id)
        if not job:
            return
        
        try:
            job.status = TrainingStatus.RUNNING
            job.started_at = datetime.utcnow()
            
            config = job.config
            epochs = config.get('epochs', 10)
            batch_size = config.get('batch_size', 32)
            learning_rate = config.get('learning_rate', 0.001)
            
            print(f"Starting training job {job_id}")
            print(f"  Model: {job.model_id}")
            print(f"  Epochs: {epochs}")
            print(f"  Batch size: {batch_size}")
            print(f"  Learning rate: {learning_rate}")
            print(f"  Device: {self.device}")
            
            # Simulate training (replace with actual training in production)
            for epoch in range(1, epochs + 1):
                # Check stop flag
                if self.stop_flags.get(job_id, False):
                    job.status = TrainingStatus.STOPPED
                    print(f"Training job {job_id} stopped at epoch {epoch}")
                    break
                
                # Simulate epoch training
                time.sleep(1)  # Simulate training time
                
                # Update metrics (simulated)
                import random
                loss = max(0.1, 1.0 - (epoch * 0.08) + random.uniform(-0.02, 0.02))
                accuracy = min(0.95, 0.5 + (epoch * 0.04) + random.uniform(-0.01, 0.01))
                
                job.current_epoch = epoch
                job.current_loss = float(loss)
                job.current_accuracy = float(accuracy)
                job.best_accuracy = max(job.best_accuracy, accuracy)
                
                # Save metrics history
                job.metrics_history.append({
                    'epoch': epoch,
                    'loss': float(loss),
                    'accuracy': float(accuracy),
                    'timestamp': datetime.utcnow().isoformat()
                })
                
                print(f"  Epoch {epoch}/{epochs} - Loss: {loss:.4f}, Accuracy: {accuracy:.4f}")
            
            if job.status != TrainingStatus.STOPPED:
                job.status = TrainingStatus.COMPLETED
                job.completed_at = datetime.utcnow()
                print(f"Training job {job_id} completed")
                
                # Save final model checkpoint
                self._save_checkpoint(job_id, job)
            
        except Exception as e:
            job.status = TrainingStatus.FAILED
            job.error_message = str(e)
            print(f"Training job {job_id} failed: {e}")
        
        finally:
            # Save final job state
            self._save_job_state(job)
    
    def _save_checkpoint(self, job_id: str, job: TrainingJob):
        """Save model checkpoint after training"""
        job_dir = self.jobs_dir / job_id
        checkpoint_path = job_dir / 'checkpoint.pt'
        
        # Save training state (in production, this would save actual model weights)
        checkpoint = {
            'job_id': job_id,
            'model_id': job.model_id,
            'epoch': job.current_epoch,
            'best_accuracy': job.best_accuracy,
            'metrics_history': job.metrics_history,
            'config': job.config
        }
        
        if TORCH_AVAILABLE:
            torch.save(checkpoint, checkpoint_path)
        else:
            with open(checkpoint_path, 'w') as f:
                json.dump(checkpoint, f, indent=2)
        print(f"Checkpoint saved to {checkpoint_path}")
    
    def _save_job_state(self, job: TrainingJob):
        """Save job state to disk"""
        job_dir = self.jobs_dir / job.job_id
        state_path = job_dir / 'state.json'
        
        with open(state_path, 'w') as f:
            json.dump(job.to_dict(), f, indent=2)
    
    def get_job_status(self, job_id: str) -> Optional[Dict]:
        """
        Get status of a training job.
        
        Args:
            job_id: Job ID
        
        Returns:
            Job status dict or None if not found
        """
        # Check in-memory jobs first
        job = self.active_jobs.get(job_id)
        if job:
            return job.to_dict()
        
        # Check saved job states
        job_dir = self.jobs_dir / job_id
        state_path = job_dir / 'state.json'
        
        if state_path.exists():
            with open(state_path, 'r') as f:
                return json.load(f)
        
        return None
    
    def stop_training(self, job_id: str) -> bool:
        """
        Stop a running training job.
        
        Args:
            job_id: Job ID to stop
        
        Returns:
            True if job was found and stop signal sent
        """
        if job_id in self.active_jobs:
            self.stop_flags[job_id] = True
            return True
        return False
    
    def evaluate_model(
        self, 
        model_id: str, 
        test_data: List[Dict]
    ) -> Dict:
        """
        Evaluate a model on test data.
        
        Args:
            model_id: Model to evaluate
            test_data: Test dataset
        
        Returns:
            Evaluation metrics
        """
        # In production, this would load the model and run actual evaluation
        # For now, return simulated metrics
        
        num_samples = len(test_data)
        
        # Simulated evaluation metrics
        import random
        metrics = {
            'accuracy': random.uniform(0.75, 0.92),
            'precision': random.uniform(0.78, 0.90),
            'recall': random.uniform(0.72, 0.88),
            'f1_score': random.uniform(0.75, 0.89),
            'num_samples': num_samples,
            'confusion_matrix': {
                'true_positive': int(num_samples * 0.4),
                'true_negative': int(num_samples * 0.35),
                'false_positive': int(num_samples * 0.12),
                'false_negative': int(num_samples * 0.13)
            },
            'evaluated_at': datetime.utcnow().isoformat()
        }
        
        return metrics
    
    def export_model(
        self, 
        model_id: str, 
        export_format: str = 'pt'
    ) -> str:
        """
        Export a model to specified format.
        
        Args:
            model_id: Model to export
            export_format: Target format (pt, onnx, torchscript)
        
        Returns:
            Path to exported model
        """
        timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
        export_filename = f"{model_id}_{timestamp}.{export_format}"
        export_path = self.exports_dir / export_filename
        
        # In production, this would actually export the model
        # For now, create a placeholder file
        export_info = {
            'model_id': model_id,
            'format': export_format,
            'exported_at': datetime.utcnow().isoformat(),
            'device': self.device
        }
        
        with open(export_path, 'w') as f:
            json.dump(export_info, f, indent=2)
        
        print(f"Model exported to {export_path}")
        return str(export_path)
    
    def list_jobs(self, status: Optional[str] = None) -> List[Dict]:
        """
        List all training jobs.
        
        Args:
            status: Filter by status
        
        Returns:
            List of job summaries
        """
        jobs = []
        
        # Add active jobs
        for job in self.active_jobs.values():
            if status is None or job.status.value == status:
                jobs.append(job.to_dict())
        
        # Add saved jobs
        for job_dir in self.jobs_dir.iterdir():
            if job_dir.is_dir():
                state_path = job_dir / 'state.json'
                if state_path.exists():
                    with open(state_path, 'r') as f:
                        job_data = json.load(f)
                        if job_data['job_id'] not in self.active_jobs:
                            if status is None or job_data['status'] == status:
                                jobs.append(job_data)
        
        return jobs
    
    def cleanup_job(self, job_id: str) -> bool:
        """
        Clean up a completed/failed job.
        
        Args:
            job_id: Job ID to clean up
        
        Returns:
            True if job was cleaned up
        """
        # Remove from active jobs
        if job_id in self.active_jobs:
            del self.active_jobs[job_id]
        if job_id in self.stop_flags:
            del self.stop_flags[job_id]
        
        # Remove job directory
        job_dir = self.jobs_dir / job_id
        if job_dir.exists():
            shutil.rmtree(job_dir)
            return True
        
        return False

