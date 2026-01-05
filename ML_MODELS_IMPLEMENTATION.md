# ML Models Implementation Guide

## 🎯 Overview

This system now supports **two analysis modes**:
1. **LLM Service** (Default) - Uses Google Gemini for comprehensive scene analysis
2. **ML Models** - Uses YOLO11 and custom classification models for real-time inference

## 🏗️ Architecture

### Backend Structure

```
backend/app/services/
├── ai_service.py              # LLM service (Gemini)
├── ml_service.py              # ML orchestrator (NEW)
└── models/                    # ML models package (NEW)
    ├── __init__.py
    ├── model_manager.py       # Model download & caching
    ├── object_detector.py     # YOLO11 wrapper
    └── mangrove_health_classifier.py  # Health classification
```

### Models Used

1. **YOLO11n (Nano)** - Object Detection
   - Detects: Animals, buildings, vehicles
   - Optimized for real-time on Mac M4
   - Auto-downloads on first run

2. **ResNet50** - Mangrove Health Classification
   - Pre-trained on ImageNet
   - Custom classifier head (4 classes: healthy, stressed, declining, dead)
   - Ready for fine-tuning with your data

## 🚀 Setup Instructions

### 1. Install ML Dependencies

```bash
cd backend
source venv/bin/activate  # or your venv
pip install -r requirements.txt
```

This will install:
- `torch>=2.5.0` - PyTorch with MPS support (Mac M4)
- `torchvision>=0.20.0` - Vision models
- `ultralytics>=8.3.0` - YOLO11

### 2. First Run

On first analysis with ML mode:
- YOLO11 model will auto-download (~6MB)
- Models cached in `~/.ultralytics/` (YOLO) and `~/.ecoscan_models/` (custom)

### 3. Device Detection

The system automatically detects:
- **MPS** (Metal Performance Shaders) - Mac M4/M3/M2
- **CUDA** - NVIDIA GPUs
- **CPU** - Fallback

## 📊 Usage

### Frontend Toggle

Both **Object Detector** and **Mangrove Analyzer** components now have:

```
Analysis Mode:
[🤖 LLM Service] [🧠 ML Models]
```

- **LLM Service**: Comprehensive analysis with scene descriptions
- **ML Models**: Fast, real-time object detection

### API Usage

All analysis endpoints accept `analysis_mode` parameter:

```bash
# Object Detection - ML Mode
curl -X POST http://localhost:5001/api/v1/analyze/image \
  -F "file=@image.jpg" \
  -F "mission_id=mission-123" \
  -F "analysis_mode=ml" \
  -F "min_confidence=0.3"

# Mangrove Analysis - ML Mode
curl -X POST http://localhost:5001/api/v1/mangrove/analyze/image \
  -F "file=@mangrove.jpg" \
  -F "mission_id=mission-123" \
  -F "analysis_mode=ml" \
  -F "min_confidence=0.4"
```

## 🔧 Model Details

### Object Detector (YOLO11)

**Capabilities:**
- ✅ Animals (birds, cats, dogs, horses, etc.)
- ✅ Buildings
- ✅ Vehicles
- ⚠️ Trees (estimated, not directly detected)
- ⚠️ Water bodies (not detected - needs custom model)

**Output Format:**
- Bounding boxes with confidence scores
- Categorized detections (animal, structure, vehicle, other)
- Scene summary
- Ecological assessment

### Mangrove Health Classifier

**Health Classes:**
1. **Healthy** (80-100 score)
2. **Stressed** (60-79 score)
3. **Declining** (30-59 score)
4. **Dead** (0-29 score)

**Metrics Estimated:**
- Health score (0-100)
- Leaf color distribution (green/yellow/brown %)
- Defoliation percentage
- Canopy density

**Note:** Currently uses pre-trained ResNet50. For production, fine-tune with your mangrove health dataset.

## 🎓 Fine-Tuning Guide (Future)

### For Mangrove Health Model

1. **Prepare Dataset:**
   ```
   data/
   ├── healthy/
   │   ├── img1.jpg
   │   └── ...
   ├── stressed/
   ├── declining/
   └── dead/
   ```

2. **Train Model:**
   ```python
   # See: backend/app/services/models/mangrove_health_classifier.py
   # Modify _load_model() to load your fine-tuned weights
   ```

3. **Save Model:**
   ```python
   torch.save(model.state_dict(), 'mangrove_health_v2.pt')
   # Place in ~/.ecoscan_models/mangrove_health/
   ```

## ⚡ Performance

### MacBook Pro M4 (48GB RAM)

**ML Models Mode:**
- Image analysis: ~200-500ms per image
- Real-time video: ~2-5 FPS (depends on resolution)
- Memory: ~2-4GB for models

**LLM Service Mode:**
- Image analysis: ~2-5 seconds per image
- API-dependent latency
- More detailed descriptions

## 🔄 Switching Between Modes

The toggle is **per-request**. You can:
- Use ML for quick scans
- Use LLM for detailed reports
- Mix both as needed

## 🐛 Troubleshooting

### Model Download Fails
- Check internet connection
- YOLO downloads to `~/.ultralytics/`
- Verify write permissions

### MPS Not Available
- Ensure PyTorch 2.5.0+
- Check: `torch.backends.mps.is_available()`
- Falls back to CPU automatically

### Out of Memory
- Use YOLO11n (nano) instead of larger variants
- Reduce batch size in video processing
- Close other applications

## 📝 Next Steps

1. **Collect Training Data** for mangrove health
2. **Fine-tune ResNet50** on your dataset
3. **Add Tree Detection Model** (YOLO fine-tuned or custom)
4. **Add Water Body Detection** (segmentation model)
5. **Optimize for Production** (model quantization, ONNX export)

## 🎉 Ready to Use!

The ML models are ready for testing. Start the backend and try the toggle in the frontend!

```bash
# Backend
cd backend
uvicorn app.main:app --reload --port 5001

# Frontend
cd frontend
npm run dev
```

Visit: http://localhost:5173
- Click "🔍 Detection" or "🌳 Health"
- Toggle between "🤖 LLM Service" and "🧠 ML Models"
- Upload an image and analyze!

