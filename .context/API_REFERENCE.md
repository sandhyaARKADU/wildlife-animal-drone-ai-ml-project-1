# EcoScan Drone AI - API Reference

Base URL: `http://localhost:5001/api/v1`

## Analysis Endpoints

### POST /analyze/image
Analyze a single image with automatic method selection.

**Request:**
```
Content-Type: multipart/form-data

file: <image file>
mission_id: string
sensitivity: "low" | "medium" | "high" (default: "medium")
prefer_speed: boolean (default: false)
prefer_detail: boolean (default: false)
```

**Response:**
```json
{
  "success": true,
  "detection": {
    "id": "uuid",
    "scene_summary": "A forest scene with deer grazing...",
    "primary_objects": {...},
    "environment": {...},
    "bounding_boxes": [...],
    "confidence": 0.89,
    "objects_count": 5
  },
  "images": {
    "original": "<base64>",
    "annotated": "<base64 with bounding boxes>"
  },
  "analysis_method": "hybrid",
  "decision_factors": {
    "image_size": 1024000,
    "complexity": 0.65,
    "scene_type": "forest",
    "estimated_objects": 8
  }
}
```

### POST /analyze/video
Analyze video with frame extraction.

**Request:**
```
Content-Type: multipart/form-data

file: <video file>
mission_id: string
frame_interval: float (default: 0.5 = 2fps)
max_frames: int (default: 30)
sensitivity: "low" | "medium" | "high"
analysis_quality: "fast" | "balanced" | "detailed" (default: "balanced")
```

**Response:**
```json
{
  "success": true,
  "video_metadata": {
    "filename": "video.mp4",
    "duration_seconds": 15.5,
    "fps": 30,
    "resolution": "1920x1080",
    "total_frames": 465
  },
  "analysis_summary": {
    "frames_analyzed": 30,
    "key_frames_analyzed": 8,
    "total_objects_detected": 45,
    "unique_categories": ["animal", "tree"],
    "primary_analysis_method": "hybrid",
    "analysis_quality": "balanced"
  },
  "video_summary": {
    "overall_description": "...",
    "key_observations": ["Deer herd spotted", "Dense forest"],
    "scene_type": "forest"
  },
  "aggregated_objects": {...},
  "detections": [
    {
      "id": "uuid",
      "frame_timestamp": 0.5,
      "frame_timestamp_formatted": "00:00.50",
      "is_key_frame": true,
      "analysis_method": "hybrid",
      "images": {
        "original": "<base64>",
        "annotated": "<base64>",
        "thumbnail": "<base64>"
      },
      ...detection fields
    }
  ]
}
```

## Storage Endpoints

### GET /storage/providers
List supported storage providers.

**Response:**
```json
{
  "providers": [
    {
      "id": "s3",
      "name": "AWS S3",
      "description": "Amazon Simple Storage Service",
      "requires_auth": true,
      "config_fields": ["access_key_id", "secret_access_key", "bucket", "region"]
    },
    ...
  ]
}
```

### GET /storage/configs
List user's storage configurations.

### POST /storage/configs
Create a new storage configuration.

**Request:**
```json
{
  "provider": "s3",
  "name": "My S3 Bucket",
  "config": {
    "access_key_id": "AKIA...",
    "secret_access_key": "...",
    "bucket": "my-bucket",
    "region": "us-east-1"
  }
}
```

### GET /storage/configs/{config_id}/list
List files from a storage source.

**Query params:**
- `path`: Folder path (default: "")
- `extensions`: Comma-separated file extensions

### POST /storage/configs/{config_id}/import
Import files from storage for analysis.

## Batch Processing Endpoints

### POST /batch/analyze
Batch analyze multiple uploaded images.

**Request:**
```
Content-Type: multipart/form-data

files[]: <image files>
mission_id: string (optional, auto-generated)
```

### POST /batch/storage/{storage_config_id}
Process files from cloud storage.

**Request:**
```
Content-Type: multipart/form-data

path: string (folder path)
max_files: int (default: 100)
extensions: string (comma-separated)
```

### GET /batch/jobs/{job_id}
Get batch job status.

### DELETE /batch/jobs/{job_id}
Cancel a running batch job.

## ML Model Endpoints

### GET /ml/models
List available ML models.

**Response:**
```json
{
  "success": true,
  "models": [
    {
      "id": "yolo11m",
      "name": "YOLO11 Medium (Default)",
      "type": "object_detector",
      "status": "loaded",
      "accuracy": 0.89,
      "speed": "balanced"
    }
  ],
  "smart_analysis": {
    "enabled": true,
    "description": "Decision Engine automatically selects optimal model"
  }
}
```

### POST /ml/models/{model_id}/load
Load a model into memory.

### POST /ml/models/{model_id}/unload
Unload a model from memory.

## Reports Endpoints

### GET /reports/dashboard
Get dashboard statistics.

**Response:**
```json
{
  "success": true,
  "stats": {
    "total_detections": 1250,
    "total_missions": 45,
    "total_comparisons": 12,
    "total_analyses": 1300,
    "species_detected": 35,
    "avg_confidence": 0.85
  },
  "recent_activity": [...],
  "species_distribution": {...}
}
```

### GET /reports/detections
Get paginated detection records with filtering.

**Query params:**
- `page`, `per_page`: Pagination
- `species`: Filter by species
- `min_confidence`: Minimum confidence threshold
- `start_date`, `end_date`: Date range

### GET /reports/export
Export reports as CSV or JSON.

## Environment Endpoints

### POST /environment/compare
Compare two images/analyses.

### GET /environment/analyses
List environment analyses.

## Health Check

### GET /health
```json
{
  "status": "healthy",
  "service": "ecoscan-api",
  "version": "3.0.0"
}
```
