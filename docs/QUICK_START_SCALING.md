# Quick Start: Scaling EcoScan for Bulk Processing

**Last Updated**: December 18, 2025  
**Estimated Time**: 2-4 hours for basic setup

---

## Overview

This guide will help you quickly set up bulk video/image processing capabilities for the EcoScan system. We'll start with a simple setup and incrementally add more advanced features.

---

## Prerequisites

Before starting, ensure you have:

- [ ] Python 3.10+ installed
- [ ] Docker and Docker Compose installed
- [ ] Cloud account (GCP/AWS/Azure) with credits
- [ ] API keys for Google Gemini
- [ ] Basic knowledge of terminal/command line

---

## Phase 1: Local Development Setup (30 minutes)

### Step 1: Set Up Redis Queue (5 min)

Redis will act as our job queue. Let's run it locally with Docker:

```bash
# Start Redis
docker run -d \
  --name ecoscan-redis \
  -p 6379:6379 \
  redis:7-alpine

# Verify it's running
docker ps | grep redis
```

### Step 2: Update Backend Dependencies (5 min)

Add Redis support to your requirements:

```bash
cd backend

# Add to requirements.txt
echo "redis==5.0.1" >> requirements.txt
echo "celery==5.3.4" >> requirements.txt

# Install
pip install -r requirements.txt
```

### Step 3: Create Basic Worker (10 min)

Create a simple worker that processes videos:

```python
# backend/app/workers/__init__.py
# (empty file to make it a package)
```

```python
# backend/app/workers/simple_worker.py

import redis
import json
import time
from loguru import logger

# Connect to Redis
redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)

def process_video(video_path, frame_interval=5):
    """
    Simulate video processing
    """
    logger.info(f"Processing video: {video_path}")
    
    # Simulate work
    time.sleep(2)
    
    logger.info(f"Completed: {video_path}")
    
    return {
        'video_path': video_path,
        'frames_extracted': 100,
        'detections': 5
    }

def worker_loop():
    """
    Main worker loop
    """
    logger.info("Worker started, waiting for jobs...")
    
    while True:
        try:
            # Get job from queue (blocking, 5 second timeout)
            job_data = redis_client.brpop('video_processing_queue', timeout=5)
            
            if job_data:
                _, job_json = job_data
                job = json.loads(job_json)
                
                logger.info(f"Received job: {job}")
                
                # Process the video
                result = process_video(
                    job['video_path'],
                    job.get('frame_interval', 5)
                )
                
                # Store result
                redis_client.set(
                    f"result:{job['job_id']}",
                    json.dumps(result)
                )
                
                logger.info(f"Job {job['job_id']} completed")
                
        except KeyboardInterrupt:
            logger.info("Worker stopped")
            break
        except Exception as e:
            logger.error(f"Error: {e}")
            time.sleep(1)

if __name__ == '__main__':
    worker_loop()
```

### Step 4: Create Job Submission API (10 min)

Add an endpoint to submit batch jobs:

```python
# backend/app/api/batch.py

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uuid
import json
import redis

router = APIRouter(prefix="/api/batch", tags=["batch"])

# Connect to Redis
redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)


class BatchJobRequest(BaseModel):
    video_paths: List[str]
    frame_interval: int = 5
    min_confidence: float = 0.3


class BatchJobResponse(BaseModel):
    batch_id: str
    total_videos: int
    status: str


@router.post("/submit", response_model=BatchJobResponse)
async def submit_batch(request: BatchJobRequest):
    """
    Submit a batch of videos for processing
    """
    batch_id = str(uuid.uuid4())
    
    # Queue each video for processing
    for video_path in request.video_paths:
        job = {
            'job_id': str(uuid.uuid4()),
            'batch_id': batch_id,
            'video_path': video_path,
            'frame_interval': request.frame_interval,
            'min_confidence': request.min_confidence
        }
        
        # Add to queue
        redis_client.lpush('video_processing_queue', json.dumps(job))
    
    # Store batch metadata
    redis_client.hset(f"batch:{batch_id}", mapping={
        'total_videos': len(request.video_paths),
        'status': 'queued'
    })
    
    return BatchJobResponse(
        batch_id=batch_id,
        total_videos=len(request.video_paths),
        status='queued'
    )


@router.get("/status/{batch_id}")
async def get_batch_status(batch_id: str):
    """
    Get status of a batch job
    """
    batch_data = redis_client.hgetall(f"batch:{batch_id}")
    
    if not batch_data:
        raise HTTPException(status_code=404, detail="Batch not found")
    
    # Get queue depth
    queue_depth = redis_client.llen('video_processing_queue')
    
    return {
        'batch_id': batch_id,
        'status': batch_data.get('status', 'unknown'),
        'total_videos': int(batch_data.get('total_videos', 0)),
        'queue_depth': queue_depth
    }
```

Register the router in your main app:

```python
# backend/app/main.py

from app.api import batch

# Add this line with your other router includes
app.include_router(batch.router)
```

### Step 5: Test It! (5 min)

**Terminal 1 - Start backend:**
```bash
cd backend
uvicorn app.main:app --reload --port 5000
```

**Terminal 2 - Start worker:**
```bash
cd backend
python -m app.workers.simple_worker
```

**Terminal 3 - Submit a test batch:**
```bash
curl -X POST http://localhost:5000/api/batch/submit \
  -H "Content-Type: application/json" \
  -d '{
    "video_paths": [
      "s3://my-bucket/video1.mp4",
      "s3://my-bucket/video2.mp4",
      "s3://my-bucket/video3.mp4"
    ],
    "frame_interval": 5
  }'

# Response:
# {
#   "batch_id": "123e4567-e89b-12d3-a456-426614174000",
#   "total_videos": 3,
#   "status": "queued"
# }

# Check status
curl http://localhost:5000/api/batch/status/123e4567-e89b-12d3-a456-426614174000
```

You should see the worker processing jobs in Terminal 2!

---

## Phase 2: Add Real Video Processing (1 hour)

### Step 1: Integrate Existing Services (15 min)

Update the worker to use your existing services:

```python
# backend/app/workers/video_worker.py

import redis
import json
from loguru import logger
from app.services.ai_service import AIService, AnalysisOptions
from app.services.processing import ProcessingService
from app.services.storage_service import get_storage_service

redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)

# Initialize services
ai_service = AIService()
processing_service = ProcessingService()


async def process_video_real(job):
    """
    Actually process a video with AI detection
    """
    logger.info(f"Processing {job['video_path']}")
    
    # 1. Download video from storage
    storage = get_storage_service(job.get('storage_provider', 's3'))
    video_data = await storage.download_file(job['video_path'])
    
    # 2. Extract frames
    frames = []
    async for frame_info in processing_service.extract_frames_from_video(
        video_data,
        interval_seconds=job['frame_interval'],
        max_frames=100  # Limit for testing
    ):
        frames.append(frame_info)
    
    logger.info(f"Extracted {len(frames)} frames")
    
    # 3. Analyze each frame with AI
    detections = []
    options = AnalysisOptions(
        min_confidence=job.get('min_confidence', 0.3),
        sensitivity='medium'
    )
    
    for frame_info in frames:
        result = await ai_service.analyze_image(
            frame_info['frame_data'],
            options
        )
        
        if result.species != 'None':
            detections.append({
                'frame_number': frame_info['frame_number'],
                'timestamp': frame_info['timestamp'],
                'species': result.species,
                'count': result.count,
                'confidence': result.confidence
            })
    
    logger.info(f"Found {len(detections)} detections")
    
    return {
        'video_path': job['video_path'],
        'frames_processed': len(frames),
        'detections': detections
    }
```

### Step 2: Add Progress Tracking (15 min)

```python
# backend/app/api/batch.py

@router.get("/progress/{batch_id}")
async def get_batch_progress(batch_id: str):
    """
    Get detailed progress of batch processing
    """
    # Get all job results for this batch
    cursor = 0
    jobs = []
    
    while True:
        cursor, keys = redis_client.scan(
            cursor,
            match=f"result:*",
            count=100
        )
        
        for key in keys:
            result_data = redis_client.get(key)
            if result_data:
                result = json.loads(result_data)
                if result.get('batch_id') == batch_id:
                    jobs.append(result)
        
        if cursor == 0:
            break
    
    batch_data = redis_client.hgetall(f"batch:{batch_id}")
    total = int(batch_data.get('total_videos', 0))
    completed = len(jobs)
    
    return {
        'batch_id': batch_id,
        'total_videos': total,
        'completed_videos': completed,
        'progress_percentage': (completed / total * 100) if total > 0 else 0,
        'jobs': jobs
    }
```

### Step 3: Add Worker Scaling (15 min)

Run multiple workers for faster processing:

```bash
# Start 3 workers
python -m app.workers.video_worker &
python -m app.workers.video_worker &
python -m app.workers.video_worker &

# Or use Docker Compose
```

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
  
  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "5000:5000"
    environment:
      - REDIS_HOST=redis
      - DATABASE_URL=postgresql://user:pass@db:5432/ecoscan
    depends_on:
      - redis
  
  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    environment:
      - REDIS_HOST=redis
      - GEMINI_API_KEY=${GEMINI_API_KEY}
    depends_on:
      - redis
    deploy:
      replicas: 3  # Run 3 workers

volumes:
  redis_data:
```

Start everything:

```bash
docker-compose up -d --scale worker=3
```

### Step 4: Add Monitoring Dashboard (15 min)

Create a simple monitoring endpoint:

```python
# backend/app/api/batch.py

@router.get("/metrics")
async def get_metrics():
    """
    Get system metrics
    """
    queue_depth = redis_client.llen('video_processing_queue')
    
    # Count active batches
    cursor = 0
    batch_count = 0
    while True:
        cursor, keys = redis_client.scan(cursor, match="batch:*", count=100)
        batch_count += len(keys)
        if cursor == 0:
            break
    
    # Get total processed jobs
    total_processed = redis_client.get('total_jobs_processed') or 0
    
    return {
        'queue_depth': queue_depth,
        'active_batches': batch_count,
        'total_processed': int(total_processed),
        'workers_active': 3  # Update based on actual worker count
    }
```

---

## Phase 3: Cloud Deployment (1 hour)

### Option A: Deploy to Google Cloud Run (Simple)

```bash
# 1. Build and push image
gcloud builds submit --tag gcr.io/your-project/ecoscan-api

# 2. Deploy API
gcloud run deploy ecoscan-api \
  --image gcr.io/your-project/ecoscan-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="REDIS_HOST=your-redis-ip"

# 3. Deploy workers (Cloud Run Jobs)
gcloud run jobs create ecoscan-worker \
  --image gcr.io/your-project/ecoscan-worker \
  --region us-central1 \
  --set-env-vars="REDIS_HOST=your-redis-ip" \
  --tasks 5 \
  --max-retries 3
```

### Option B: Deploy to Kubernetes (Advanced)

```bash
# 1. Create cluster (if not exists)
gcloud container clusters create ecoscan-cluster \
  --num-nodes=3 \
  --machine-type=n1-standard-4 \
  --region=us-central1

# 2. Build and push images
docker build -t gcr.io/your-project/ecoscan-worker -f Dockerfile.worker .
docker push gcr.io/your-project/ecoscan-worker

# 3. Deploy to Kubernetes
kubectl apply -f kubernetes/redis.yaml
kubectl apply -f kubernetes/workers.yaml

# 4. Check status
kubectl get pods
kubectl logs -f deployment/ecoscan-worker
```

---

## Phase 4: Test Bulk Processing (30 minutes)

### Test Script

```python
# scripts/test_bulk_processing.py

import requests
import time
from loguru import logger

API_URL = "http://localhost:5000"

def test_bulk_processing():
    """
    Test bulk processing with sample videos
    """
    # 1. Submit batch
    logger.info("Submitting batch...")
    response = requests.post(f"{API_URL}/api/batch/submit", json={
        "video_paths": [
            f"test/video_{i}.mp4" for i in range(10)
        ],
        "frame_interval": 5,
        "min_confidence": 0.3
    })
    
    batch_id = response.json()['batch_id']
    logger.info(f"Batch submitted: {batch_id}")
    
    # 2. Monitor progress
    while True:
        response = requests.get(f"{API_URL}/api/batch/progress/{batch_id}")
        progress = response.json()
        
        logger.info(
            f"Progress: {progress['completed_videos']}/{progress['total_videos']} "
            f"({progress['progress_percentage']:.1f}%)"
        )
        
        if progress['completed_videos'] >= progress['total_videos']:
            logger.info("Batch complete!")
            break
        
        time.sleep(5)
    
    # 3. Get results
    logger.info("Results:")
    for job in progress['jobs']:
        logger.info(f"  - {job['video_path']}: {len(job['detections'])} detections")


if __name__ == '__main__':
    test_bulk_processing()
```

Run the test:

```bash
python scripts/test_bulk_processing.py
```

---

## Monitoring & Troubleshooting

### Check Queue Status

```bash
# Connect to Redis CLI
docker exec -it ecoscan-redis redis-cli

# Check queue depth
LLEN video_processing_queue

# View queued jobs
LRANGE video_processing_queue 0 10

# Check active batches
KEYS batch:*
```

### Monitor Workers

```bash
# If using Docker Compose
docker-compose logs -f worker

# If using Kubernetes
kubectl logs -f deployment/ecoscan-worker --all-containers=true
```

### Common Issues

**Issue: Workers not processing jobs**
```bash
# Check if Redis is accessible
docker exec -it ecoscan-redis redis-cli PING
# Should return: PONG

# Check if jobs are in queue
docker exec -it ecoscan-redis redis-cli LLEN video_processing_queue
```

**Issue: Out of memory**
```bash
# Limit frame extraction
# In your job submission, reduce max_frames or increase frame_interval

# Or increase worker memory
# In docker-compose.yml:
  worker:
    deploy:
      resources:
        limits:
          memory: 4G
```

**Issue: API keys not working**
```bash
# Verify environment variables
docker exec -it your-worker-container env | grep GEMINI

# Update if needed
docker-compose down
export GEMINI_API_KEY=your-key
docker-compose up -d
```

---

## Next Steps

You now have a working bulk processing system! Here's what to do next:

1. **Add Storage Watchers** - Automatically detect new files
2. **Implement Autoscaling** - Scale workers based on queue depth
3. **Add Cost Controls** - Track and limit processing costs
4. **Custom Models** - Train and deploy specialized models
5. **Advanced Mapping** - Integrate GPS refinement

Refer to the detailed guides:
- [Full System Design](./SCALING_SYSTEM_DESIGN.md)
- [Implementation Guide](./IMPLEMENTATION_GUIDE.md)
- [Architecture Overview](./HLD_HIGH_LEVEL_DESIGN.md)

---

## Cost Estimation

For reference, here's typical costs for processing at scale:

**Small Scale (100 videos/day)**
- Compute: $50-100/month
- Storage: $10-20/month
- AI API: $20-50/month
- **Total: ~$100-200/month**

**Medium Scale (1000 videos/day)**
- Compute: $500-800/month
- Storage: $100-200/month
- AI API: $200-500/month
- **Total: ~$800-1500/month**

**Large Scale (10,000 videos/day)**
- Compute: $2000-4000/month
- Storage: $500-1000/month
- AI API: $2000-5000/month
- **Total: ~$5000-10,000/month**

*Costs can be reduced significantly with:*
- Adaptive frame sampling
- Custom models (reduce API costs)
- Spot/preemptible instances
- Storage lifecycle policies

---

## Support

Questions? Check:
- [GitHub Issues](https://github.com/your-repo/issues)
- [Documentation](./README.md)
- [Architecture Docs](./docs/)

Happy scaling! 🚀

