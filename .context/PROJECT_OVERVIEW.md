# EcoScan Drone AI - Project Overview

## What is EcoScan?

EcoScan Drone AI is an AI-powered wildlife detection and environmental monitoring platform. It analyzes drone footage (images and videos) to detect, classify, and track wildlife, vegetation, and environmental features.

## Primary Use Cases

1. **Wildlife Detection** - Identify animals, count populations, track behaviors
2. **Environmental Monitoring** - Assess ecosystem health, vegetation coverage, terrain analysis
3. **Conservation Research** - Track species over time, identify threats, monitor habitats
4. **Batch Processing** - Analyze large datasets from cloud storage (S3, Azure, Google Cloud)

## Key Features

### Smart Analysis Engine (v3.0)
- **Decision Engine** - Automatically selects optimal analysis method based on image characteristics
- **Three Analysis Modes**:
  - `ML_ONLY` - Fast YOLO11 object detection
  - `LLM_ONLY` - Detailed Gemini Vision AI analysis
  - `HYBRID` - Combines ML bounding boxes with LLM descriptions

### Core Modules
1. **Detection** - Universal object detection (animals, people, vehicles, buildings, text)
2. **Compare** - Side-by-side environment comparison
3. **Reports** - Analytics dashboard with statistics and export
4. **Cloud Storage** - Integration with S3, Azure Blob, Google Cloud, Google Drive
5. **Training** - ML model management (separate route: /training)
6. **Documentation** - API docs and guides

### Video Analysis
- Frame extraction at configurable rates (default: 2 frames/second)
- Key frame detection with detailed AI analysis
- Aggregated results across frames
- Frame thumbnails and annotated images

### Image Annotation
- Bounding boxes drawn on detected objects
- Labels with confidence percentages
- Color-coded by category (animals=green, people=blue, vehicles=red)

## Version History

- **v1.0** - Basic detection with manual mode selection
- **v2.0** - Added mangrove health analysis, environment comparison
- **v3.0** - Smart Analysis Engine, removed mangrove modules, added batch processing

## Target Users

- Wildlife researchers and conservationists
- Drone operators for environmental surveys
- Government agencies for habitat monitoring
- Research institutions
