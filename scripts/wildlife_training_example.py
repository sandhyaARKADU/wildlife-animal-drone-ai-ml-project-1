#!/usr/bin/env python3
"""
Wildlife Detection Training Example
====================================

This script demonstrates how to train a custom YOLO model for wildlife detection.
It includes:
1. Dataset preparation in YOLO format
2. Training configuration for wildlife
3. Training execution with progress tracking
4. Model validation and export

Usage:
    cd backend
    python ../scripts/wildlife_training_example.py

Requirements:
    - ultralytics>=8.0.0
    - torch>=2.0.0
    - A dataset of wildlife images with annotations
"""

import os
import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

from datetime import datetime


def print_header(title: str):
    """Print a formatted header"""
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}\n")


def check_dependencies():
    """Check if required dependencies are installed"""
    print_header("Checking Dependencies")
    
    missing = []
    
    try:
        import torch
        print(f"✓ PyTorch: {torch.__version__}")
        
        if torch.cuda.is_available():
            print(f"  └─ CUDA: {torch.version.cuda}")
            print(f"  └─ GPU: {torch.cuda.get_device_name(0)}")
        elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
            print(f"  └─ Apple MPS: Available")
        else:
            print(f"  └─ Device: CPU")
    except ImportError:
        missing.append("torch")
    
    try:
        import ultralytics
        print(f"✓ Ultralytics: {ultralytics.__version__}")
    except ImportError:
        missing.append("ultralytics")
    
    try:
        import numpy as np
        print(f"✓ NumPy: {np.__version__}")
    except ImportError:
        missing.append("numpy")
    
    try:
        from PIL import Image
        print(f"✓ Pillow: Available")
    except ImportError:
        missing.append("pillow")
    
    if missing:
        print(f"\n❌ Missing dependencies: {', '.join(missing)}")
        print(f"   Install with: pip install {' '.join(missing)}")
        return False
    
    return True


def create_sample_dataset():
    """Create a sample dataset structure for demonstration"""
    print_header("Creating Sample Dataset Structure")
    
    from app.services.ml.training import get_yolo_trainer
    
    trainer = get_yolo_trainer()
    
    # Wildlife classes for demonstration
    classes = [
        "bengal_tiger",
        "asian_elephant", 
        "indian_leopard",
        "sambar_deer",
        "wild_boar",
        "indian_bison",
        "sloth_bear",
        "spotted_deer",
    ]
    
    dataset_name = "wildlife_demo"
    
    # Create dataset structure
    print(f"Creating dataset: {dataset_name}")
    print(f"Classes: {', '.join(classes)}")
    
    structure = trainer.dataset_preparer.create_dataset_structure(dataset_name)
    yaml_path = trainer.dataset_preparer.create_dataset_yaml(
        structure['root'],
        classes
    )
    
    print(f"\n✓ Dataset created at: {structure['root']}")
    print(f"  ├─ YAML config: {yaml_path}")
    print(f"  ├─ Train images: {structure['train_images']}")
    print(f"  ├─ Val images: {structure['val_images']}")
    print(f"  ├─ Train labels: {structure['train_labels']}")
    print(f"  └─ Val labels: {structure['val_labels']}")
    
    print("\n📝 Next Steps:")
    print("   1. Add training images to:", structure['train_images'])
    print("   2. Add validation images to:", structure['val_images'])
    print("   3. Add label files (YOLO format) to labels folders")
    print("   4. Run training with the YAML path above")
    
    return str(yaml_path), classes


def show_training_config():
    """Show available training configurations"""
    print_header("Training Configurations")
    
    from app.services.ml.training import TrainingConfig
    
    configs = {
        "default": TrainingConfig(),
        "wildlife": TrainingConfig.for_wildlife(),
        "security": TrainingConfig.for_security(),
        "retail": TrainingConfig.for_retail(),
    }
    
    print("Available presets:\n")
    
    for name, config in configs.items():
        print(f"📋 {name.upper()}")
        print(f"   Epochs: {config.epochs}")
        print(f"   Batch Size: {config.batch_size}")
        print(f"   Image Size: {config.image_size}")
        print(f"   Learning Rate: {config.learning_rate}")
        print(f"   Augmentation: {config.augment}")
        if name == "wildlife":
            print(f"   Flip UD: {config.flipud} (for varied poses)")
            print(f"   Rotation: {config.degrees}°")
        print()


def show_confidence_thresholds():
    """Show recommended confidence thresholds"""
    print_header("Confidence Thresholds")
    
    from app.services.ml.detector import CONFIDENCE_THRESHOLDS, DetectionSensitivity
    
    print("Recommended thresholds by use case:\n")
    
    for use_case, levels in CONFIDENCE_THRESHOLDS.items():
        print(f"🎯 {use_case.upper()}")
        for sens, threshold in levels.items():
            sens_name = sens.value
            desc = {
                'low': '(fewer detections, high precision)',
                'medium': '(balanced, recommended)',
                'high': '(more detections, may have false positives)',
            }.get(sens_name, '')
            print(f"   {sens_name:8s}: {threshold:.2f} {desc}")
        print()


def demonstrate_training_api():
    """Demonstrate the training API flow"""
    print_header("Training API Demonstration")
    
    print("📡 API Endpoints Available:\n")
    
    endpoints = [
        ("POST", "/api/v1/ml/training/datasets", "Create a new dataset"),
        ("POST", "/api/v1/ml/training/datasets/{name}/samples", "Add training samples"),
        ("GET", "/api/v1/ml/training/datasets/{name}/stats", "Get dataset statistics"),
        ("POST", "/api/v1/ml/training/yolo/start", "Start YOLO training"),
        ("GET", "/api/v1/ml/training/yolo/{job_id}", "Get training status"),
        ("POST", "/api/v1/ml/training/yolo/{job_id}/stop", "Stop training"),
        ("GET", "/api/v1/ml/training/yolo/jobs", "List all training jobs"),
        ("POST", "/api/v1/ml/training/yolo/validate", "Validate a trained model"),
        ("POST", "/api/v1/ml/training/yolo/export", "Export model to ONNX/etc"),
        ("GET", "/api/v1/ml/training/configs", "Get training presets"),
        ("GET", "/api/v1/ml/confidence-thresholds", "Get confidence thresholds"),
    ]
    
    for method, path, desc in endpoints:
        print(f"  {method:6s} {path}")
        print(f"         └─ {desc}")
    
    print("\n📋 Example: Start Training via API")
    print("""
    curl -X POST http://localhost:5001/api/v1/ml/training/yolo/start \\
      -H "Content-Type: application/json" \\
      -d '{
        "dataset_yaml": "/path/to/data.yaml",
        "classes": ["tiger", "elephant", "leopard"],
        "base_model": "yolo11m",
        "training_mode": "fine_tune",
        "epochs": 100,
        "batch_size": 16,
        "use_case": "wildlife"
      }'
    """)


def run_demo_training():
    """Run a demonstration training (requires actual dataset)"""
    print_header("Demo Training")
    
    print("⚠️  Note: Actual training requires a labeled dataset.")
    print("   This demo shows the training workflow.\n")
    
    from app.services.ml.training import get_yolo_trainer, TrainingConfig
    
    trainer = get_yolo_trainer()
    
    # Show device info
    print(f"🖥️  Training Device: {trainer.device}")
    print(f"📁 Training Directory: {trainer.training_dir}")
    print(f"📂 Datasets Directory: {trainer.datasets_dir}")
    
    # Show training config for wildlife
    config = TrainingConfig.for_wildlife()
    print(f"\n📋 Wildlife Training Config:")
    print(f"   Base Model: {config.base_model}")
    print(f"   Mode: {config.training_mode}")
    print(f"   Epochs: {config.epochs}")
    print(f"   Batch Size: {config.batch_size}")
    print(f"   Image Size: {config.image_size}")
    print(f"   Learning Rate: {config.learning_rate}")
    print(f"   Early Stopping Patience: {config.patience}")
    
    # Augmentation settings
    print(f"\n🎨 Data Augmentation:")
    print(f"   HSV-Hue: {config.hsv_h}")
    print(f"   HSV-Saturation: {config.hsv_s}")
    print(f"   HSV-Value: {config.hsv_v}")
    print(f"   Rotation: ±{config.degrees}°")
    print(f"   Scale: ±{config.scale}")
    print(f"   Flip Horizontal: {config.fliplr}")
    print(f"   Flip Vertical: {config.flipud}")
    print(f"   Mosaic: {config.mosaic}")


def main():
    """Main function"""
    print("\n" + "="*60)
    print("  VisionAI Platform - Wildlife Training Example")
    print("  Version 4.1 - Enhanced ML Training")
    print("="*60)
    
    # Check dependencies
    if not check_dependencies():
        print("\n❌ Please install missing dependencies and try again.")
        return
    
    # Show training configurations
    show_training_config()
    
    # Show confidence thresholds
    show_confidence_thresholds()
    
    # Create sample dataset structure
    yaml_path, classes = create_sample_dataset()
    
    # Demonstrate training API
    demonstrate_training_api()
    
    # Run demo training info
    run_demo_training()
    
    # Summary
    print_header("Summary")
    print("✅ Sample dataset structure created")
    print("✅ Training configurations available")
    print("✅ API endpoints documented")
    print("")
    print("📚 Next Steps:")
    print("   1. Add your wildlife images to the dataset folders")
    print("   2. Create YOLO format labels for each image")
    print("   3. Start the backend server: python -m app.main")
    print("   4. Navigate to http://localhost:5173/training")
    print("   5. Or use the API endpoints to start training")
    print("")
    print("📖 Documentation: .context/ML_TRAINING_GUIDE.md")
    print("")


if __name__ == "__main__":
    main()
