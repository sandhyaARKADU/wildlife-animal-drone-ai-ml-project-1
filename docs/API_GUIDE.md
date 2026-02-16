# VisionAI Platform - API Guide

## Overview

The VisionAI Platform provides a comprehensive REST API for AI-powered image and video analysis. This guide covers authentication, endpoints, and usage examples.

## Base URL

```
Production: https://api.yourdomain.com/api/v1
Development: http://localhost:5001/api/v1
```

## Authentication

### JWT Bearer Token

Most endpoints require authentication using JWT Bearer tokens.

```bash
# Login to get tokens
curl -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "yourpassword"}'

# Response
{
  "success": true,
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 1800
}

# Use token in requests
curl -X GET "${BASE_URL}/analyze/history" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### API Keys (Coming Soon)

For machine-to-machine integrations, API keys can be used:

```bash
curl -X POST "${BASE_URL}/analyze/image" \
  -H "X-API-Key: your-api-key" \
  -F "file=@image.jpg"
```

---

## Core Endpoints

### Image Analysis

**POST /analyze/image**

Analyze a single image for object detection, scene classification, and more.

```bash
curl -X POST "${BASE_URL}/analyze/image" \
  -H "Authorization: Bearer ${TOKEN}" \
  -F "file=@sample.jpg" \
  -F "mission_id=mission-001" \
  -F "sensitivity=medium" \
  -F "prefer_speed=false"
```

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| file | File | Yes | Image file (JPEG, PNG, WebP, GIF, BMP) |
| mission_id | String | Yes | Mission ID to associate results with |
| sensitivity | String | No | Detection sensitivity: low, medium, high (default: medium) |
| prefer_speed | Boolean | No | Prefer faster ML-only analysis (default: false) |
| prefer_detail | Boolean | No | Prefer detailed LLM analysis (default: false) |

**Response:**
```json
{
  "success": true,
  "detection": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "species": "elephant",
    "count": 2,
    "confidence": 0.95,
    "scene_summary": "Two elephants walking through savanna grassland",
    "bounding_boxes": [
      {
        "xmin": 0.12, "ymin": 0.20, "xmax": 0.45, "ymax": 0.85,
        "label": "elephant", "confidence": 0.97, "category": "animal"
      }
    ],
    "environment": {
      "scene_type": "savanna",
      "vegetation_type": "grassland",
      "weather_conditions": "clear"
    }
  },
  "analysis_method": "hybrid",
  "images": {
    "original": "data:image/jpeg;base64,...",
    "annotated": "data:image/jpeg;base64,..."
  }
}
```

---

### Video Analysis

**POST /analyze/video**

Analyze a video by extracting and analyzing frames.

```bash
curl -X POST "${BASE_URL}/analyze/video" \
  -H "Authorization: Bearer ${TOKEN}" \
  -F "file=@video.mp4" \
  -F "mission_id=mission-002" \
  -F "frame_interval=0.5" \
  -F "max_frames=30" \
  -F "analysis_quality=balanced"
```

**Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| file | File | - | Video file (MP4, AVI, MOV, MKV, WebM) |
| mission_id | String | - | Mission ID |
| frame_interval | Float | 0.5 | Seconds between frame extractions |
| max_frames | Integer | 30 | Maximum frames to analyze |
| sensitivity | String | medium | Detection sensitivity |
| analysis_quality | String | balanced | fast, balanced, or detailed |

**Response:**
```json
{
  "success": true,
  "video_metadata": {
    "filename": "video.mp4",
    "duration_seconds": 45.2,
    "fps": 30,
    "resolution": "1920x1080"
  },
  "analysis_summary": {
    "frames_analyzed": 30,
    "key_frames_analyzed": 8,
    "total_objects_detected": 156,
    "unique_categories": ["person", "car", "dog"]
  },
  "video_summary": {
    "overall_description": "Street scene with pedestrians and vehicles",
    "key_observations": ["12 people detected", "5 cars detected"]
  },
  "detections": [...]
}
```

---

### Batch Processing

**POST /batch/upload**

Submit multiple files for asynchronous batch processing.

```bash
curl -X POST "${BASE_URL}/batch/upload" \
  -H "Authorization: Bearer ${TOKEN}" \
  -F "files=@image1.jpg" \
  -F "files=@image2.jpg" \
  -F "files=@video.mp4" \
  -F "mission_id=batch-001" \
  -F "sensitivity=medium"
```

**Response:**
```json
{
  "success": true,
  "job_id": "job-abc123",
  "mission_id": "batch-001",
  "total_files": 3,
  "status": "queued",
  "message": "Batch job submitted. Use /jobs/job-abc123 to track progress."
}
```

**GET /batch/jobs/{job_id}**

Get batch job status and progress.

```bash
curl -X GET "${BASE_URL}/batch/jobs/job-abc123" \
  -H "Authorization: Bearer ${TOKEN}"
```

**Response:**
```json
{
  "success": true,
  "job_id": "job-abc123",
  "status": "processing",
  "progress_percent": 67,
  "total_files": 3,
  "processed_files": 2,
  "failed_files": 0,
  "detection_count": 15
}
```

---

### Reports & Analytics

**GET /reports/dashboard**

Get dashboard statistics.

```bash
curl -X GET "${BASE_URL}/reports/dashboard?days=30" \
  -H "Authorization: Bearer ${TOKEN}"
```

**Response:**
```json
{
  "success": true,
  "period_days": 30,
  "statistics": {
    "total_detections": 1250,
    "total_missions": 45,
    "average_confidence": 0.87,
    "analysis_methods": {
      "ml": 450,
      "llm": 280,
      "hybrid": 520
    }
  },
  "top_detected": [
    {"name": "person", "count": 523},
    {"name": "car", "count": 312}
  ]
}
```

---

### Privacy & Compliance

**GET /privacy/data/export**

Export all your data (GDPR compliance).

```bash
curl -X GET "${BASE_URL}/privacy/data/export?format=json" \
  -H "Authorization: Bearer ${TOKEN}"
```

**DELETE /privacy/data**

Delete all your data (Right to Erasure).

```bash
curl -X DELETE "${BASE_URL}/privacy/data" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"confirm_deletion": true, "reason": "Account closure"}'
```

---

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "error": "error_type",
  "detail": "Human-readable error message",
  "status_code": 400
}
```

**Common Error Codes:**

| Status | Error Type | Description |
|--------|------------|-------------|
| 400 | VALIDATION_ERROR | Invalid request parameters |
| 401 | UNAUTHORIZED | Missing or invalid authentication |
| 403 | FORBIDDEN | Insufficient permissions |
| 404 | NOT_FOUND | Resource not found |
| 413 | FILE_TOO_LARGE | Uploaded file exceeds size limit |
| 429 | RATE_LIMITED | Too many requests |
| 500 | INTERNAL_ERROR | Server error |

---

## Rate Limits

| Endpoint Type | Limit | Window |
|---------------|-------|--------|
| Authentication | 5 requests | 1 minute |
| Analysis | 10 requests | 1 minute |
| File Upload | 20 requests | 1 minute |
| General API | 60 requests | 1 minute |

Rate limit headers are included in all responses:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
Retry-After: 60  (when rate limited)
```

---

## Webhooks (Coming Soon)

Configure webhooks to receive notifications when:
- Batch jobs complete
- Analysis results are ready
- Scheduled analyses complete

```json
{
  "event": "batch.completed",
  "job_id": "job-abc123",
  "timestamp": "2026-01-24T10:30:00Z",
  "data": {
    "total_files": 100,
    "processed_files": 98,
    "failed_files": 2
  }
}
```

---

## File Limits

| Type | Max Size | Allowed Formats |
|------|----------|-----------------|
| Images | 50 MB | JPEG, PNG, WebP, GIF, BMP |
| Videos | 500 MB | MP4, AVI, MOV, MKV, WebM |

---

## SDK Libraries

### Python

```python
from visionai import VisionAIClient

client = VisionAIClient(
    api_key="your-api-key",
    base_url="https://api.yourdomain.com"
)

# Analyze an image
result = client.analyze_image(
    file_path="image.jpg",
    mission_id="my-mission",
    sensitivity="medium"
)

print(f"Detected: {result.detection.species}")
print(f"Confidence: {result.detection.confidence}")
```

### JavaScript/TypeScript

```typescript
import { VisionAIClient } from '@visionai/sdk';

const client = new VisionAIClient({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.yourdomain.com'
});

const result = await client.analyzeImage({
  file: imageBlob,
  missionId: 'my-mission',
  sensitivity: 'medium'
});

console.log(`Detected: ${result.detection.species}`);
```

---

## Support

- API Documentation: https://api.yourdomain.com/api/docs
- Email: support@visionai-platform.com
- Status Page: https://status.visionai-platform.com
