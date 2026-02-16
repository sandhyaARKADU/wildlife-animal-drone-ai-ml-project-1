"""
Enhanced ML Training Service - Real YOLO Training with Ultralytics
Supports custom dataset training, fine-tuning, and transfer learning for domain-specific detection.

Features:
- Real YOLO training with Ultralytics framework
- Custom dataset preparation (YOLO format)
- Data augmentation configuration
- Training progress callbacks
- Model validation and metrics
- Export to multiple formats (PyTorch, ONNX, TensorRT)
"""
import os
import uuid
import json
import shutil
import yaml
from pathlib import Path
from typing import Dict, List, Optional, Any, Callable
from datetime import datetime
from dataclasses import dataclass, asdict, field
from enum import Enum
import threading
import time

# Optional imports
try:
    import torch
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    TORCH_AVAILABLE = False

try:
    from ultralytics import YOLO
    from ultralytics.engine.results import Results
    ULTRALYTICS_AVAILABLE = True
except ImportError:
    YOLO = None
    ULTRALYTICS_AVAILABLE = False

try:
    import numpy as np
    from PIL import Image
    IMAGING_AVAILABLE = True
except ImportError:
    np = None
    Image = None
    IMAGING_AVAILABLE = False


class TrainingStatus(Enum):
    """Training job status"""
    PENDING = "pending"
    PREPARING = "preparing"
    RUNNING = "running"
    VALIDATING = "validating"
    COMPLETED = "completed"
    FAILED = "failed"
    STOPPED = "stopped"


class TrainingMode(Enum):
    """Training modes"""
    FINE_TUNE = "fine_tune"          # Fine-tune on custom data (recommended)
    TRANSFER = "transfer"             # Transfer learning with frozen backbone
    FROM_SCRATCH = "from_scratch"     # Train from scratch (requires large dataset)


@dataclass
class TrainingConfig:
    """Training configuration with best practices defaults"""
    # Model settings
    base_model: str = "yolo11m"          # Base model to fine-tune
    training_mode: str = "fine_tune"      # fine_tune, transfer, from_scratch
    
    # Training hyperparameters
    epochs: int = 100                     # Number of training epochs
    batch_size: int = 16                  # Batch size (adjust based on GPU memory)
    image_size: int = 640                 # Input image size
    learning_rate: float = 0.01           # Initial learning rate
    learning_rate_final: float = 0.0001   # Final learning rate (cosine decay)
    momentum: float = 0.937               # SGD momentum
    weight_decay: float = 0.0005          # Weight decay
    warmup_epochs: int = 3                # Warmup epochs
    
    # Data augmentation (Ultralytics built-in)
    augment: bool = True
    hsv_h: float = 0.015                  # HSV-Hue augmentation
    hsv_s: float = 0.7                    # HSV-Saturation augmentation
    hsv_v: float = 0.4                    # HSV-Value augmentation
    degrees: float = 0.0                  # Rotation (+/- deg)
    translate: float = 0.1                # Translation (+/- fraction)
    scale: float = 0.5                    # Scale (+/- gain)
    shear: float = 0.0                    # Shear (+/- deg)
    perspective: float = 0.0              # Perspective (+/- fraction)
    flipud: float = 0.0                   # Flip up-down probability
    fliplr: float = 0.5                   # Flip left-right probability
    mosaic: float = 1.0                   # Mosaic augmentation probability
    mixup: float = 0.0                    # Mixup augmentation probability
    copy_paste: float = 0.0               # Copy-paste augmentation probability
    
    # Validation settings
    val_split: float = 0.2                # Validation split ratio
    patience: int = 50                    # Early stopping patience
    save_period: int = 10                 # Save checkpoint every N epochs
    
    # Hardware settings
    device: str = "auto"                  # auto, cpu, cuda, mps
    workers: int = 8                      # Number of dataloader workers
    
    # Output settings
    project_name: str = "visionai_training"
    run_name: Optional[str] = None
    
    def to_dict(self) -> Dict:
        return asdict(self)
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'TrainingConfig':
        return cls(**{k: v for k, v in data.items() if k in cls.__dataclass_fields__})
    
    @classmethod
    def for_wildlife(cls) -> 'TrainingConfig':
        """Optimized config for wildlife detection"""
        return cls(
            epochs=150,
            image_size=640,
            augment=True,
            flipud=0.5,        # Animals can be upside down
            degrees=15.0,      # Slight rotation
            scale=0.9,         # Varied scales
            mosaic=1.0,
            patience=30
        )
    
    @classmethod
    def for_security(cls) -> 'TrainingConfig':
        """Optimized config for security/CCTV"""
        return cls(
            epochs=100,
            image_size=640,
            augment=True,
            hsv_v=0.6,         # Handle lighting variations
            flipud=0.0,        # People don't flip upside down
            degrees=5.0,       # Slight rotation only
            patience=40
        )
    
    @classmethod
    def for_retail(cls) -> 'TrainingConfig':
        """Optimized config for retail analytics"""
        return cls(
            epochs=100,
            image_size=640,
            augment=True,
            hsv_v=0.5,
            scale=0.4,
            patience=40
        )


@dataclass
class TrainingMetrics:
    """Training metrics for an epoch"""
    epoch: int
    train_loss: float
    train_box_loss: float
    train_cls_loss: float
    train_dfl_loss: float
    val_loss: Optional[float] = None
    val_box_loss: Optional[float] = None
    val_cls_loss: Optional[float] = None
    val_dfl_loss: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    map50: Optional[float] = None           # mAP@0.5
    map50_95: Optional[float] = None        # mAP@0.5:0.95
    learning_rate: Optional[float] = None
    timestamp: str = field(default_factory=lambda: datetime.utcnow().isoformat())
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class TrainingJob:
    """Training job state"""
    job_id: str
    config: TrainingConfig
    status: TrainingStatus
    dataset_path: str
    classes: List[str]
    num_train_images: int = 0
    num_val_images: int = 0
    created_at: datetime = field(default_factory=datetime.utcnow)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    current_epoch: int = 0
    best_map50: float = 0.0
    best_map50_95: float = 0.0
    best_epoch: int = 0
    metrics_history: List[Dict] = field(default_factory=list)
    output_dir: Optional[str] = None
    best_model_path: Optional[str] = None
    last_model_path: Optional[str] = None
    error_message: Optional[str] = None
    
    def to_dict(self) -> Dict:
        data = {
            'job_id': self.job_id,
            'config': self.config.to_dict(),
            'status': self.status.value,
            'dataset_path': self.dataset_path,
            'classes': self.classes,
            'num_train_images': self.num_train_images,
            'num_val_images': self.num_val_images,
            'created_at': self.created_at.isoformat(),
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'current_epoch': self.current_epoch,
            'best_map50': self.best_map50,
            'best_map50_95': self.best_map50_95,
            'best_epoch': self.best_epoch,
            'metrics_history': self.metrics_history,
            'output_dir': self.output_dir,
            'best_model_path': self.best_model_path,
            'last_model_path': self.last_model_path,
            'error_message': self.error_message,
        }
        return data


class DatasetPreparer:
    """Prepares datasets in YOLO format for training"""
    
    def __init__(self, base_dir: Path):
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)
    
    def create_dataset_structure(self, dataset_name: str) -> Dict[str, Path]:
        """Create YOLO dataset directory structure"""
        dataset_dir = self.base_dir / dataset_name
        
        structure = {
            'root': dataset_dir,
            'train_images': dataset_dir / 'images' / 'train',
            'val_images': dataset_dir / 'images' / 'val',
            'train_labels': dataset_dir / 'labels' / 'train',
            'val_labels': dataset_dir / 'labels' / 'val',
        }
        
        for path in structure.values():
            path.mkdir(parents=True, exist_ok=True)
        
        return structure
    
    def create_dataset_yaml(
        self,
        dataset_dir: Path,
        classes: List[str],
        yaml_name: str = "data.yaml"
    ) -> Path:
        """Create YOLO dataset configuration YAML"""
        yaml_path = dataset_dir / yaml_name
        
        config = {
            'path': str(dataset_dir.absolute()),
            'train': 'images/train',
            'val': 'images/val',
            'names': {i: name for i, name in enumerate(classes)},
            'nc': len(classes),
        }
        
        with open(yaml_path, 'w') as f:
            yaml.dump(config, f, default_flow_style=False)
        
        return yaml_path
    
    def add_training_sample(
        self,
        dataset_dir: Path,
        image_data: bytes,
        annotations: List[Dict],
        filename: str,
        is_validation: bool = False
    ) -> bool:
        """
        Add a training sample to the dataset.
        
        Args:
            dataset_dir: Dataset root directory
            image_data: Raw image bytes
            annotations: List of annotations with format:
                [{'class_id': int, 'x_center': float, 'y_center': float, 
                  'width': float, 'height': float}]
                All coordinates are normalized (0-1)
            filename: Image filename (without extension)
            is_validation: If True, add to validation set
        
        Returns:
            True if successful
        """
        if not IMAGING_AVAILABLE:
            raise ImportError("PIL/numpy required for dataset preparation")
        
        # Determine paths
        split = 'val' if is_validation else 'train'
        image_dir = dataset_dir / 'images' / split
        label_dir = dataset_dir / 'labels' / split
        
        image_dir.mkdir(parents=True, exist_ok=True)
        label_dir.mkdir(parents=True, exist_ok=True)
        
        # Save image
        image = Image.open(io.BytesIO(image_data))
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        image_path = image_dir / f"{filename}.jpg"
        image.save(image_path, 'JPEG', quality=95)
        
        # Save labels (YOLO format: class x_center y_center width height)
        label_path = label_dir / f"{filename}.txt"
        with open(label_path, 'w') as f:
            for ann in annotations:
                class_id = ann['class_id']
                x_center = ann['x_center']
                y_center = ann['y_center']
                width = ann['width']
                height = ann['height']
                f.write(f"{class_id} {x_center:.6f} {y_center:.6f} {width:.6f} {height:.6f}\n")
        
        return True
    
    def convert_bbox_to_yolo(
        self,
        xmin: float, ymin: float, xmax: float, ymax: float,
        img_width: int, img_height: int
    ) -> Dict[str, float]:
        """Convert bounding box from xyxy to YOLO format (normalized x_center, y_center, width, height)"""
        x_center = ((xmin + xmax) / 2) / img_width
        y_center = ((ymin + ymax) / 2) / img_height
        width = (xmax - xmin) / img_width
        height = (ymax - ymin) / img_height
        
        return {
            'x_center': x_center,
            'y_center': y_center,
            'width': width,
            'height': height
        }
    
    def get_dataset_stats(self, dataset_dir: Path) -> Dict:
        """Get dataset statistics"""
        train_images = list((dataset_dir / 'images' / 'train').glob('*.[jJ][pP][gG]'))
        train_images += list((dataset_dir / 'images' / 'train').glob('*.[pP][nN][gG]'))
        val_images = list((dataset_dir / 'images' / 'val').glob('*.[jJ][pP][gG]'))
        val_images += list((dataset_dir / 'images' / 'val').glob('*.[pP][nN][gG]'))
        
        # Count annotations per class
        class_counts = {}
        for label_file in (dataset_dir / 'labels' / 'train').glob('*.txt'):
            with open(label_file) as f:
                for line in f:
                    parts = line.strip().split()
                    if parts:
                        class_id = int(parts[0])
                        class_counts[class_id] = class_counts.get(class_id, 0) + 1
        
        return {
            'num_train_images': len(train_images),
            'num_val_images': len(val_images),
            'total_images': len(train_images) + len(val_images),
            'class_counts': class_counts,
            'total_annotations': sum(class_counts.values()),
        }


class YOLOTrainer:
    """Real YOLO Training with Ultralytics"""
    
    def __init__(self, training_dir: str = None):
        """
        Initialize YOLO trainer.
        
        Args:
            training_dir: Directory for training outputs
        """
        if not ULTRALYTICS_AVAILABLE:
            raise ImportError("ultralytics not installed. Run: pip install ultralytics")
        
        if training_dir is None:
            home = Path.home()
            self.training_dir = home / '.visionai' / 'training'
        else:
            self.training_dir = Path(training_dir)
        
        self.training_dir.mkdir(parents=True, exist_ok=True)
        self.datasets_dir = self.training_dir / 'datasets'
        self.datasets_dir.mkdir(exist_ok=True)
        self.runs_dir = self.training_dir / 'runs'
        self.runs_dir.mkdir(exist_ok=True)
        self.exports_dir = self.training_dir / 'exports'
        self.exports_dir.mkdir(exist_ok=True)
        
        # Active jobs
        self.active_jobs: Dict[str, TrainingJob] = {}
        self.stop_flags: Dict[str, bool] = {}
        self._training_threads: Dict[str, threading.Thread] = {}
        
        # Dataset preparer
        self.dataset_preparer = DatasetPreparer(self.datasets_dir)
        
        # Detect device
        self.device = self._detect_device()
    
    def _detect_device(self) -> str:
        """Detect best available device"""
        if not TORCH_AVAILABLE:
            return 'cpu'
        
        if torch.cuda.is_available():
            gpu_name = torch.cuda.get_device_name(0)
            print(f"[GPU] CUDA available: {gpu_name}")
            return '0'  # CUDA device 0
        elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
            print("[GPU] Apple MPS available")
            return 'mps'
        else:
            print("[CPU] Using CPU for training")
            return 'cpu'
    
    def create_training_job(
        self,
        dataset_yaml: str,
        classes: List[str],
        config: TrainingConfig = None,
        num_train: int = 0,
        num_val: int = 0
    ) -> TrainingJob:
        """
        Create a new training job.
        
        Args:
            dataset_yaml: Path to dataset.yaml file
            classes: List of class names
            config: Training configuration
            num_train: Number of training images
            num_val: Number of validation images
        
        Returns:
            TrainingJob instance
        """
        job_id = f"train_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
        config = config or TrainingConfig()
        
        # Set run name if not specified
        if config.run_name is None:
            config.run_name = job_id
        
        job = TrainingJob(
            job_id=job_id,
            config=config,
            status=TrainingStatus.PENDING,
            dataset_path=dataset_yaml,
            classes=classes,
            num_train_images=num_train,
            num_val_images=num_val,
            output_dir=str(self.runs_dir / job_id),
        )
        
        self.active_jobs[job_id] = job
        self.stop_flags[job_id] = False
        
        # Save job config
        self._save_job_state(job)
        
        return job
    
    def start_training(
        self,
        job_id: str,
        progress_callback: Callable[[TrainingJob], None] = None
    ) -> bool:
        """
        Start training in background thread.
        
        Args:
            job_id: Job ID to start
            progress_callback: Optional callback for progress updates
        
        Returns:
            True if training started
        """
        job = self.active_jobs.get(job_id)
        if not job:
            return False
        
        if job.status == TrainingStatus.RUNNING:
            return False
        
        # Start training in background
        thread = threading.Thread(
            target=self._run_training,
            args=(job, progress_callback),
            daemon=True
        )
        self._training_threads[job_id] = thread
        thread.start()
        
        return True
    
    def _run_training(
        self,
        job: TrainingJob,
        progress_callback: Callable[[TrainingJob], None] = None
    ):
        """Run YOLO training (called in background thread)"""
        try:
            job.status = TrainingStatus.PREPARING
            job.started_at = datetime.utcnow()
            self._save_job_state(job)
            
            config = job.config
            
            print(f"\n{'='*60}")
            print(f"Starting Training Job: {job.job_id}")
            print(f"{'='*60}")
            print(f"Base Model: {config.base_model}")
            print(f"Training Mode: {config.training_mode}")
            print(f"Epochs: {config.epochs}")
            print(f"Batch Size: {config.batch_size}")
            print(f"Image Size: {config.image_size}")
            print(f"Device: {self.device}")
            print(f"Dataset: {job.dataset_path}")
            print(f"Classes: {job.classes}")
            print(f"Training Images: {job.num_train_images}")
            print(f"Validation Images: {job.num_val_images}")
            print(f"{'='*60}\n")
            
            # Load base model
            if config.training_mode == TrainingMode.FROM_SCRATCH.value:
                # Create model from scratch (YAML config)
                model = YOLO(f'{config.base_model}.yaml')
            else:
                # Load pretrained model for fine-tuning or transfer
                model = YOLO(f'{config.base_model}.pt')
            
            # Configure training mode
            freeze_layers = None
            if config.training_mode == TrainingMode.TRANSFER.value:
                # Freeze backbone for transfer learning
                freeze_layers = 10  # Freeze first 10 layers
            
            job.status = TrainingStatus.RUNNING
            self._save_job_state(job)
            
            # Build training arguments
            train_args = {
                'data': job.dataset_path,
                'epochs': config.epochs,
                'batch': config.batch_size,
                'imgsz': config.image_size,
                'lr0': config.learning_rate,
                'lrf': config.learning_rate_final / config.learning_rate,  # Final LR ratio
                'momentum': config.momentum,
                'weight_decay': config.weight_decay,
                'warmup_epochs': config.warmup_epochs,
                'patience': config.patience,
                'save_period': config.save_period,
                'device': self.device if config.device == 'auto' else config.device,
                'workers': config.workers,
                'project': str(self.runs_dir),
                'name': job.job_id,
                'exist_ok': True,
                'pretrained': config.training_mode != TrainingMode.FROM_SCRATCH.value,
                'verbose': True,
                'plots': True,
            }
            
            # Add augmentation settings
            if config.augment:
                train_args.update({
                    'augment': True,
                    'hsv_h': config.hsv_h,
                    'hsv_s': config.hsv_s,
                    'hsv_v': config.hsv_v,
                    'degrees': config.degrees,
                    'translate': config.translate,
                    'scale': config.scale,
                    'shear': config.shear,
                    'perspective': config.perspective,
                    'flipud': config.flipud,
                    'fliplr': config.fliplr,
                    'mosaic': config.mosaic,
                    'mixup': config.mixup,
                    'copy_paste': config.copy_paste,
                })
            
            # Add freeze layers for transfer learning
            if freeze_layers:
                train_args['freeze'] = freeze_layers
            
            # Run training
            results = model.train(**train_args)
            
            # Check if stopped
            if self.stop_flags.get(job.job_id, False):
                job.status = TrainingStatus.STOPPED
                print(f"\nTraining stopped by user: {job.job_id}")
            else:
                job.status = TrainingStatus.VALIDATING
                self._save_job_state(job)
                
                # Extract final metrics from results
                if results:
                    # Get best metrics
                    job.best_map50 = float(results.results_dict.get('metrics/mAP50(B)', 0))
                    job.best_map50_95 = float(results.results_dict.get('metrics/mAP50-95(B)', 0))
                
                # Find best and last model paths
                run_dir = Path(train_args['project']) / job.job_id / 'weights'
                if run_dir.exists():
                    best_path = run_dir / 'best.pt'
                    last_path = run_dir / 'last.pt'
                    job.best_model_path = str(best_path) if best_path.exists() else None
                    job.last_model_path = str(last_path) if last_path.exists() else None
                
                job.status = TrainingStatus.COMPLETED
                job.completed_at = datetime.utcnow()
                
                print(f"\n{'='*60}")
                print(f"Training Completed: {job.job_id}")
                print(f"{'='*60}")
                print(f"Best mAP@0.5: {job.best_map50:.4f}")
                print(f"Best mAP@0.5:0.95: {job.best_map50_95:.4f}")
                print(f"Best Model: {job.best_model_path}")
                print(f"{'='*60}\n")
            
        except Exception as e:
            import traceback
            job.status = TrainingStatus.FAILED
            job.error_message = str(e)
            print(f"\nTraining failed: {e}")
            traceback.print_exc()
        
        finally:
            job.completed_at = datetime.utcnow()
            self._save_job_state(job)
            
            if progress_callback:
                progress_callback(job)
    
    def stop_training(self, job_id: str) -> bool:
        """Stop a running training job"""
        if job_id in self.active_jobs:
            self.stop_flags[job_id] = True
            return True
        return False
    
    def get_job_status(self, job_id: str) -> Optional[Dict]:
        """Get training job status"""
        job = self.active_jobs.get(job_id)
        if job:
            return job.to_dict()
        
        # Try loading from disk
        job_dir = self.runs_dir / job_id
        state_path = job_dir / 'training_state.json'
        if state_path.exists():
            with open(state_path) as f:
                return json.load(f)
        
        return None
    
    def _save_job_state(self, job: TrainingJob):
        """Save job state to disk"""
        job_dir = Path(job.output_dir)
        job_dir.mkdir(parents=True, exist_ok=True)
        
        state_path = job_dir / 'training_state.json'
        with open(state_path, 'w') as f:
            json.dump(job.to_dict(), f, indent=2)
    
    def validate_model(
        self,
        model_path: str,
        dataset_yaml: str,
        conf_threshold: float = 0.25,
        iou_threshold: float = 0.6
    ) -> Dict:
        """
        Validate a trained model.
        
        Args:
            model_path: Path to model weights
            dataset_yaml: Path to dataset config
            conf_threshold: Confidence threshold
            iou_threshold: IoU threshold for NMS
        
        Returns:
            Validation metrics
        """
        model = YOLO(model_path)
        
        results = model.val(
            data=dataset_yaml,
            conf=conf_threshold,
            iou=iou_threshold,
            device=self.device,
            verbose=True,
        )
        
        metrics = {
            'precision': float(results.results_dict.get('metrics/precision(B)', 0)),
            'recall': float(results.results_dict.get('metrics/recall(B)', 0)),
            'map50': float(results.results_dict.get('metrics/mAP50(B)', 0)),
            'map50_95': float(results.results_dict.get('metrics/mAP50-95(B)', 0)),
            'fitness': float(results.fitness) if hasattr(results, 'fitness') else 0,
            'conf_threshold': conf_threshold,
            'iou_threshold': iou_threshold,
        }
        
        # Per-class metrics if available
        if hasattr(results, 'ap_class_index') and results.ap_class_index is not None:
            per_class = {}
            names = results.names
            for i, cls_idx in enumerate(results.ap_class_index):
                cls_name = names[cls_idx]
                per_class[cls_name] = {
                    'ap50': float(results.box.ap50[i]),
                    'ap': float(results.box.ap[i]),
                }
            metrics['per_class'] = per_class
        
        return metrics
    
    def export_model(
        self,
        model_path: str,
        export_format: str = 'onnx',
        dynamic: bool = False,
        simplify: bool = True
    ) -> str:
        """
        Export model to different formats.
        
        Args:
            model_path: Path to PyTorch model
            export_format: Target format (onnx, torchscript, tflite, engine)
            dynamic: Dynamic axes for ONNX
            simplify: Simplify ONNX model
        
        Returns:
            Path to exported model
        """
        model = YOLO(model_path)
        
        export_path = model.export(
            format=export_format,
            dynamic=dynamic,
            simplify=simplify,
        )
        
        return str(export_path)
    
    def list_jobs(self, status: str = None) -> List[Dict]:
        """List all training jobs"""
        jobs = []
        
        # Add active jobs
        for job in self.active_jobs.values():
            if status is None or job.status.value == status:
                jobs.append(job.to_dict())
        
        # Add completed jobs from disk
        for job_dir in self.runs_dir.iterdir():
            if job_dir.is_dir():
                state_path = job_dir / 'training_state.json'
                if state_path.exists():
                    with open(state_path) as f:
                        job_data = json.load(f)
                        if job_data['job_id'] not in self.active_jobs:
                            if status is None or job_data['status'] == status:
                                jobs.append(job_data)
        
        return sorted(jobs, key=lambda x: x.get('created_at', ''), reverse=True)


# Import io for image handling
import io


# Singleton instance
_trainer_instance: Optional[YOLOTrainer] = None


def get_yolo_trainer() -> YOLOTrainer:
    """Get singleton YOLOTrainer instance"""
    global _trainer_instance
    if _trainer_instance is None:
        _trainer_instance = YOLOTrainer()
    return _trainer_instance


# Recommended confidence thresholds by use case
CONFIDENCE_THRESHOLDS = {
    'wildlife': {
        'high_precision': 0.5,    # Fewer false positives, may miss some
        'balanced': 0.35,          # Good balance
        'high_recall': 0.2,        # Catch more, some false positives
    },
    'security': {
        'high_precision': 0.6,    # Minimize false alarms
        'balanced': 0.4,           # Standard security
        'high_recall': 0.25,       # Don't miss threats
    },
    'retail': {
        'high_precision': 0.5,    
        'balanced': 0.35,
        'high_recall': 0.25,
    },
    'general': {
        'high_precision': 0.5,
        'balanced': 0.3,
        'high_recall': 0.15,
    },
}


def get_recommended_threshold(use_case: str, mode: str = 'balanced') -> float:
    """Get recommended confidence threshold for use case"""
    thresholds = CONFIDENCE_THRESHOLDS.get(use_case, CONFIDENCE_THRESHOLDS['general'])
    return thresholds.get(mode, 0.3)
