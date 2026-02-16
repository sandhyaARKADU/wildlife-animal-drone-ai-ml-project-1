# VisionAI Platform - ML Model Training Guide

## Overview

VisionAI Platform v4.1 includes a complete ML training system that allows you to:
- Fine-tune YOLO11 models on custom datasets
- Train domain-specific object detectors (wildlife, security, retail)
- Improve detection accuracy for your specific use case
- Export models to multiple formats (PyTorch, ONNX, TensorRT)

## Pre-trained Models (Default)

The platform comes with pre-trained YOLO11 models trained on COCO dataset (80 classes):

| Model | Size | Speed | Accuracy (mAP) | Best For |
|-------|------|-------|----------------|----------|
| `yolo11n` | 6 MB | Fastest | ~82% | Real-time, Edge devices |
| `yolo11s` | 22 MB | Fast | ~85% | Balanced speed/accuracy |
| `yolo11m` | 38 MB | Medium | ~89% | **Default - Recommended** |
| `yolo11l` | 86 MB | Slow | ~92% | High accuracy required |
| `yolo11x` | 137 MB | Slowest | ~94% | Maximum accuracy |

### COCO Classes (80 classes)
Includes: person, car, truck, bus, bicycle, motorcycle, boat, airplane, bird, cat, dog, horse, cow, sheep, elephant, bear, zebra, giraffe, and 62 more common objects.

## When to Train Custom Models

Train a custom model when:
- You need to detect objects NOT in COCO dataset (e.g., specific wildlife species, custom products)
- You need higher accuracy for a specific domain
- The pre-trained model has too many false positives/negatives for your use case
- You want to detect specific subtypes (e.g., "Bengal Tiger" vs just "animal")

## Training Requirements

### Hardware Requirements

| Training Type | Min GPU VRAM | Recommended | Estimated Time |
|--------------|--------------|-------------|----------------|
| Fine-tune (100 epochs) | 4 GB | 8+ GB | 2-6 hours |
| Transfer Learning | 4 GB | 8+ GB | 1-4 hours |
| From Scratch | 8 GB | 16+ GB | 12-48 hours |

**Note:** Training can also run on CPU (much slower) or Apple M1/M2/M3 with MPS.

### Software Requirements

```bash
# Core requirements (already in requirements.txt)
pip install ultralytics>=8.0.0
pip install torch>=2.0.0
pip install torchvision>=0.15.0

# Optional for faster training
pip install nvidia-tensorrt  # NVIDIA GPUs
pip install onnx onnxruntime  # ONNX export
```

## Dataset Preparation

### YOLO Dataset Format

```
dataset/
├── images/
│   ├── train/
│   │   ├── image001.jpg
│   │   ├── image002.jpg
│   │   └── ...
│   └── val/
│       ├── image101.jpg
│       └── ...
├── labels/
│   ├── train/
│   │   ├── image001.txt
│   │   ├── image002.txt
│   │   └── ...
│   └── val/
│       ├── image101.txt
│       └── ...
└── data.yaml
```

### Label Format (YOLO Format)

Each `.txt` file contains one line per object:
```
class_id x_center y_center width height
```

All values are normalized (0-1):
- `class_id`: Integer class ID (0-indexed)
- `x_center`: Center X coordinate / image_width
- `y_center`: Center Y coordinate / image_height
- `width`: Box width / image_width
- `height`: Box height / image_height

**Example** (`image001.txt`):
```
0 0.5 0.5 0.3 0.4
1 0.2 0.8 0.15 0.2
```

### Dataset Configuration (`data.yaml`)

```yaml
path: /path/to/dataset
train: images/train
val: images/val

# Class names (0-indexed)
names:
  0: bengal_tiger
  1: asian_elephant
  2: indian_leopard
  3: wild_boar

nc: 4  # Number of classes
```

## Training Configurations

### Recommended Configurations by Use Case

#### Wildlife Detection
```python
from app.services.ml.training import TrainingConfig

config = TrainingConfig.for_wildlife()
# Optimized for:
# - Various animal poses (flipud enabled)
# - Different scales (large scale augmentation)
# - Natural environments
```

#### Security/CCTV
```python
config = TrainingConfig.for_security()
# Optimized for:
# - Fixed camera angles
# - Variable lighting (hsv_v augmentation)
# - Minimal rotation
```

#### Retail Analytics
```python
config = TrainingConfig.for_retail()
# Optimized for:
# - Indoor lighting
# - Consistent orientations
# - Product detection
```

### Custom Configuration

```python
from app.services.ml.training import TrainingConfig

config = TrainingConfig(
    # Model
    base_model="yolo11m",          # Start with medium
    training_mode="fine_tune",      # fine_tune, transfer, from_scratch
    
    # Training
    epochs=100,
    batch_size=16,                  # Reduce if GPU memory issues
    image_size=640,
    learning_rate=0.01,
    
    # Augmentation
    augment=True,
    hsv_h=0.015,                    # Hue variation
    hsv_s=0.7,                      # Saturation variation
    hsv_v=0.4,                      # Brightness variation
    degrees=15.0,                   # Rotation
    translate=0.1,                  # Translation
    scale=0.5,                      # Scale variation
    flipud=0.5,                     # Vertical flip (for wildlife)
    fliplr=0.5,                     # Horizontal flip
    mosaic=1.0,                     # Mosaic augmentation
    
    # Validation
    patience=50,                    # Early stopping
    save_period=10,                 # Checkpoint frequency
)
```

## Training API

### Starting Training

```python
from app.services.ml.training import get_yolo_trainer, TrainingConfig

# Get trainer
trainer = get_yolo_trainer()

# Prepare dataset (if not already in YOLO format)
structure = trainer.dataset_preparer.create_dataset_structure("my_wildlife_dataset")
yaml_path = trainer.dataset_preparer.create_dataset_yaml(
    structure['root'],
    classes=['tiger', 'elephant', 'leopard', 'deer']
)

# Create training job
job = trainer.create_training_job(
    dataset_yaml=str(yaml_path),
    classes=['tiger', 'elephant', 'leopard', 'deer'],
    config=TrainingConfig.for_wildlife(),
    num_train=500,
    num_val=100
)

# Start training
trainer.start_training(job.job_id)

# Check status
status = trainer.get_job_status(job.job_id)
print(f"Status: {status['status']}")
print(f"Current Epoch: {status['current_epoch']}")
print(f"Best mAP@0.5: {status['best_map50']}")
```

### Using Trained Model

```python
from app.services.ml import ObjectDetector

# Use custom trained model
detector = ObjectDetector(custom_model_path="/path/to/best.pt")

# Detect with sensitivity
result = detector.detect(
    image_data,
    sensitivity='medium',    # low, medium, high
    use_case='wildlife'
)
```

## Confidence Thresholds

### Optimized Thresholds by Use Case

| Use Case | Low (High Precision) | Medium (Balanced) | High (High Recall) |
|----------|---------------------|-------------------|-------------------|
| General | 0.50 | 0.35 | 0.20 |
| Wildlife | 0.50 | 0.35 | 0.20 |
| Security | 0.60 | 0.40 | 0.25 |
| CCTV | 0.55 | 0.40 | 0.25 |
| Retail | 0.50 | 0.35 | 0.25 |
| Survey | 0.45 | 0.30 | 0.18 |

### Choosing Sensitivity

- **LOW**: Minimize false positives. Use for alerting/notification systems.
- **MEDIUM**: Balanced. **Recommended for most use cases.**
- **HIGH**: Catch everything. Use for surveys/research where missing objects is costly.

```python
from app.services.ml.detector import get_confidence_threshold

# Get threshold
threshold = get_confidence_threshold(use_case='security', sensitivity='low')
# Returns: 0.60
```

## Model Export

Export trained models for deployment:

```python
from app.services.ml.training import get_yolo_trainer

trainer = get_yolo_trainer()

# Export to ONNX (recommended for production)
onnx_path = trainer.export_model(
    model_path="/path/to/best.pt",
    export_format="onnx",
    dynamic=True,      # Dynamic batch size
    simplify=True      # Optimize graph
)

# Export formats available:
# - onnx: Cross-platform, web deployment
# - torchscript: PyTorch deployment
# - engine: TensorRT (NVIDIA GPUs)
# - tflite: TensorFlow Lite (mobile)
# - coreml: Apple devices
```

## Training Best Practices

### 1. Dataset Size Guidelines

| Accuracy Target | Images per Class | Total Images (10 classes) |
|-----------------|------------------|---------------------------|
| Basic | 100-300 | 1,000-3,000 |
| Good | 300-1,000 | 3,000-10,000 |
| Excellent | 1,000-5,000 | 10,000-50,000 |

### 2. Image Quality
- Resolution: 640x640 or higher
- Variety: Different angles, lighting, backgrounds
- Balance: Similar number of images per class

### 3. Annotation Quality
- Tight bounding boxes (minimal padding)
- Consistent labeling (same class for same object)
- Include difficult examples (occluded, small objects)

### 4. Training Tips

1. **Start with Fine-tuning**: Always try fine-tuning before training from scratch
2. **Use Pretrained Weights**: `yolo11m.pt` is a good starting point
3. **Monitor Validation**: Stop if val_loss increases for many epochs
4. **Augmentation**: Enable for small datasets, reduce for large datasets
5. **Batch Size**: Larger is better, limited by GPU memory

### 5. Troubleshooting

| Issue | Solution |
|-------|----------|
| Out of Memory | Reduce batch_size or image_size |
| Overfitting | Enable augmentation, reduce epochs |
| Low Accuracy | More training data, check annotations |
| Training Slow | Use GPU, reduce workers on Windows |

## Metrics Explained

- **mAP@0.5**: Mean Average Precision at IoU=0.5 (main metric)
- **mAP@0.5:0.95**: Mean AP across IoU 0.5-0.95 (stricter)
- **Precision**: True Positives / (True Positives + False Positives)
- **Recall**: True Positives / (True Positives + False Negatives)
- **Box Loss**: Bounding box regression loss
- **Cls Loss**: Classification loss
- **DFL Loss**: Distribution Focal Loss (box quality)

### Target Metrics

| Quality | mAP@0.5 | mAP@0.5:0.95 |
|---------|---------|--------------|
| Basic | > 0.5 | > 0.3 |
| Good | > 0.7 | > 0.5 |
| Excellent | > 0.85 | > 0.65 |
| State-of-art | > 0.95 | > 0.75 |

## API Endpoints (Training)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/ml/models/train` | POST | Start training job |
| `/api/v1/ml/models/train/{job_id}/status` | GET | Get training status |
| `/api/v1/ml/models/train/{job_id}/stop` | POST | Stop training |
| `/api/v1/ml/models/{model_id}/evaluate` | POST | Evaluate model |
| `/api/v1/ml/models/{model_id}/export` | POST | Export model |

## Example: Training Wildlife Detector

```bash
# 1. Prepare dataset in YOLO format
# Place images in dataset/images/train and dataset/images/val
# Place labels in dataset/labels/train and dataset/labels/val
# Create dataset/data.yaml

# 2. Start training via API
curl -X POST http://localhost:5001/api/v1/ml/models/train \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_path": "/path/to/dataset/data.yaml",
    "config": {
      "base_model": "yolo11m",
      "epochs": 100,
      "batch_size": 16,
      "training_mode": "fine_tune"
    }
  }'

# 3. Monitor progress
curl http://localhost:5001/api/v1/ml/models/train/TRAIN_JOB_ID/status

# 4. Use trained model
# Set custom_model_path in analysis requests
```

## Summary

1. **Default models work well** for COCO objects (80 classes)
2. **Fine-tune for domain-specific** detection (wildlife, security, retail)
3. **Use appropriate sensitivity** based on your tolerance for false positives
4. **Minimum 100-300 images per class** for basic accuracy
5. **Export to ONNX** for production deployment
