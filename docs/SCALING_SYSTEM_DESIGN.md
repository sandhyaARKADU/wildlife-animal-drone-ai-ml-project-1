# EcoScan Drone AI — Advanced Scaling System Design

**Version**: 2.0  
**Date**: December 18, 2025  
**Purpose**: System design for bulk processing and custom model deployment

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Bulk Media Processing Architecture](#2-bulk-media-processing-architecture)
3. [Custom Model Training & Deployment](#3-custom-model-training--deployment)
4. [Precision Geospatial Mapping](#4-precision-geospatial-mapping)
5. [Infrastructure & Scaling Strategy](#5-infrastructure--scaling-strategy)
6. [Cost Optimization](#6-cost-optimization)
7. [Implementation Roadmap](#7-implementation-roadmap)
8. [Monitoring & Operations](#8-monitoring--operations)

---

## 1. Executive Summary

### 1.1 Key Requirements

**Bulk Processing Capability**
- Handle dumps of thousands of videos/images simultaneously
- Process 100GB-10TB batches efficiently
- Support multiple storage sources (S3, GCS, Azure, Google Drive)
- Maintain processing SLA (< 24 hours for large batches)

**Custom Model Integration**
- Train species-specific detection models
- Deploy behavior analysis models
- Support model versioning and A/B testing
- Integrate custom models alongside Gemini

**Precise Geospatial Mapping**
- Extract GPS from EXIF/video metadata
- Calculate precise coordinates from drone telemetry
- Map detections accurately on Google Maps
- Track animal movement paths over time

### 1.2 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          ECOSCAN SCALED ARCHITECTURE                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │                        INGESTION LAYER                                │  │
│   │                                                                       │  │
│   │  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐         │  │
│   │  │   S3     │   │   GCS    │   │  Azure   │   │  Drive   │         │  │
│   │  │  Watcher │   │ Watcher  │   │ Watcher  │   │ Watcher  │         │  │
│   │  └────┬─────┘   └────┬─────┘   └────┬─────┘   └────┬─────┘         │  │
│   │       │              │              │              │                 │  │
│   │       └──────────────┴──────────────┴──────────────┘                 │  │
│   │                              │                                        │  │
│   │                              ▼                                        │  │
│   │                     ┌──────────────────┐                             │  │
│   │                     │  Bulk Import API  │                             │  │
│   │                     │  - Batch creation │                             │  │
│   │                     │  - Validation     │                             │  │
│   │                     │  - Metadata scan  │                             │  │
│   │                     └────────┬─────────┘                             │  │
│   └────────────────────────────────┼─────────────────────────────────────┘  │
│                                   │                                         │
│   ┌───────────────────────────────┼─────────────────────────────────────┐  │
│   │                        ORCHESTRATION LAYER                           │  │
│   │                               │                                      │  │
│   │                               ▼                                      │  │
│   │                     ┌──────────────────┐                            │  │
│   │                     │  Job Coordinator │                            │  │
│   │                     │  - Batch splitting│                            │  │
│   │                     │  - Priority queue │                            │  │
│   │                     │  - Load balancing │                            │  │
│   │                     └────────┬─────────┘                            │  │
│   │                              │                                       │  │
│   │              ┌───────────────┼───────────────┐                      │  │
│   │              │               │               │                      │  │
│   │              ▼               ▼               ▼                      │  │
│   │     ┌───────────────┐ ┌───────────────┐ ┌───────────────┐         │  │
│   │     │ Redis Queue 1 │ │ Redis Queue 2 │ │ Redis Queue N │         │  │
│   │     │ (High Prio)   │ │ (Normal)      │ │ (Low Prio)    │         │  │
│   │     └───────┬───────┘ └───────┬───────┘ └───────┬───────┘         │  │
│   └─────────────┼───────────────────┼───────────────────┼───────────────┘  │
│                 │                   │                   │                   │
│   ┌─────────────┼───────────────────┼───────────────────┼───────────────┐  │
│   │          PROCESSING LAYER       │                   │               │  │
│   │                 │               │                   │               │  │
│   │    ┌────────────┴────────┬──────┴──────┬───────────┴────────┐      │  │
│   │    │                     │             │                    │      │  │
│   │    ▼                     ▼             ▼                    ▼      │  │
│   │ ┌──────┐             ┌──────┐      ┌──────┐            ┌──────┐   │  │
│   │ │Worker│             │Worker│      │Worker│            │Worker│   │  │
│   │ │ Pod 1│             │ Pod 2│      │ Pod N│            │GPU   │   │  │
│   │ │      │             │      │      │      │            │Pod   │   │  │
│   │ │Frame │             │Frame │      │Frame │            │Custom│   │  │
│   │ │Extract│            │Extract│     │Extract│           │Model │   │  │
│   │ └──┬───┘             └──┬───┘      └──┬───┘            └──┬───┘   │  │
│   │    │                    │             │                   │       │  │
│   │    ├────────────────────┴─────────────┴───────────────────┤       │  │
│   │    │                                                       │       │  │
│   │    ▼                                                       ▼       │  │
│   │ ┌───────────────────────────┐               ┌──────────────────┐  │  │
│   │ │   AI Service Router       │               │  Custom Model    │  │  │
│   │ │   - Gemini Vision         │               │  Inference       │  │  │
│   │ │   - Custom Models         │               │  - TensorFlow    │  │  │
│   │ │   - Model selection       │               │  - PyTorch       │  │  │
│   │ │   - Result aggregation    │               │  - ONNX          │  │  │
│   │ └────────────┬──────────────┘               └────────┬─────────┘  │  │
│   └──────────────┼────────────────────────────────────────┼────────────┘  │
│                  │                                        │               │
│   ┌──────────────┼────────────────────────────────────────┼────────────┐  │
│   │           STORAGE & ANALYTICS LAYER                   │            │  │
│   │              │                                        │            │  │
│   │              ▼                                        ▼            │  │
│   │  ┌───────────────────────┐              ┌─────────────────────┐   │  │
│   │  │  PostgreSQL/MySQL     │              │   Object Storage    │   │  │
│   │  │  - Detections         │              │   - Processed media │   │  │
│   │  │  - Missions           │              │   - Model artifacts │   │  │
│   │  │  - Animal locations   │              │   - Thumbnails      │   │  │
│   │  │  - Processing status  │              │   - Exports         │   │  │
│   │  └───────────────────────┘              └─────────────────────┘   │  │
│   │              │                                        │            │  │
│   │              ▼                                        ▼            │  │
│   │  ┌───────────────────────────────────────────────────────────┐    │  │
│   │  │                  Analytics Database                        │    │  │
│   │  │                  (BigQuery / Snowflake)                   │    │  │
│   │  │  - Time-series data                                       │    │  │
│   │  │  - Species trends                                          │    │  │
│   │  │  - Geospatial queries                                      │    │  │
│   │  └───────────────────────────────────────────────────────────┘    │  │
│   └───────────────────────────────────────────────────────────────────┘  │
│                                                                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Bulk Media Processing Architecture

### 2.1 Batch Ingestion System

#### 2.1.1 Storage Watchers

Automated watchers monitor configured storage locations for new media:

```python
# Pseudo-code for Storage Watcher Service
class StorageWatcher:
    """
    Monitors storage locations for new media dumps
    """
    
    def __init__(self, storage_config):
        self.storage = storage_config
        self.queue = RedisQueue('bulk-import')
        
    async def scan_for_new_media(self):
        """
        Periodically scan storage for new files
        """
        while True:
            # Get list of unprocessed files
            files = await self.storage.list_files(
                prefix=self.prefix,
                modified_after=self.last_scan
            )
            
            # Group into batches
            batches = self.create_batches(
                files, 
                max_batch_size=1000,
                max_batch_gb=50
            )
            
            # Create batch jobs
            for batch in batches:
                batch_job = {
                    'batch_id': uuid.uuid4(),
                    'files': batch['files'],
                    'total_size': batch['size'],
                    'priority': self.calculate_priority(batch),
                    'storage_provider': self.storage.provider,
                    'created_at': datetime.utcnow()
                }
                
                await self.queue.enqueue(batch_job)
                
            await asyncio.sleep(self.scan_interval)
    
    def create_batches(self, files, max_batch_size, max_batch_gb):
        """
        Smart batching based on file types and sizes
        """
        batches = []
        current_batch = []
        current_size = 0
        
        # Sort: images first, then short videos, then long videos
        sorted_files = sorted(
            files, 
            key=lambda f: (f['type'], f['size'])
        )
        
        for file in sorted_files:
            if (len(current_batch) >= max_batch_size or 
                current_size + file['size'] >= max_batch_gb * 1024**3):
                
                batches.append({
                    'files': current_batch,
                    'size': current_size
                })
                current_batch = []
                current_size = 0
            
            current_batch.append(file)
            current_size += file['size']
        
        if current_batch:
            batches.append({
                'files': current_batch,
                'size': current_size
            })
        
        return batches
```

#### 2.1.2 Bulk Import API

REST API endpoints for manual batch imports:

```python
# API Endpoints
@router.post("/api/batch/import")
async def create_batch_import(
    source: str,  # s3, gcs, azure, drive
    path: str,
    filters: Optional[BatchFilters] = None,
    priority: str = "normal",
    user: User = Depends(get_current_user)
):
    """
    Create a batch import job from storage
    
    Request:
    {
        "source": "s3",
        "path": "s3://my-bucket/wildlife-survey-2025/",
        "filters": {
            "file_types": ["mp4", "jpg"],
            "date_range": {"start": "2025-01-01", "end": "2025-12-31"},
            "min_size_mb": 1,
            "max_size_gb": 5
        },
        "priority": "high",
        "mission_id": "uuid",
        "processing_config": {
            "frame_interval": 5,
            "min_confidence": 0.4,
            "use_custom_model": true,
            "model_version": "elephant-v2"
        }
    }
    
    Response:
    {
        "batch_id": "uuid",
        "status": "queued",
        "total_files": 1523,
        "total_size_gb": 487.3,
        "estimated_duration_hours": 12.5,
        "estimated_cost_usd": 245.50
    }
    """
    
    # Validate source access
    storage = get_storage_service(source, user)
    
    # Scan files matching filters
    files = await storage.list_files(path, filters)
    
    # Create batch job
    batch = BatchJob(
        user_id=user.id,
        source=source,
        path=path,
        filters=filters,
        priority=priority,
        total_files=len(files),
        total_size=sum(f['size'] for f in files),
        status='queued'
    )
    
    # Estimate cost and duration
    batch.estimated_duration = estimate_processing_time(files)
    batch.estimated_cost = estimate_processing_cost(files, processing_config)
    
    # Save to database
    db.add(batch)
    await db.commit()
    
    # Queue for processing
    await batch_queue.enqueue(batch.to_dict())
    
    return batch


@router.get("/api/batch/{batch_id}/status")
async def get_batch_status(batch_id: str):
    """
    Get batch processing status
    
    Response:
    {
        "batch_id": "uuid",
        "status": "processing",
        "progress": {
            "total_files": 1523,
            "processed_files": 847,
            "failed_files": 3,
            "percentage": 55.7
        },
        "stats": {
            "total_detections": 12453,
            "species_found": ["elephant", "lion", "zebra"],
            "processing_time_seconds": 18234
        },
        "estimated_completion": "2025-12-19T08:30:00Z"
    }
    """
    batch = await db.query(BatchJob).get(batch_id)
    
    # Get processing stats from Redis
    stats = await redis.hgetall(f"batch:{batch_id}:stats")
    
    return {
        "batch_id": batch.id,
        "status": batch.status,
        "progress": batch.progress,
        "stats": stats,
        "estimated_completion": batch.estimated_completion
    }
```

### 2.2 Distributed Processing Pipeline

#### 2.2.1 Job Coordinator

Orchestrates batch processing across worker pools:

```python
class JobCoordinator:
    """
    Coordinates batch processing jobs across worker pools
    """
    
    def __init__(self):
        self.high_priority_queue = RedisQueue('jobs:high')
        self.normal_queue = RedisQueue('jobs:normal')
        self.low_priority_queue = RedisQueue('jobs:low')
        
        self.worker_pool = WorkerPool()
        
    async def process_batch(self, batch_job):
        """
        Split batch into individual processing jobs
        """
        batch = BatchJob.from_dict(batch_job)
        
        # Create individual file processing jobs
        for file in batch.files:
            job = ProcessingJob(
                batch_id=batch.id,
                file_path=file['path'],
                file_size=file['size'],
                file_type=file['type'],
                priority=batch.priority,
                processing_config=batch.processing_config
            )
            
            # Route to appropriate queue based on file type and priority
            if file['type'] == 'image':
                queue = self.get_queue_by_priority(batch.priority)
                await queue.enqueue(job.to_dict())
            else:  # video
                # Videos need pre-processing (frame extraction)
                await self.preprocess_video(job)
    
    async def preprocess_video(self, job):
        """
        Extract frames from video before analysis
        """
        # Create frame extraction job
        extraction_job = {
            'job_id': job.id,
            'video_path': job.file_path,
            'frame_interval': job.processing_config.frame_interval,
            'output_bucket': 'frames-temp'
        }
        
        # Queue for extraction workers
        await self.frame_extraction_queue.enqueue(extraction_job)
    
    def get_queue_by_priority(self, priority):
        """Get appropriate queue based on priority"""
        priority_map = {
            'high': self.high_priority_queue,
            'normal': self.normal_queue,
            'low': self.low_priority_queue
        }
        return priority_map.get(priority, self.normal_queue)
```

#### 2.2.2 Worker Architecture

**Worker Types:**

1. **Frame Extraction Workers** (CPU-intensive)
   - Extract frames from videos
   - Generate thumbnails
   - Extract metadata
   - No GPU required

2. **AI Inference Workers** (GPU-accelerated)
   - Run Gemini Vision API
   - Run custom ML models
   - Requires GPU for custom models

3. **Post-processing Workers** (CPU-intensive)
   - Store results to database
   - Generate reports
   - Create visualizations

**Worker Implementation:**

```python
class VideoFrameExtractionWorker:
    """
    Worker that extracts frames from videos
    """
    
    def __init__(self, worker_id):
        self.worker_id = worker_id
        self.queue = RedisQueue('frame-extraction')
        self.output_queue = RedisQueue('ai-inference')
        
    async def process_job(self, job):
        """
        Extract frames from video
        """
        video_path = job['video_path']
        frame_interval = job['frame_interval']
        
        # Download video from storage
        video_data = await self.download_file(video_path)
        
        # Extract frames
        frames = extract_frames(
            video_data,
            interval_seconds=frame_interval,
            max_frames=1000  # Limit per video
        )
        
        # Upload frames to temp storage
        frame_paths = []
        for idx, frame in enumerate(frames):
            frame_path = f"temp/frames/{job['job_id']}/frame_{idx}.jpg"
            await self.upload_frame(frame_path, frame['data'])
            frame_paths.append({
                'path': frame_path,
                'timestamp': frame['timestamp'],
                'frame_number': idx
            })
        
        # Create AI inference jobs for each frame
        for frame in frame_paths:
            inference_job = {
                'job_id': job['job_id'],
                'frame_path': frame['path'],
                'frame_number': frame['frame_number'],
                'timestamp': frame['timestamp'],
                'processing_config': job['processing_config']
            }
            
            await self.output_queue.enqueue(inference_job)
        
        # Update progress
        await self.update_job_progress(job['job_id'], len(frame_paths))


class AIInferenceWorker:
    """
    Worker that runs AI models on frames/images
    """
    
    def __init__(self, worker_id, has_gpu=False):
        self.worker_id = worker_id
        self.has_gpu = has_gpu
        self.queue = RedisQueue('ai-inference')
        self.output_queue = RedisQueue('post-processing')
        
        # Initialize AI services
        self.gemini_service = GeminiService()
        if has_gpu:
            self.custom_model = self.load_custom_model()
        
    async def process_job(self, job):
        """
        Run AI inference on image/frame
        """
        image_path = job['frame_path']
        config = job['processing_config']
        
        # Download image
        image_data = await self.download_file(image_path)
        
        results = []
        
        # Run Gemini Vision
        if config.get('use_gemini', True):
            gemini_result = await self.gemini_service.analyze_image(
                image_data,
                min_confidence=config.get('min_confidence', 0.3)
            )
            results.append({
                'model': 'gemini',
                'result': gemini_result
            })
        
        # Run custom model if enabled and available
        if config.get('use_custom_model') and self.has_gpu:
            custom_result = await self.custom_model.predict(
                image_data,
                model_version=config.get('model_version')
            )
            results.append({
                'model': 'custom',
                'result': custom_result
            })
        
        # Aggregate results
        final_result = self.aggregate_results(results)
        
        # Queue for storage
        storage_job = {
            'job_id': job['job_id'],
            'frame_number': job.get('frame_number'),
            'timestamp': job.get('timestamp'),
            'detection_result': final_result
        }
        
        await self.output_queue.enqueue(storage_job)
        
    def aggregate_results(self, results):
        """
        Combine results from multiple models
        """
        if len(results) == 1:
            return results[0]['result']
        
        # Ensemble: take highest confidence detection
        # Or: weighted average based on model accuracy
        # Or: voting system
        
        # Simple implementation: highest confidence wins
        best_result = max(
            results,
            key=lambda r: r['result'].get('confidence', 0)
        )
        
        return best_result['result']
```

### 2.3 Queue Management & Load Balancing

```python
class QueueManager:
    """
    Manages job queues and worker allocation
    """
    
    def __init__(self):
        self.redis = Redis()
        self.metrics = MetricsCollector()
        
    async def balance_load(self):
        """
        Dynamically allocate workers based on queue depth
        """
        while True:
            # Get queue depths
            high_depth = await self.get_queue_depth('jobs:high')
            normal_depth = await self.get_queue_depth('jobs:normal')
            low_depth = await self.get_queue_depth('jobs:low')
            
            # Calculate required workers
            required_workers = self.calculate_required_workers({
                'high': high_depth,
                'normal': normal_depth,
                'low': low_depth
            })
            
            # Get current worker count
            current_workers = await self.get_active_worker_count()
            
            # Scale workers
            if required_workers > current_workers:
                await self.scale_up_workers(required_workers - current_workers)
            elif required_workers < current_workers * 0.7:
                await self.scale_down_workers(current_workers - required_workers)
            
            await asyncio.sleep(30)  # Check every 30 seconds
    
    def calculate_required_workers(self, queue_depths):
        """
        Calculate optimal worker count based on queue depths
        """
        # High priority: 1 worker per 10 jobs
        # Normal: 1 worker per 50 jobs
        # Low: 1 worker per 100 jobs
        
        workers_needed = (
            math.ceil(queue_depths['high'] / 10) +
            math.ceil(queue_depths['normal'] / 50) +
            math.ceil(queue_depths['low'] / 100)
        )
        
        # Min 2 workers, max based on config
        return max(2, min(workers_needed, MAX_WORKERS))
    
    async def scale_up_workers(self, count):
        """
        Spin up additional worker pods
        """
        # Kubernetes example
        await k8s_client.scale_deployment(
            'ai-worker',
            replicas_delta=count
        )
        
        self.metrics.record_scaling_event('up', count)
    
    async def scale_down_workers(self, count):
        """
        Gracefully terminate idle workers
        """
        await k8s_client.scale_deployment(
            'ai-worker',
            replicas_delta=-count
        )
        
        self.metrics.record_scaling_event('down', count)
```

---

## 3. Custom Model Training & Deployment

### 3.1 Model Training Pipeline

#### 3.1.1 Training Data Management

```python
class TrainingDataManager:
    """
    Manages training data for custom models
    """
    
    async def create_training_dataset(
        self,
        name: str,
        source: str,  # 'detections', 'manual_upload', 's3'
        filters: Dict
    ):
        """
        Create a training dataset from various sources
        
        Example:
        - Use verified detections from production
        - Import labeled data from external sources
        - Combine multiple datasets
        """
        dataset = TrainingDataset(
            name=name,
            created_at=datetime.utcnow(),
            status='building'
        )
        
        if source == 'detections':
            # Use verified detections from production
            detections = await self.get_verified_detections(filters)
            
            for detection in detections:
                # Download original image
                image_data = await self.download_image(detection.image_path)
                
                # Create training example
                example = TrainingExample(
                    dataset_id=dataset.id,
                    image_data=image_data,
                    annotations={
                        'species': detection.species,
                        'bounding_boxes': detection.bounding_boxes,
                        'confidence': detection.confidence,
                        'behavior': detection.behavior
                    }
                )
                
                await self.add_to_dataset(dataset, example)
        
        elif source == 'manual_upload':
            # Handle manual upload (COCO format, YOLO format, etc.)
            await self.import_labeled_data(dataset, filters['path'])
        
        dataset.status = 'ready'
        dataset.sample_count = await self.get_dataset_size(dataset.id)
        
        await self.save_dataset(dataset)
        
        return dataset
    
    async def split_dataset(self, dataset_id, train_ratio=0.8, val_ratio=0.1):
        """
        Split dataset into train/val/test sets
        """
        dataset = await self.get_dataset(dataset_id)
        samples = await self.get_all_samples(dataset_id)
        
        # Shuffle and split
        random.shuffle(samples)
        
        train_size = int(len(samples) * train_ratio)
        val_size = int(len(samples) * val_ratio)
        
        train_samples = samples[:train_size]
        val_samples = samples[train_size:train_size + val_size]
        test_samples = samples[train_size + val_size:]
        
        return {
            'train': train_samples,
            'val': val_samples,
            'test': test_samples
        }
```

#### 3.1.2 Model Training Service

```python
class ModelTrainingService:
    """
    Service for training custom models
    """
    
    async def train_detection_model(
        self,
        dataset_id: str,
        model_config: ModelConfig,
        hyperparameters: Dict
    ):
        """
        Train a custom object detection model
        
        Supports:
        - YOLOv8
        - Faster R-CNN
        - EfficientDet
        - Custom architectures
        """
        
        # Create training job
        training_job = TrainingJob(
            dataset_id=dataset_id,
            model_type=model_config.type,
            model_name=model_config.name,
            status='initializing',
            hyperparameters=hyperparameters
        )
        
        # Load dataset
        dataset = await self.load_dataset(dataset_id)
        train_data, val_data, test_data = await self.split_dataset(dataset)
        
        # Initialize model
        if model_config.type == 'yolov8':
            from ultralytics import YOLO
            model = YOLO(model_config.base_model or 'yolov8n.pt')
        
        elif model_config.type == 'efficientdet':
            model = self.load_efficientdet(model_config)
        
        # Configure training
        training_config = {
            'epochs': hyperparameters.get('epochs', 100),
            'batch_size': hyperparameters.get('batch_size', 16),
            'img_size': hyperparameters.get('img_size', 640),
            'optimizer': hyperparameters.get('optimizer', 'Adam'),
            'learning_rate': hyperparameters.get('lr', 0.001),
            'augmentation': hyperparameters.get('augmentation', True)
        }
        
        training_job.status = 'training'
        await self.save_job(training_job)
        
        # Train model
        try:
            results = await model.train(
                data=train_data,
                epochs=training_config['epochs'],
                batch=training_config['batch_size'],
                imgsz=training_config['img_size'],
                project='custom_models',
                name=training_job.id,
                callbacks=[
                    self.create_progress_callback(training_job),
                    self.create_metrics_callback(training_job)
                ]
            )
            
            # Evaluate on test set
            test_results = await model.val(data=test_data)
            
            # Save model artifacts
            model_path = f"models/{training_job.id}/best.pt"
            await self.save_model(model, model_path)
            
            # Update job with results
            training_job.status = 'completed'
            training_job.metrics = {
                'mAP': test_results.box.map,
                'mAP50': test_results.box.map50,
                'mAP75': test_results.box.map75,
                'precision': test_results.box.precision,
                'recall': test_results.box.recall
            }
            training_job.model_path = model_path
            
            await self.save_job(training_job)
            
            return training_job
            
        except Exception as e:
            training_job.status = 'failed'
            training_job.error = str(e)
            await self.save_job(training_job)
            raise
```

### 3.2 Model Deployment & Serving

#### 3.2.1 Model Registry

```python
class ModelRegistry:
    """
    Central registry for trained models
    """
    
    async def register_model(
        self,
        training_job_id: str,
        model_name: str,
        version: str,
        tags: List[str] = None
    ):
        """
        Register a trained model for deployment
        """
        training_job = await self.get_training_job(training_job_id)
        
        model = RegisteredModel(
            name=model_name,
            version=version,
            model_path=training_job.model_path,
            model_type=training_job.model_type,
            metrics=training_job.metrics,
            tags=tags or [],
            status='registered',
            created_at=datetime.utcnow()
        )
        
        await self.save_model(model)
        
        return model
    
    async def deploy_model(
        self,
        model_id: str,
        deployment_config: DeploymentConfig
    ):
        """
        Deploy model to inference service
        """
        model = await self.get_model(model_id)
        
        # Create deployment
        deployment = ModelDeployment(
            model_id=model.id,
            deployment_type=deployment_config.type,  # 'production', 'canary', 'shadow'
            replicas=deployment_config.replicas,
            gpu_required=deployment_config.gpu_required,
            status='deploying'
        )
        
        # Deploy to Kubernetes
        if deployment_config.type == 'production':
            await self.deploy_production(model, deployment)
        elif deployment_config.type == 'canary':
            await self.deploy_canary(model, deployment)
        
        deployment.status = 'active'
        deployment.endpoint = f"https://api.example.com/models/{model.name}/v{model.version}/predict"
        
        await self.save_deployment(deployment)
        
        return deployment
    
    async def deploy_production(self, model, deployment):
        """
        Deploy model to production
        """
        # Create Kubernetes deployment
        k8s_deployment = {
            'apiVersion': 'apps/v1',
            'kind': 'Deployment',
            'metadata': {
                'name': f"model-{model.name}-{model.version}",
                'labels': {
                    'app': 'model-inference',
                    'model': model.name,
                    'version': model.version
                }
            },
            'spec': {
                'replicas': deployment.replicas,
                'selector': {
                    'matchLabels': {
                        'app': 'model-inference',
                        'model': model.name
                    }
                },
                'template': {
                    'metadata': {
                        'labels': {
                            'app': 'model-inference',
                            'model': model.name,
                            'version': model.version
                        }
                    },
                    'spec': {
                        'containers': [{
                            'name': 'inference',
                            'image': 'ecoscan/model-inference:latest',
                            'env': [
                                {'name': 'MODEL_PATH', 'value': model.model_path},
                                {'name': 'MODEL_TYPE', 'value': model.model_type}
                            ],
                            'resources': {
                                'requests': {
                                    'memory': '4Gi',
                                    'cpu': '2',
                                    'nvidia.com/gpu': '1' if deployment.gpu_required else '0'
                                },
                                'limits': {
                                    'memory': '8Gi',
                                    'cpu': '4',
                                    'nvidia.com/gpu': '1' if deployment.gpu_required else '0'
                                }
                            }
                        }]
                    }
                }
            }
        }
        
        await k8s_client.create_deployment(k8s_deployment)
```

#### 3.2.2 Model Inference Service

```python
class CustomModelInferenceService:
    """
    Service for running inference with custom models
    """
    
    def __init__(self):
        self.models = {}  # Cache loaded models
        
    async def load_model(self, model_name: str, version: str):
        """
        Load model into memory
        """
        cache_key = f"{model_name}:{version}"
        
        if cache_key in self.models:
            return self.models[cache_key]
        
        # Get model from registry
        model_info = await model_registry.get_model(model_name, version)
        
        # Load based on model type
        if model_info.model_type == 'yolov8':
            from ultralytics import YOLO
            model = YOLO(model_info.model_path)
        
        elif model_info.model_type == 'tensorflow':
            import tensorflow as tf
            model = tf.keras.models.load_model(model_info.model_path)
        
        elif model_info.model_type == 'pytorch':
            import torch
            model = torch.load(model_info.model_path)
            model.eval()
        
        # Cache model
        self.models[cache_key] = model
        
        return model
    
    async def predict(
        self,
        model_name: str,
        version: str,
        image_data: bytes,
        confidence_threshold: float = 0.3
    ):
        """
        Run inference on image
        """
        model = await self.load_model(model_name, version)
        
        # Preprocess image
        image = self.preprocess_image(image_data)
        
        # Run inference
        if isinstance(model, YOLO):
            results = model.predict(
                image,
                conf=confidence_threshold,
                verbose=False
            )
            
            # Convert to standard format
            detections = []
            for result in results:
                for box in result.boxes:
                    detections.append({
                        'species': result.names[int(box.cls)],
                        'confidence': float(box.conf),
                        'bounding_box': {
                            'xmin': float(box.xyxyn[0][0]),
                            'ymin': float(box.xyxyn[0][1]),
                            'xmax': float(box.xyxyn[0][2]),
                            'ymax': float(box.xyxyn[0][3])
                        }
                    })
        
        return {
            'detections': detections,
            'model_name': model_name,
            'model_version': version,
            'confidence_threshold': confidence_threshold
        }
```

### 3.3 Model Performance Monitoring

```python
class ModelMonitoringService:
    """
    Monitor model performance in production
    """
    
    async def log_prediction(
        self,
        model_name: str,
        version: str,
        input_data: Dict,
        prediction: Dict,
        latency_ms: float
    ):
        """
        Log prediction for monitoring
        """
        log_entry = {
            'timestamp': datetime.utcnow(),
            'model_name': model_name,
            'model_version': version,
            'prediction': prediction,
            'latency_ms': latency_ms,
            'confidence': prediction.get('confidence', 0)
        }
        
        await self.save_log(log_entry)
        
        # Update metrics
        await self.update_metrics(model_name, version, log_entry)
    
    async def calculate_metrics(self, model_name: str, version: str, time_window: str):
        """
        Calculate model performance metrics
        """
        logs = await self.get_logs(model_name, version, time_window)
        
        metrics = {
            'total_predictions': len(logs),
            'avg_latency_ms': np.mean([l['latency_ms'] for l in logs]),
            'p95_latency_ms': np.percentile([l['latency_ms'] for l in logs], 95),
            'avg_confidence': np.mean([l['confidence'] for l in logs]),
            'low_confidence_rate': len([l for l in logs if l['confidence'] < 0.5]) / len(logs)
        }
        
        return metrics
    
    async def detect_model_drift(self, model_name: str, version: str):
        """
        Detect if model performance is degrading
        """
        # Compare recent metrics to baseline
        recent_metrics = await self.calculate_metrics(model_name, version, '7d')
        baseline_metrics = await self.get_baseline_metrics(model_name, version)
        
        drift_detected = False
        alerts = []
        
        # Check for significant drops in confidence
        if recent_metrics['avg_confidence'] < baseline_metrics['avg_confidence'] * 0.9:
            drift_detected = True
            alerts.append({
                'type': 'confidence_drop',
                'severity': 'warning',
                'message': f"Average confidence dropped from {baseline_metrics['avg_confidence']:.2f} to {recent_metrics['avg_confidence']:.2f}"
            })
        
        # Check for latency increases
        if recent_metrics['avg_latency_ms'] > baseline_metrics['avg_latency_ms'] * 1.5:
            drift_detected = True
            alerts.append({
                'type': 'latency_increase',
                'severity': 'warning',
                'message': f"Average latency increased by {(recent_metrics['avg_latency_ms'] / baseline_metrics['avg_latency_ms'] - 1) * 100:.1f}%"
            })
        
        if drift_detected:
            await self.send_alert(model_name, version, alerts)
        
        return {'drift_detected': drift_detected, 'alerts': alerts}
```

---

## 4. Precision Geospatial Mapping

### 4.1 GPS Extraction & Enhancement

#### 4.1.1 Multi-Source GPS Data

```python
class GeospatialService:
    """
    Extract and process geospatial data from multiple sources
    """
    
    async def extract_location_data(
        self,
        media_file: bytes,
        file_type: str,
        metadata: Dict = None
    ) -> LocationData:
        """
        Extract GPS data from media files
        
        Sources:
        1. Image EXIF data
        2. Video metadata
        3. Drone telemetry files (.SRT, .CSV)
        4. Manual coordinates
        """
        
        location_sources = []
        
        # Extract from EXIF (images)
        if file_type in ['jpg', 'jpeg', 'png']:
            exif_location = await self.extract_exif_gps(media_file)
            if exif_location:
                location_sources.append({
                    'source': 'exif',
                    'latitude': exif_location['latitude'],
                    'longitude': exif_location['longitude'],
                    'altitude': exif_location.get('altitude'),
                    'accuracy': exif_location.get('accuracy', 'high'),
                    'timestamp': exif_location.get('timestamp')
                })
        
        # Extract from video metadata
        if file_type in ['mp4', 'mov', 'avi']:
            video_location = await self.extract_video_gps(media_file)
            if video_location:
                location_sources.append({
                    'source': 'video_metadata',
                    **video_location
                })
        
        # Check for external telemetry file
        if metadata and metadata.get('telemetry_file'):
            telemetry_location = await self.parse_telemetry_file(
                metadata['telemetry_file']
            )
            if telemetry_location:
                location_sources.append({
                    'source': 'telemetry',
                    **telemetry_location
                })
        
        # Use manual coordinates if provided
        if metadata and metadata.get('manual_coordinates'):
            location_sources.append({
                'source': 'manual',
                'latitude': metadata['manual_coordinates']['lat'],
                'longitude': metadata['manual_coordinates']['lng'],
                'accuracy': 'manual'
            })
        
        # Select best location source
        best_location = self.select_best_location(location_sources)
        
        return LocationData(**best_location)
    
    async def parse_telemetry_file(self, telemetry_file: str):
        """
        Parse drone telemetry files
        
        Supports:
        - DJI .SRT files
        - CSV telemetry logs
        - GPX tracks
        """
        file_ext = telemetry_file.split('.')[-1].lower()
        
        if file_ext == 'srt':
            return await self.parse_dji_srt(telemetry_file)
        elif file_ext == 'csv':
            return await self.parse_csv_telemetry(telemetry_file)
        elif file_ext == 'gpx':
            return await self.parse_gpx(telemetry_file)
    
    async def parse_dji_srt(self, srt_file: str):
        """
        Parse DJI .SRT telemetry file
        
        Example SRT format:
        1
        00:00:00,000 --> 00:00:00,033
        <font size="28">FrameCnt: 1, DiffTime: 33ms
        2025-12-18 10:30:45.123
        [latitude: 40.7128, longitude: -74.0060]
        [altitude: 120.5m]
        </font>
        """
        # Implementation for parsing DJI SRT format
        # Extract GPS coordinates, altitude, gimbal angles, etc.
        pass
    
    def select_best_location(self, sources: List[Dict]) -> Dict:
        """
        Select most accurate location from multiple sources
        
        Priority:
        1. Telemetry (most accurate)
        2. EXIF with high accuracy
        3. Video metadata
        4. Manual coordinates
        """
        if not sources:
            return None
        
        priority = {
            'telemetry': 1,
            'exif': 2,
            'video_metadata': 3,
            'manual': 4
        }
        
        best = min(sources, key=lambda s: priority.get(s['source'], 99))
        
        return best
```

#### 4.1.2 Coordinate Refinement

```python
class CoordinateRefinementService:
    """
    Refine and validate GPS coordinates
    """
    
    async def refine_coordinates(
        self,
        latitude: float,
        longitude: float,
        altitude: float = None,
        detection_bbox: Dict = None,
        camera_params: Dict = None
    ) -> Dict:
        """
        Refine coordinates based on detection position in frame
        
        If animal is detected at edge of frame, calculate offset
        based on camera parameters
        """
        
        refined_coords = {
            'latitude': latitude,
            'longitude': longitude,
            'altitude': altitude,
            'refinement_applied': False
        }
        
        if detection_bbox and camera_params:
            # Calculate offset based on detection position
            frame_center_x = 0.5
            frame_center_y = 0.5
            
            detection_center_x = (detection_bbox['xmin'] + detection_bbox['xmax']) / 2
            detection_center_y = (detection_bbox['ymin'] + detection_bbox['ymax']) / 2
            
            # Calculate pixel offset from center
            offset_x = detection_center_x - frame_center_x
            offset_y = detection_center_y - frame_center_y
            
            # Convert pixel offset to meters based on altitude and FOV
            fov_horizontal = camera_params.get('fov_horizontal', 84)  # degrees
            fov_vertical = camera_params.get('fov_vertical', 53)  # degrees
            
            if altitude:
                # Calculate ground coverage
                ground_width = 2 * altitude * math.tan(math.radians(fov_horizontal / 2))
                ground_height = 2 * altitude * math.tan(math.radians(fov_vertical / 2))
                
                # Calculate offset in meters
                offset_meters_x = offset_x * ground_width
                offset_meters_y = offset_y * ground_height
                
                # Convert meters to lat/lng offset
                lat_offset = offset_meters_y / 111111  # 1 degree lat ~ 111km
                lng_offset = offset_meters_x / (111111 * math.cos(math.radians(latitude)))
                
                refined_coords['latitude'] += lat_offset
                refined_coords['longitude'] += lng_offset
                refined_coords['refinement_applied'] = True
                refined_coords['offset_meters'] = {
                    'x': offset_meters_x,
                    'y': offset_meters_y
                }
        
        return refined_coords
    
    async def validate_coordinates(self, latitude: float, longitude: float) -> bool:
        """
        Validate coordinates are within reasonable bounds
        """
        # Check basic bounds
        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            return False
        
        # Check if coordinates are in water (for land animals)
        # Use reverse geocoding or offline land/water dataset
        location_type = await self.get_location_type(latitude, longitude)
        
        return location_type in ['land', 'unknown']  # Accept unknown for offline mode
```

### 4.2 Google Maps Integration

#### 4.2.1 Advanced Mapping API

```python
@router.get("/api/maps/locations/advanced")
async def get_advanced_locations(
    days: int = 7,
    species: Optional[str] = None,
    mission_id: Optional[str] = None,
    bounds: Optional[str] = None,  # "ne_lat,ne_lng,sw_lat,sw_lng"
    cluster_distance: int = 50,  # meters
    include_tracks: bool = False,
    include_heatmap: bool = False
):
    """
    Advanced location API with clustering and tracks
    
    Response:
    {
        "markers": [
            {
                "id": "uuid",
                "latitude": 40.7128,
                "longitude": -74.0060,
                "species": "elephant",
                "count": 3,
                "confidence": 0.92,
                "timestamp": "2025-12-18T10:30:45Z",
                "thumbnail_url": "https://...",
                "detection_id": "uuid",
                "altitude": 120.5,
                "accuracy": "high"
            }
        ],
        "clusters": [
            {
                "center_lat": 40.7128,
                "center_lng": -74.0060,
                "count": 15,
                "species": ["elephant", "zebra"],
                "radius_meters": 45,
                "detection_ids": ["uuid1", "uuid2", ...]
            }
        ],
        "tracks": [
            {
                "species": "lion",
                "path": [
                    {"lat": 40.7128, "lng": -74.0060, "timestamp": "2025-12-18T10:00:00Z"},
                    {"lat": 40.7130, "lng": -74.0062, "timestamp": "2025-12-18T10:15:00Z"}
                ],
                "total_distance_meters": 234.5,
                "start_time": "2025-12-18T10:00:00Z",
                "end_time": "2025-12-18T10:15:00Z"
            }
        ],
        "heatmap_data": [
            {"lat": 40.7128, "lng": -74.0060, "weight": 0.8},
            {"lat": 40.7130, "lng": -74.0062, "weight": 0.6}
        ]
    }
    """
    
    query = db.query(AnimalLocation)
    
    # Apply filters
    if days:
        since = datetime.utcnow() - timedelta(days=days)
        query = query.filter(AnimalLocation.observed_at >= since)
    
    if species:
        query = query.filter(AnimalLocation.species == species)
    
    if mission_id:
        query = query.join(Detection).filter(Detection.mission_id == mission_id)
    
    if bounds:
        ne_lat, ne_lng, sw_lat, sw_lng = map(float, bounds.split(','))
        query = query.filter(
            AnimalLocation.latitude.between(sw_lat, ne_lat),
            AnimalLocation.longitude.between(sw_lng, ne_lng)
        )
    
    locations = await query.all()
    
    response = {
        'markers': [location.to_dict() for location in locations]
    }
    
    # Add clustering
    if cluster_distance > 0:
        clusters = cluster_locations(locations, cluster_distance)
        response['clusters'] = clusters
    
    # Add movement tracks
    if include_tracks:
        tracks = await generate_movement_tracks(locations)
        response['tracks'] = tracks
    
    # Add heatmap data
    if include_heatmap:
        heatmap = generate_heatmap_data(locations)
        response['heatmap_data'] = heatmap
    
    return response


def cluster_locations(locations: List[AnimalLocation], distance_meters: int) -> List[Dict]:
    """
    Cluster nearby locations using DBSCAN
    """
    from sklearn.cluster import DBSCAN
    from geopy.distance import geodesic
    
    # Create coordinate matrix
    coords = np.array([[loc.latitude, loc.longitude] for loc in locations])
    
    # DBSCAN clustering (distance in km)
    clustering = DBSCAN(
        eps=distance_meters / 1000,
        min_samples=2,
        metric=lambda a, b: geodesic(a, b).km
    ).fit(coords)
    
    # Group by cluster
    clusters = {}
    for idx, label in enumerate(clustering.labels_):
        if label == -1:  # Noise
            continue
        
        if label not in clusters:
            clusters[label] = []
        
        clusters[label].append(locations[idx])
    
    # Convert to cluster objects
    result = []
    for cluster_id, cluster_locations in clusters.items():
        center_lat = np.mean([loc.latitude for loc in cluster_locations])
        center_lng = np.mean([loc.longitude for loc in cluster_locations])
        
        species = list(set([loc.species for loc in cluster_locations]))
        
        result.append({
            'center_lat': center_lat,
            'center_lng': center_lng,
            'count': len(cluster_locations),
            'species': species,
            'radius_meters': calculate_cluster_radius(cluster_locations),
            'detection_ids': [loc.detection_id for loc in cluster_locations]
        })
    
    return result


async def generate_movement_tracks(locations: List[AnimalLocation]) -> List[Dict]:
    """
    Generate movement tracks for each species
    """
    from geopy.distance import geodesic
    
    # Group by species
    by_species = {}
    for loc in locations:
        if loc.species not in by_species:
            by_species[loc.species] = []
        by_species[loc.species].append(loc)
    
    tracks = []
    
    for species, species_locations in by_species.items():
        # Sort by timestamp
        species_locations.sort(key=lambda x: x.observed_at)
        
        # Calculate path
        path = []
        total_distance = 0
        
        for i, loc in enumerate(species_locations):
            path.append({
                'lat': loc.latitude,
                'lng': loc.longitude,
                'timestamp': loc.observed_at.isoformat()
            })
            
            # Calculate distance from previous point
            if i > 0:
                prev_loc = species_locations[i - 1]
                distance = geodesic(
                    (prev_loc.latitude, prev_loc.longitude),
                    (loc.latitude, loc.longitude)
                ).meters
                total_distance += distance
        
        if len(path) > 1:  # Only include if there's movement
            tracks.append({
                'species': species,
                'path': path,
                'total_distance_meters': total_distance,
                'start_time': species_locations[0].observed_at.isoformat(),
                'end_time': species_locations[-1].observed_at.isoformat()
            })
    
    return tracks
```

#### 4.2.2 Frontend Map Component Enhancement

```typescript
// Enhanced Google Maps component with custom layers
interface MapProps {
  locations: Location[];
  clusters?: Cluster[];
  tracks?: Track[];
  heatmapData?: HeatmapPoint[];
  mode: 'markers' | 'clusters' | 'heatmap' | 'tracks';
}

export function EnhancedGoogleMap({ locations, clusters, tracks, heatmapData, mode }: MapProps) {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [heatmap, setHeatmap] = useState<google.maps.visualization.HeatmapLayer | null>(null);
  
  useEffect(() => {
    if (!map) return;
    
    // Clear existing overlays
    clearOverlays();
    
    if (mode === 'markers') {
      renderMarkers(locations);
    } else if (mode === 'clusters') {
      renderClusters(clusters);
    } else if (mode === 'heatmap') {
      renderHeatmap(heatmapData);
    } else if (mode === 'tracks') {
      renderTracks(tracks);
    }
  }, [map, mode, locations, clusters, tracks, heatmapData]);
  
  const renderMarkers = (locs: Location[]) => {
    locs.forEach(loc => {
      const marker = new google.maps.Marker({
        position: { lat: loc.latitude, lng: loc.longitude },
        map: map,
        title: `${loc.species} (${loc.count})`,
        icon: {
          url: getSpeciesIcon(loc.species),
          scaledSize: new google.maps.Size(40, 40)
        }
      });
      
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div class="detection-popup">
            <h3>${loc.species}</h3>
            <p>Count: ${loc.count}</p>
            <p>Confidence: ${(loc.confidence * 100).toFixed(1)}%</p>
            <p>Time: ${new Date(loc.timestamp).toLocaleString()}</p>
            ${loc.thumbnail_url ? `<img src="${loc.thumbnail_url}" width="200" />` : ''}
          </div>
        `
      });
      
      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });
    });
  };
  
  const renderClusters = (clusts: Cluster[]) => {
    clusts.forEach(cluster => {
      const circle = new google.maps.Circle({
        center: { lat: cluster.center_lat, lng: cluster.center_lng },
        radius: cluster.radius_meters,
        map: map,
        fillColor: '#FF0000',
        fillOpacity: 0.2,
        strokeColor: '#FF0000',
        strokeOpacity: 0.5,
        strokeWeight: 2
      });
      
      const marker = new google.maps.Marker({
        position: { lat: cluster.center_lat, lng: cluster.center_lng },
        map: map,
        label: {
          text: cluster.count.toString(),
          color: 'white',
          fontSize: '14px',
          fontWeight: 'bold'
        },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 20,
          fillColor: '#FF0000',
          fillOpacity: 0.8,
          strokeColor: 'white',
          strokeWeight: 2
        }
      });
      
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div>
            <h3>Cluster: ${cluster.count} detections</h3>
            <p>Species: ${cluster.species.join(', ')}</p>
            <p>Radius: ${cluster.radius_meters.toFixed(0)}m</p>
          </div>
        `
      });
      
      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });
    });
  };
  
  const renderTracks = (trks: Track[]) => {
    trks.forEach((track, idx) => {
      const path = track.path.map(p => ({ lat: p.lat, lng: p.lng }));
      
      const polyline = new google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: getSpeciesColor(track.species),
        strokeOpacity: 0.8,
        strokeWeight: 3,
        map: map
      });
      
      // Add start marker
      new google.maps.Marker({
        position: path[0],
        map: map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: 'green',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2
        },
        title: `${track.species} - Start`
      });
      
      // Add end marker
      new google.maps.Marker({
        position: path[path.length - 1],
        map: map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: 'red',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2
        },
        title: `${track.species} - End`
      });
    });
  };
  
  const renderHeatmap = (data: HeatmapPoint[]) => {
    const heatmapData = data.map(point =>
      new google.maps.LatLng(point.lat, point.lng)
    );
    
    const heatmapLayer = new google.maps.visualization.HeatmapLayer({
      data: heatmapData,
      map: map,
      radius: 50,
      opacity: 0.6
    });
    
    setHeatmap(heatmapLayer);
  };
  
  return (
    <div style={{ height: '600px', width: '100%' }}>
      <GoogleMap
        onLoad={setMap}
        mapContainerStyle={{ height: '100%', width: '100%' }}
        center={{ lat: 0, lng: 0 }}
        zoom={2}
      />
    </div>
  );
}
```

---

## 5. Infrastructure & Scaling Strategy

### 5.1 Kubernetes Architecture

```yaml
# kubernetes/production/deployment.yaml

# API Server Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecoscan-api
  labels:
    app: ecoscan-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ecoscan-api
  template:
    metadata:
      labels:
        app: ecoscan-api
    spec:
      containers:
      - name: api
        image: ecoscan/api:latest
        ports:
        - containerPort: 8000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: ecoscan-secrets
              key: database-url
        - name: GEMINI_API_KEY
          valueFrom:
            secretKeyRef:
              name: ecoscan-secrets
              key: gemini-api-key
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "2000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8000
          initialDelaySeconds: 5
          periodSeconds: 5

---
# Worker Deployment (CPU)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecoscan-worker-cpu
  labels:
    app: ecoscan-worker
    type: cpu
spec:
  replicas: 5
  selector:
    matchLabels:
      app: ecoscan-worker
      type: cpu
  template:
    metadata:
      labels:
        app: ecoscan-worker
        type: cpu
    spec:
      containers:
      - name: worker
        image: ecoscan/worker:latest
        env:
        - name: WORKER_TYPE
          value: "cpu"
        - name: QUEUE_NAME
          value: "frame-extraction"
        resources:
          requests:
            memory: "2Gi"
            cpu: "2000m"
          limits:
            memory: "4Gi"
            cpu: "4000m"

---
# Worker Deployment (GPU)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecoscan-worker-gpu
  labels:
    app: ecoscan-worker
    type: gpu
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ecoscan-worker
      type: gpu
  template:
    metadata:
      labels:
        app: ecoscan-worker
        type: gpu
    spec:
      containers:
      - name: worker
        image: ecoscan/worker-gpu:latest
        env:
        - name: WORKER_TYPE
          value: "gpu"
        - name: QUEUE_NAME
          value: "ai-inference"
        resources:
          requests:
            memory: "8Gi"
            cpu: "4000m"
            nvidia.com/gpu: 1
          limits:
            memory: "16Gi"
            cpu: "8000m"
            nvidia.com/gpu: 1
      nodeSelector:
        accelerator: nvidia-tesla-t4

---
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ecoscan-worker-cpu-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ecoscan-worker-cpu
  minReplicas: 2
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Pods
    pods:
      metric:
        name: queue_depth
      target:
        type: AverageValue
        averageValue: "10"
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 30
      policies:
      - type: Percent
        value: 100
        periodSeconds: 30
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Pods
        value: 2
        periodSeconds: 60

---
# Redis Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
        resources:
          requests:
            memory: "1Gi"
            cpu: "500m"
          limits:
            memory: "4Gi"
            cpu: "2000m"
        volumeMounts:
        - name: redis-data
          mountPath: /data
      volumes:
      - name: redis-data
        persistentVolumeClaim:
          claimName: redis-pvc
```

### 5.2 Autoscaling Policies

```python
class AutoscalingController:
    """
    Custom autoscaling controller based on queue depth and processing metrics
    """
    
    def __init__(self):
        self.k8s_client = kubernetes.client.AppsV1Api()
        self.redis = Redis()
        self.metrics_client = MetricsClient()
        
    async def run(self):
        """
        Main autoscaling loop
        """
        while True:
            await self.check_and_scale()
            await asyncio.sleep(30)  # Check every 30 seconds
    
    async def check_and_scale(self):
        """
        Check metrics and scale workers if needed
        """
        # Get queue depths
        queues = {
            'frame-extraction': await self.get_queue_depth('frame-extraction'),
            'ai-inference': await self.get_queue_depth('ai-inference'),
            'post-processing': await self.get_queue_depth('post-processing')
        }
        
        # Get current worker counts
        current_workers = {
            'cpu': await self.get_deployment_replicas('ecoscan-worker-cpu'),
            'gpu': await self.get_deployment_replicas('ecoscan-worker-gpu')
        }
        
        # Calculate desired workers
        desired_workers = {
            'cpu': self.calculate_cpu_workers(queues),
            'gpu': self.calculate_gpu_workers(queues)
        }
        
        # Scale if needed
        if desired_workers['cpu'] != current_workers['cpu']:
            await self.scale_deployment(
                'ecoscan-worker-cpu',
                desired_workers['cpu']
            )
        
        if desired_workers['gpu'] != current_workers['gpu']:
            await self.scale_deployment(
                'ecoscan-worker-gpu',
                desired_workers['gpu']
            )
    
    def calculate_cpu_workers(self, queues):
        """
        Calculate required CPU workers
        """
        # Frame extraction: 1 worker per 20 jobs
        # Post-processing: 1 worker per 50 jobs
        
        frame_workers = math.ceil(queues['frame-extraction'] / 20)
        post_workers = math.ceil(queues['post-processing'] / 50)
        
        total = frame_workers + post_workers
        
        # Min 2, max 50
        return max(2, min(total, 50))
    
    def calculate_gpu_workers(self, queues):
        """
        Calculate required GPU workers
        """
        # AI inference: 1 worker per 10 jobs
        workers = math.ceil(queues['ai-inference'] / 10)
        
        # Min 1 (always keep warm), max 10 (cost control)
        return max(1, min(workers, 10))
    
    async def scale_deployment(self, deployment_name: str, replicas: int):
        """
        Scale Kubernetes deployment
        """
        try:
            # Get current deployment
            deployment = self.k8s_client.read_namespaced_deployment(
                name=deployment_name,
                namespace='default'
            )
            
            # Update replicas
            deployment.spec.replicas = replicas
            
            # Patch deployment
            self.k8s_client.patch_namespaced_deployment(
                name=deployment_name,
                namespace='default',
                body=deployment
            )
            
            logger.info(f"Scaled {deployment_name} to {replicas} replicas")
            
        except Exception as e:
            logger.error(f"Failed to scale {deployment_name}: {e}")
```

---

## 6. Cost Optimization

### 6.1 Processing Cost Controls

```python
class CostOptimizationService:
    """
    Manages processing costs and implements optimization strategies
    """
    
    def __init__(self):
        self.cost_calculator = CostCalculator()
        self.budget_manager = BudgetManager()
        
    async def estimate_batch_cost(
        self,
        batch: BatchJob,
        processing_config: ProcessingConfig
    ) -> CostEstimate:
        """
        Estimate processing cost for a batch
        """
        costs = {
            'storage': 0,
            'compute': 0,
            'ai_api': 0,
            'network': 0
        }
        
        # Storage costs (download/upload)
        total_size_gb = batch.total_size / (1024 ** 3)
        costs['storage'] = total_size_gb * 0.01  # $0.01/GB transfer
        
        # Compute costs
        # Frame extraction: $0.10/hour CPU
        # AI inference: $0.50/hour GPU
        
        estimated_frames = 0
        for file in batch.files:
            if file['type'] == 'video':
                duration = file.get('duration', 60)  # seconds
                frames = duration / processing_config.frame_interval
                estimated_frames += frames
            else:
                estimated_frames += 1
        
        # Frame extraction time
        extraction_hours = (estimated_frames * 0.5) / 3600  # 0.5 sec/frame
        costs['compute'] += extraction_hours * 0.10
        
        # AI inference time
        if processing_config.use_gemini:
            # Gemini Vision API pricing
            costs['ai_api'] += estimated_frames * 0.002  # $0.002/frame
        
        if processing_config.use_custom_model:
            inference_hours = (estimated_frames * 0.2) / 3600  # 0.2 sec/frame on GPU
            costs['compute'] += inference_hours * 0.50
        
        total_cost = sum(costs.values())
        
        return CostEstimate(
            total_usd=total_cost,
            breakdown=costs,
            estimated_frames=estimated_frames,
            estimated_duration_hours=extraction_hours + (estimated_frames * 0.2 / 3600)
        )
    
    async def apply_optimization(
        self,
        batch: BatchJob,
        budget_limit_usd: float
    ) -> ProcessingConfig:
        """
        Optimize processing config to fit within budget
        """
        config = batch.processing_config.copy()
        
        # Estimate cost with current config
        estimate = await self.estimate_batch_cost(batch, config)
        
        if estimate.total_usd <= budget_limit_usd:
            return config  # Within budget, no optimization needed
        
        # Apply optimization strategies
        
        # 1. Increase frame interval (reduce frames)
        if config.frame_interval < 10:
            config.frame_interval = min(10, config.frame_interval * 1.5)
            estimate = await self.estimate_batch_cost(batch, config)
        
        # 2. Use lower confidence threshold (faster processing)
        if estimate.total_usd > budget_limit_usd:
            config.min_confidence = max(0.5, config.min_confidence + 0.1)
            estimate = await self.estimate_batch_cost(batch, config)
        
        # 3. Disable custom model, use only Gemini
        if estimate.total_usd > budget_limit_usd and config.use_custom_model:
            config.use_custom_model = False
            estimate = await self.estimate_batch_cost(batch, config)
        
        # 4. Sample videos (process only N% of files)
        if estimate.total_usd > budget_limit_usd:
            sampling_ratio = budget_limit_usd / estimate.total_usd
            config.sampling_ratio = sampling_ratio
            estimate = await self.estimate_batch_cost(batch, config)
        
        return config
    
    async def monitor_spending(self, batch_id: str):
        """
        Monitor real-time spending for a batch
        """
        batch = await self.get_batch(batch_id)
        
        # Get processed count
        processed = await self.get_processed_count(batch_id)
        
        # Calculate actual cost so far
        actual_cost = await self.calculate_actual_cost(batch_id)
        
        # Check if over budget
        if actual_cost > batch.budget_limit:
            # Pause processing
            await self.pause_batch(batch_id)
            
            # Send alert
            await self.send_budget_alert(batch_id, actual_cost, batch.budget_limit)
```

### 6.2 Adaptive Frame Sampling

```python
class AdaptiveSamplingService:
    """
    Dynamically adjust frame sampling based on content
    """
    
    async def extract_frames_adaptive(
        self,
        video_data: bytes,
        base_interval: int = 5
    ) -> List[bytes]:
        """
        Extract frames with adaptive sampling
        
        Strategy:
        - Start with base interval
        - If motion detected, decrease interval (more frames)
        - If static scene, increase interval (fewer frames)
        - If animals detected, decrease interval in that region
        """
        
        frames = []
        current_interval = base_interval
        
        cap = cv2.VideoCapture(video_data)
        fps = cap.get(cv2.CAP_PROP_FPS)
        
        prev_frame = None
        frame_count = 0
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            if frame_count % current_interval == 0:
                # Check for motion
                if prev_frame is not None:
                    motion_score = self.calculate_motion(prev_frame, frame)
                    
                    # Adjust interval based on motion
                    if motion_score > 0.3:  # High motion
                        current_interval = max(fps * 2, base_interval // 2)
                    elif motion_score < 0.05:  # Very low motion
                        current_interval = min(fps * 15, base_interval * 3)
                    else:
                        current_interval = base_interval
                
                frames.append(frame)
                prev_frame = frame.copy()
            
            frame_count += 1
        
        cap.release()
        
        return frames
    
    def calculate_motion(self, frame1, frame2):
        """
        Calculate motion between two frames
        """
        # Convert to grayscale
        gray1 = cv2.cvtColor(frame1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(frame2, cv2.COLOR_BGR2GRAY)
        
        # Calculate absolute difference
        diff = cv2.absdiff(gray1, gray2)
        
        # Threshold
        _, thresh = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)
        
        # Calculate percentage of changed pixels
        motion_score = np.sum(thresh > 0) / thresh.size
        
        return motion_score
```

---

## 7. Implementation Roadmap

### Phase 1: Bulk Processing Infrastructure (4-6 weeks)

**Week 1-2: Queue & Worker Setup**
- [ ] Implement Redis job queues
- [ ] Create frame extraction workers
- [ ] Create AI inference workers
- [ ] Set up basic Kubernetes deployments
- [ ] Implement job coordinator

**Week 3-4: Batch API & Monitoring**
- [ ] Build bulk import API endpoints
- [ ] Implement storage watchers
- [ ] Create batch status tracking
- [ ] Add progress monitoring dashboard
- [ ] Implement error handling & retries

**Week 5-6: Testing & Optimization**
- [ ] Load testing with large batches
- [ ] Optimize worker performance
- [ ] Fine-tune autoscaling policies
- [ ] Cost analysis and optimization
- [ ] Documentation

### Phase 2: Custom Model Training (6-8 weeks)

**Week 1-2: Training Infrastructure**
- [ ] Set up training data management
- [ ] Implement dataset creation tools
- [ ] Create training job orchestration
- [ ] Set up GPU training environment

**Week 3-4: Model Training Pipeline**
- [ ] Implement YOLOv8 training
- [ ] Add support for other frameworks
- [ ] Create evaluation pipeline
- [ ] Build model versioning system

**Week 5-6: Model Deployment**
- [ ] Create model registry
- [ ] Implement model serving infrastructure
- [ ] Build A/B testing framework
- [ ] Add model monitoring

**Week 7-8: Integration & Testing**
- [ ] Integrate custom models with processing pipeline
- [ ] End-to-end testing
- [ ] Performance benchmarking
- [ ] Documentation

### Phase 3: Geospatial Enhancement (4 weeks)

**Week 1-2: GPS Processing**
- [ ] Implement multi-source GPS extraction
- [ ] Add telemetry file parsing
- [ ] Create coordinate refinement algorithms
- [ ] Build validation system

**Week 3-4: Advanced Mapping**
- [ ] Implement clustering algorithms
- [ ] Create movement tracking
- [ ] Build heatmap generation
- [ ] Enhance frontend map components
- [ ] Testing and optimization

---

## 8. Monitoring & Operations

### 8.1 Metrics & Dashboards

```python
class MetricsCollector:
    """
    Collect and export metrics for monitoring
    """
    
    def __init__(self):
        self.prometheus_client = PrometheusClient()
        
        # Define metrics
        self.batch_processing_time = Histogram(
            'batch_processing_duration_seconds',
            'Time to process batch',
            ['batch_size_range']
        )
        
        self.frames_processed = Counter(
            'frames_processed_total',
            'Total frames processed',
            ['worker_type']
        )
        
        self.detection_count = Counter(
            'detections_total',
            'Total detections',
            ['species', 'model']
        )
        
        self.queue_depth = Gauge(
            'queue_depth',
            'Current queue depth',
            ['queue_name']
        )
        
        self.worker_count = Gauge(
            'active_workers',
            'Number of active workers',
            ['worker_type']
        )
        
        self.processing_cost = Counter(
            'processing_cost_usd',
            'Processing cost in USD',
            ['cost_type']
        )
    
    async def update_metrics(self):
        """
        Periodically update metrics
        """
        while True:
            # Update queue depths
            for queue_name in ['frame-extraction', 'ai-inference', 'post-processing']:
                depth = await self.get_queue_depth(queue_name)
                self.queue_depth.labels(queue_name=queue_name).set(depth)
            
            # Update worker counts
            cpu_workers = await self.get_active_workers('cpu')
            gpu_workers = await self.get_active_workers('gpu')
            self.worker_count.labels(worker_type='cpu').set(cpu_workers)
            self.worker_count.labels(worker_type='gpu').set(gpu_workers)
            
            await asyncio.sleep(10)
```

### 8.2 Alerting Rules

```yaml
# prometheus/alerts.yaml

groups:
  - name: ecoscan_processing
    interval: 30s
    rules:
      - alert: HighQueueDepth
        expr: queue_depth{queue_name="ai-inference"} > 1000
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High queue depth detected"
          description: "Queue {{ $labels.queue_name }} has {{ $value }} jobs pending"
      
      - alert: WorkerFailureRate
        expr: rate(worker_failures_total[5m]) > 0.1
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "High worker failure rate"
          description: "Worker failure rate is {{ $value }}/sec"
      
      - alert: LowDetectionConfidence
        expr: avg(detection_confidence) < 0.4
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "Low average detection confidence"
          description: "Average confidence has dropped to {{ $value }}"
      
      - alert: BudgetExceeded
        expr: processing_cost_usd_total > budget_limit
        labels:
          severity: critical
        annotations:
          summary: "Processing budget exceeded"
          description: "Cost is ${{ $value }}, exceeding budget"
      
      - alert: ModelDrift
        expr: avg_over_time(detection_confidence[7d]) < 0.9 * avg_over_time(detection_confidence[30d])
        labels:
          severity: warning
        annotations:
          summary: "Potential model drift detected"
          description: "Model performance has degraded by {{ $value }}%"
```

### 8.3 Operational Runbooks

#### Runbook 1: Scaling for Large Batch

```markdown
# Runbook: Handling Large Batch Import (10K+ files)

## Pre-flight Checks
1. Verify storage access
2. Check available compute quota
3. Estimate cost and duration
4. Confirm budget approval

## Execution Steps
1. Create batch job via API
   ```bash
   curl -X POST https://api.example.com/api/batch/import \
     -H "Authorization: Bearer $TOKEN" \
     -d @batch_config.json
   ```

2. Monitor queue depth
   ```bash
   kubectl get hpa ecoscan-worker-cpu-hpa -w
   ```

3. Watch for scaling events
   ```bash
   kubectl logs -f deployment/ecoscan-worker-cpu -l app=ecoscan-worker
   ```

4. Monitor costs
   ```bash
   curl https://api.example.com/api/batch/{batch_id}/cost
   ```

## Troubleshooting
- **Queue not draining**: Check worker health, scale manually if needed
- **High failure rate**: Check error logs, may need to adjust config
- **Cost overrun**: Pause batch, review config, apply optimizations

## Rollback
```bash
# Pause batch
curl -X POST https://api.example.com/api/batch/{batch_id}/pause

# Cancel batch
curl -X DELETE https://api.example.com/api/batch/{batch_id}
```
```

---

## Conclusion

This system design provides a comprehensive solution for:

1. ✅ **Bulk Processing**: Handle thousands of videos/images with distributed workers
2. ✅ **Custom Models**: Train and deploy species-specific detection models
3. ✅ **Precise Mapping**: Extract and refine GPS coordinates for accurate mapping
4. ✅ **Cost Optimization**: Control costs with adaptive sampling and budget limits
5. ✅ **Auto-scaling**: Dynamically scale infrastructure based on load
6. ✅ **Monitoring**: Comprehensive metrics and alerting

### Key Benefits

- **Scalability**: Process 10TB+ batches efficiently
- **Flexibility**: Support multiple AI models simultaneously
- **Accuracy**: Precise geospatial mapping within meters
- **Cost-Effective**: Adaptive strategies minimize processing costs
- **Reliable**: Fault-tolerant with retries and monitoring

### Next Steps

1. **Review** this design with your team
2. **Prioritize** features based on immediate needs
3. **Prototype** critical components (bulk processing first)
4. **Test** with real data at scale
5. **Iterate** based on performance metrics

---

**Questions or clarifications needed?** Let's discuss implementation details!

