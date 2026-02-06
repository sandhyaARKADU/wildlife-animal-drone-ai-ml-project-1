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

### POST /analyze/video/stream
**Stream video analysis with Server-Sent Events (SSE).**

Returns real-time results as each frame is analyzed, allowing the client to display progressive results rather than waiting for all frames.

**Request:**
```
Content-Type: multipart/form-data

file: <video file>
mission_id: string
frame_interval: float (default: 0.5 = 2fps)
max_frames: int (default: 30)
sensitivity: "low" | "medium" | "high"
analysis_quality: "fast" | "balanced" | "detailed"
analysis_mode: "general" | "survey" | "cctv" | "environmental"
enable_anomaly_detection: boolean (default: false)
```

**Response:** `text/event-stream` (SSE)

**Event Types:**

1. **metadata** - Video information
```json
data: {
  "type": "metadata",
  "video_metadata": {
    "filename": "video.mp4",
    "duration_seconds": 15.5,
    "fps": 30,
    "resolution": "1920x1080",
    "total_frames": 465
  },
  "timestamp": "2026-02-04T12:00:00.000Z"
}
```

2. **frame_count** - Total frames to analyze
```json
data: {
  "type": "frame_count",
  "total_frames": 30,
  "skipped_similar": 5,
  "timestamp": "2026-02-04T12:00:01.000Z"
}
```

3. **frame** - Individual frame result (sent for each frame)
```json
data: {
  "type": "frame",
  "frame_index": 0,
  "total_frames": 30,
  "progress_percent": 3.3,
  "frame_result": {
    "scene_summary": "...",
    "detected_objects": {...},
    "bounding_boxes": [...],
    "confidence": 0.89,
    "frame_timestamp": 0.5,
    "frame_timestamp_formatted": "00:00.50",
    "is_key_frame": true,
    "analysis_method": "hybrid",
    "images": {
      "original": "<base64>",
      "annotated": "<base64>",
      "thumbnail": "<base64>"
    }
  },
  "timestamp": "2026-02-04T12:00:02.000Z"
}
```

4. **summary** - Final aggregated summary
```json
data: {
  "type": "summary",
  "analysis_summary": {
    "frames_analyzed": 30,
    "key_frames_analyzed": 8,
    "total_objects_detected": 45,
    "primary_analysis_method": "hybrid"
  },
  "video_summary": {
    "overall_description": "...",
    "key_observations": ["..."],
    "scene_type": "forest"
  },
  "timestamp": "2026-02-04T12:00:30.000Z"
}
```

5. **complete** - Processing finished
```json
data: {
  "type": "complete",
  "success": true,
  "message": "Analyzed 30 frames (5 similar skipped, 8 with detailed AI analysis)",
  "timestamp": "2026-02-04T12:00:31.000Z"
}
```

6. **error** - Fatal error
```json
data: {
  "type": "error",
  "error": "Error message",
  "timestamp": "2026-02-04T12:00:05.000Z"
}
```

### GET /analyze/video/stream/status
Get streaming endpoint status and capabilities.

**Response:**
```json
{
  "success": true,
  "streaming_enabled": true,
  "supported_events": ["metadata", "frame_count", "frame", "frame_error", "summary", "complete", "error"],
  "supported_analysis_modes": ["general", "survey", "cctv", "environmental"],
  "supported_quality_modes": ["fast", "balanced", "detailed"],
  "default_settings": {
    "frame_interval": 0.5,
    "max_frames": 30,
    "sensitivity": "medium",
    "analysis_quality": "balanced"
  }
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
