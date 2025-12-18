# EcoScan - Scaling Implementation Guide

**Version**: 1.0  
**Date**: December 18, 2025  
**Purpose**: Step-by-step guide to implement bulk processing and custom models

---

## Table of Contents

1. [Quick Start](#1-quick-start)
2. [Infrastructure Setup](#2-infrastructure-setup)
3. [Bulk Processing Implementation](#3-bulk-processing-implementation)
4. [Custom Model Training](#4-custom-model-training)
5. [Deployment Procedures](#5-deployment-procedures)
6. [Testing & Validation](#6-testing--validation)

---

## 1. Quick Start

### 1.1 Prerequisites

**Required:**
- Kubernetes cluster (GKE, EKS, or AKS) with GPU nodes
- Redis (managed or self-hosted)
- PostgreSQL/MySQL database
- Object storage (S3, GCS, or Azure Blob)
- Docker registry access

**Recommended Resources:**
- API Server: 2-4 vCPU, 4-8 GB RAM (3+ replicas)
- CPU Workers: 2-4 vCPU, 4-8 GB RAM (auto-scale 2-50)
- GPU Workers: 4-8 vCPU, 16-32 GB RAM, 1x T4 GPU (auto-scale 1-10)
- Redis: 2 vCPU, 4 GB RAM, 10 GB SSD

### 1.2 Architecture Decision Checklist

```markdown
## Cloud Provider Selection
- [ ] Choose cloud provider (AWS/GCP/Azure)
- [ ] Set up VPC/VNet and networking
- [ ] Configure security groups/firewalls
- [ ] Set up managed Kubernetes (EKS/GKE/AKS)

## Storage Configuration
- [ ] Create object storage bucket
- [ ] Configure lifecycle policies
- [ ] Set up cross-region replication (optional)
- [ ] Configure storage watchers

## Database Setup
- [ ] Provision managed database
- [ ] Set up read replicas (optional)
- [ ] Configure backups
- [ ] Create database schema

## Queue & Cache
- [ ] Deploy Redis (managed or self-hosted)
- [ ] Configure persistence
- [ ] Set up monitoring

## Secrets Management
- [ ] Set up secrets manager (AWS Secrets Manager / GCP Secret Manager / Azure Key Vault)
- [ ] Store API keys and credentials
- [ ] Configure IAM roles/service accounts
```

---

## 2. Infrastructure Setup

### 2.1 Terraform Configuration

Create infrastructure as code using Terraform:

```hcl
# infrastructure/terraform/main.tf

terraform {
  required_version = ">= 1.0"
  
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.0"
    }
  }
  
  backend "gcs" {
    bucket = "ecoscan-terraform-state"
    prefix = "prod"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# GKE Cluster
resource "google_container_cluster" "ecoscan" {
  name     = "ecoscan-${var.environment}"
  location = var.region
  
  # We can't create a cluster with no node pool defined, but we want to only use
  # separately managed node pools. So we create the smallest possible default
  # node pool and immediately delete it.
  remove_default_node_pool = true
  initial_node_count       = 1
  
  networking_mode = "VPC_NATIVE"
  
  ip_allocation_policy {
    cluster_ipv4_cidr_block  = "/16"
    services_ipv4_cidr_block = "/22"
  }
  
  workload_identity_config {
    workload_pool = "${var.project_id}.svc.id.goog"
  }
  
  addons_config {
    horizontal_pod_autoscaling {
      disabled = false
    }
    
    http_load_balancing {
      disabled = false
    }
    
    gce_persistent_disk_csi_driver_config {
      enabled = true
    }
  }
}

# CPU Node Pool
resource "google_container_node_pool" "cpu_pool" {
  name       = "cpu-pool"
  location   = var.region
  cluster    = google_container_cluster.ecoscan.name
  node_count = 2
  
  autoscaling {
    min_node_count = 2
    max_node_count = 20
  }
  
  node_config {
    machine_type = "n2-standard-4"
    disk_size_gb = 100
    disk_type    = "pd-standard"
    
    oauth_scopes = [
      "https://www.googleapis.com/auth/cloud-platform"
    ]
    
    labels = {
      workload = "cpu"
    }
    
    workload_metadata_config {
      mode = "GKE_METADATA"
    }
  }
  
  management {
    auto_repair  = true
    auto_upgrade = true
  }
}

# GPU Node Pool
resource "google_container_node_pool" "gpu_pool" {
  name       = "gpu-pool"
  location   = var.region
  cluster    = google_container_cluster.ecoscan.name
  node_count = 1
  
  autoscaling {
    min_node_count = 0
    max_node_count = 5
  }
  
  node_config {
    machine_type = "n1-standard-4"
    disk_size_gb = 100
    disk_type    = "pd-standard"
    
    guest_accelerator {
      type  = "nvidia-tesla-t4"
      count = 1
    }
    
    oauth_scopes = [
      "https://www.googleapis.com/auth/cloud-platform"
    ]
    
    labels = {
      workload    = "gpu"
      accelerator = "nvidia-tesla-t4"
    }
    
    taint {
      key    = "nvidia.com/gpu"
      value  = "true"
      effect = "NO_SCHEDULE"
    }
    
    workload_metadata_config {
      mode = "GKE_METADATA"
    }
  }
  
  management {
    auto_repair  = true
    auto_upgrade = false  # Manual upgrades for GPU nodes
  }
}

# Cloud SQL (PostgreSQL)
resource "google_sql_database_instance" "ecoscan_db" {
  name             = "ecoscan-db-${var.environment}"
  database_version = "POSTGRES_15"
  region           = var.region
  
  settings {
    tier = "db-n1-standard-2"
    
    backup_configuration {
      enabled                        = true
      point_in_time_recovery_enabled = true
      start_time                     = "02:00"
    }
    
    ip_configuration {
      ipv4_enabled    = false
      private_network = google_compute_network.vpc.id
    }
    
    database_flags {
      name  = "max_connections"
      value = "100"
    }
  }
  
  deletion_protection = true
}

resource "google_sql_database" "ecoscan" {
  name     = "ecoscan"
  instance = google_sql_database_instance.ecoscan_db.name
}

# Redis (Memorystore)
resource "google_redis_instance" "ecoscan_cache" {
  name               = "ecoscan-redis-${var.environment}"
  tier               = "STANDARD_HA"
  memory_size_gb     = 4
  region             = var.region
  redis_version      = "REDIS_7_0"
  
  authorized_network = google_compute_network.vpc.id
  
  persistence_config {
    persistence_mode = "RDB"
    rdb_snapshot_period = "ONE_HOUR"
  }
}

# GCS Bucket
resource "google_storage_bucket" "ecoscan_storage" {
  name          = "ecoscan-${var.project_id}-${var.environment}"
  location      = var.region
  force_destroy = false
  
  uniform_bucket_level_access = true
  
  versioning {
    enabled = true
  }
  
  lifecycle_rule {
    condition {
      age = 90
    }
    action {
      type          = "SetStorageClass"
      storage_class = "NEARLINE"
    }
  }
  
  lifecycle_rule {
    condition {
      age = 365
    }
    action {
      type          = "SetStorageClass"
      storage_class = "COLDLINE"
    }
  }
}

# Outputs
output "cluster_endpoint" {
  value     = google_container_cluster.ecoscan.endpoint
  sensitive = true
}

output "database_connection" {
  value     = google_sql_database_instance.ecoscan_db.connection_name
  sensitive = true
}

output "redis_host" {
  value = google_redis_instance.ecoscan_cache.host
}

output "storage_bucket" {
  value = google_storage_bucket.ecoscan_storage.name
}
```

```hcl
# infrastructure/terraform/variables.tf

variable "project_id" {
  description = "GCP Project ID"
  type        = string
}

variable "region" {
  description = "GCP Region"
  type        = string
  default     = "us-central1"
}

variable "environment" {
  description = "Environment (dev, staging, prod)"
  type        = string
  default     = "prod"
}
```

### 2.2 Deploy Infrastructure

```bash
# Deploy infrastructure
cd infrastructure/terraform

# Initialize Terraform
terraform init

# Review plan
terraform plan -var="project_id=your-project" -out=tfplan

# Apply
terraform apply tfplan

# Get outputs
terraform output -json > ../outputs.json
```

### 2.3 Configure kubectl

```bash
# Configure kubectl to connect to cluster
gcloud container clusters get-credentials ecoscan-prod --region us-central1

# Verify connection
kubectl get nodes

# Install GPU drivers (for GPU nodes)
kubectl apply -f https://raw.githubusercontent.com/GoogleCloudPlatform/container-engine-accelerators/master/nvidia-driver-installer/cos/daemonset-preloaded.yaml
```

---

## 3. Bulk Processing Implementation

### 3.1 Worker Implementation

Create the worker service that processes jobs from the queue:

```python
# backend/app/workers/frame_extraction_worker.py

import os
import asyncio
import tempfile
from typing import Dict, Any
import cv2
import redis
import json
from loguru import logger

from app.services.storage_service import get_storage_service
from app.services.processing import ProcessingService


class FrameExtractionWorker:
    """
    Worker that extracts frames from videos
    """
    
    def __init__(self, worker_id: str = None):
        self.worker_id = worker_id or os.getenv('HOSTNAME', 'worker-1')
        self.redis_host = os.getenv('REDIS_HOST', 'localhost')
        self.redis_port = int(os.getenv('REDIS_PORT', 6379))
        
        self.redis_client = redis.Redis(
            host=self.redis_host,
            port=self.redis_port,
            decode_responses=False
        )
        
        self.input_queue = 'queue:frame-extraction'
        self.output_queue = 'queue:ai-inference'
        
        self.processing_service = ProcessingService()
        
        logger.info(f"Worker {self.worker_id} initialized")
    
    async def run(self):
        """
        Main worker loop
        """
        logger.info(f"Worker {self.worker_id} starting...")
        
        while True:
            try:
                # Get job from queue (blocking with timeout)
                job_data = self.redis_client.brpop(self.input_queue, timeout=5)
                
                if job_data is None:
                    continue
                
                # Parse job
                _, job_json = job_data
                job = json.loads(job_json)
                
                logger.info(f"Processing job {job['job_id']}")
                
                # Process job
                await self.process_job(job)
                
                # Update metrics
                self.update_metrics(job)
                
            except KeyboardInterrupt:
                logger.info("Worker shutting down...")
                break
            except Exception as e:
                logger.error(f"Error processing job: {e}")
                await asyncio.sleep(1)
    
    async def process_job(self, job: Dict[str, Any]):
        """
        Process a single job
        """
        try:
            # Download video from storage
            storage_service = get_storage_service(
                job['storage_provider'],
                job.get('storage_config', {})
            )
            
            logger.info(f"Downloading {job['file_path']}...")
            video_data = await storage_service.download_file(job['file_path'])
            
            # Extract frames
            logger.info(f"Extracting frames (interval={job['frame_interval']}s)...")
            frame_count = 0
            
            async for frame_info in self.processing_service.extract_frames_from_video(
                video_data,
                interval_seconds=job['frame_interval'],
                max_frames=job.get('max_frames', 1000)
            ):
                # Upload frame to temp storage
                frame_path = f"temp/frames/{job['job_id']}/frame_{frame_count}.jpg"
                await storage_service.upload_file(
                    frame_path,
                    frame_info['frame_data']
                )
                
                # Create AI inference job
                inference_job = {
                    'job_id': job['job_id'],
                    'batch_id': job['batch_id'],
                    'frame_path': frame_path,
                    'frame_number': frame_info['frame_number'],
                    'timestamp': frame_info['timestamp'],
                    'original_video': job['file_path'],
                    'processing_config': job['processing_config'],
                    'storage_provider': job['storage_provider'],
                    'storage_config': job.get('storage_config', {})
                }
                
                # Queue for AI inference
                self.redis_client.lpush(
                    self.output_queue,
                    json.dumps(inference_job)
                )
                
                frame_count += 1
            
            logger.info(f"Extracted {frame_count} frames from {job['file_path']}")
            
            # Update job status
            await self.update_job_status(job['job_id'], 'frames_extracted', frame_count)
            
        except Exception as e:
            logger.error(f"Failed to process job {job['job_id']}: {e}")
            await self.mark_job_failed(job['job_id'], str(e))
            raise
    
    async def update_job_status(self, job_id: str, status: str, frame_count: int = None):
        """
        Update job status in Redis
        """
        key = f"job:{job_id}:status"
        status_data = {
            'status': status,
            'worker_id': self.worker_id,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if frame_count is not None:
            status_data['frame_count'] = frame_count
        
        self.redis_client.hset(key, mapping=status_data)
    
    async def mark_job_failed(self, job_id: str, error: str):
        """
        Mark job as failed
        """
        key = f"job:{job_id}:status"
        self.redis_client.hset(key, mapping={
            'status': 'failed',
            'error': error,
            'worker_id': self.worker_id,
            'timestamp': datetime.utcnow().isoformat()
        })
    
    def update_metrics(self, job: Dict[str, Any]):
        """
        Update worker metrics
        """
        # Increment processed counter
        self.redis_client.incr('metrics:jobs:processed')
        self.redis_client.incr(f'metrics:worker:{self.worker_id}:jobs')


if __name__ == '__main__':
    worker = FrameExtractionWorker()
    asyncio.run(worker.run())
```

```python
# backend/app/workers/ai_inference_worker.py

import os
import asyncio
import json
from typing import Dict, Any
import redis
from loguru import logger
from datetime import datetime

from app.services.ai_service import AIService, AnalysisOptions
from app.services.storage_service import get_storage_service
from app.models.detection import Detection
from app.models.location import AnimalLocation
from app.database import get_db


class AIInferenceWorker:
    """
    Worker that runs AI inference on frames
    """
    
    def __init__(self, worker_id: str = None):
        self.worker_id = worker_id or os.getenv('HOSTNAME', 'worker-1')
        self.redis_host = os.getenv('REDIS_HOST', 'localhost')
        self.redis_port = int(os.getenv('REDIS_PORT', 6379))
        
        self.redis_client = redis.Redis(
            host=self.redis_host,
            port=self.redis_port,
            decode_responses=False
        )
        
        self.input_queue = 'queue:ai-inference'
        
        # Initialize AI service
        self.ai_service = AIService()
        
        # Check for custom model
        self.has_custom_model = os.path.exists('/models/custom')
        if self.has_custom_model:
            from app.services.custom_model_service import CustomModelService
            self.custom_model_service = CustomModelService()
        
        logger.info(f"AI Worker {self.worker_id} initialized (custom_model={self.has_custom_model})")
    
    async def run(self):
        """
        Main worker loop
        """
        logger.info(f"AI Worker {self.worker_id} starting...")
        
        while True:
            try:
                # Get job from queue
                job_data = self.redis_client.brpop(self.input_queue, timeout=5)
                
                if job_data is None:
                    continue
                
                # Parse job
                _, job_json = job_data
                job = json.loads(job_json)
                
                logger.info(f"Processing inference job {job['job_id']}")
                
                # Process job
                await self.process_job(job)
                
            except KeyboardInterrupt:
                logger.info("Worker shutting down...")
                break
            except Exception as e:
                logger.error(f"Error processing job: {e}")
                await asyncio.sleep(1)
    
    async def process_job(self, job: Dict[str, Any]):
        """
        Run AI inference on frame
        """
        try:
            # Download frame
            storage_service = get_storage_service(
                job['storage_provider'],
                job.get('storage_config', {})
            )
            
            image_data = await storage_service.download_file(job['frame_path'])
            
            # Prepare analysis options
            config = job['processing_config']
            options = AnalysisOptions(
                min_confidence=config.get('min_confidence', 0.3),
                sensitivity=config.get('sensitivity', 'medium'),
                extract_gps=config.get('extract_gps', True),
                frame_interval=config.get('frame_interval', 5)
            )
            
            results = []
            
            # Run Gemini Vision
            if config.get('use_gemini', True):
                gemini_result = await self.ai_service.analyze_image(
                    image_data,
                    options
                )
                results.append({
                    'model': 'gemini',
                    'result': gemini_result
                })
                logger.info(f"Gemini detected: {gemini_result.species} (conf={gemini_result.confidence:.2f})")
            
            # Run custom model if available and enabled
            if config.get('use_custom_model') and self.has_custom_model:
                custom_result = await self.custom_model_service.predict(
                    image_data,
                    model_version=config.get('model_version', 'latest')
                )
                results.append({
                    'model': 'custom',
                    'result': custom_result
                })
                logger.info(f"Custom model detected: {custom_result.species} (conf={custom_result.confidence:.2f})")
            
            # Aggregate results (use best confidence)
            if results:
                best_result = max(results, key=lambda r: r['result'].confidence)
                final_result = best_result['result']
                
                # Only save if above threshold
                if final_result.species != 'None' and final_result.confidence >= options.min_confidence:
                    await self.save_detection(job, final_result)
                    logger.info(f"Saved detection: {final_result.species}")
            
            # Update progress
            await self.update_batch_progress(job['batch_id'])
            
            # Clean up temp frame
            await storage_service.delete_file(job['frame_path'])
            
        except Exception as e:
            logger.error(f"Failed to process inference job {job['job_id']}: {e}")
            raise
    
    async def save_detection(self, job: Dict, result):
        """
        Save detection to database
        """
        db = get_db()
        
        try:
            # Create detection record
            detection = Detection(
                mission_id=job.get('mission_id'),
                batch_id=job.get('batch_id'),
                media_path=job['original_video'],
                frame_number=job.get('frame_number'),
                timestamp=job.get('timestamp'),
                species=result.species,
                count=result.count,
                confidence=result.confidence,
                behavior=result.behavior,
                description=result.description,
                bounding_boxes=result.bounding_boxes
            )
            
            db.add(detection)
            
            # Extract GPS if available
            gps = await self.ai_service.extract_gps_from_image(image_data)
            
            if gps:
                # Create animal location record
                location = AnimalLocation(
                    detection_id=detection.id,
                    species=result.species,
                    count=result.count,
                    latitude=gps['latitude'],
                    longitude=gps['longitude'],
                    altitude=gps.get('altitude'),
                    observed_at=datetime.utcnow()
                )
                
                db.add(location)
            
            await db.commit()
            
        except Exception as e:
            logger.error(f"Failed to save detection: {e}")
            await db.rollback()
            raise
    
    async def update_batch_progress(self, batch_id: str):
        """
        Update batch processing progress
        """
        key = f"batch:{batch_id}:progress"
        self.redis_client.hincrby(key, 'processed', 1)


if __name__ == '__main__':
    worker = AIInferenceWorker()
    asyncio.run(worker.run())
```

### 3.2 Docker Images

```dockerfile
# docker/Dockerfile.worker-cpu

FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libopencv-dev \
    python3-opencv \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/app ./app

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV WORKER_TYPE=cpu

CMD ["python", "-m", "app.workers.frame_extraction_worker"]
```

```dockerfile
# docker/Dockerfile.worker-gpu

FROM nvidia/cuda:11.8.0-cudnn8-runtime-ubuntu22.04

WORKDIR /app

# Install Python
RUN apt-get update && apt-get install -y \
    python3.11 \
    python3-pip \
    libopencv-dev \
    python3-opencv \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install PyTorch with CUDA support
RUN pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# Install YOLO and other ML libraries
RUN pip install ultralytics onnxruntime-gpu

# Copy application code
COPY backend/app ./app

# Copy custom models (if building with models)
# COPY models /models

ENV PYTHONUNBUFFERED=1
ENV WORKER_TYPE=gpu

CMD ["python", "-m", "app.workers.ai_inference_worker"]
```

### 3.3 Kubernetes Deployments

```yaml
# kubernetes/workers/frame-extraction-worker.yaml

apiVersion: apps/v1
kind: Deployment
metadata:
  name: frame-extraction-worker
  labels:
    app: ecoscan-worker
    type: frame-extraction
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ecoscan-worker
      type: frame-extraction
  template:
    metadata:
      labels:
        app: ecoscan-worker
        type: frame-extraction
    spec:
      containers:
      - name: worker
        image: gcr.io/your-project/ecoscan-worker-cpu:latest
        env:
        - name: REDIS_HOST
          value: "redis-service"
        - name: REDIS_PORT
          value: "6379"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: ecoscan-secrets
              key: database-url
        - name: STORAGE_PROVIDER
          value: "gcs"
        - name: GCS_BUCKET
          value: "ecoscan-storage"
        resources:
          requests:
            memory: "2Gi"
            cpu: "1000m"
          limits:
            memory: "4Gi"
            cpu: "2000m"
        livenessProbe:
          exec:
            command:
            - python
            - -c
            - "import redis; r=redis.Redis(host='redis-service'); r.ping()"
          initialDelaySeconds: 30
          periodSeconds: 30
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: frame-extraction-worker-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: frame-extraction-worker
  minReplicas: 2
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: External
    external:
      metric:
        name: redis_queue_depth
        selector:
          matchLabels:
            queue_name: "queue:frame-extraction"
      target:
        type: AverageValue
        averageValue: "20"
```

```yaml
# kubernetes/workers/ai-inference-worker.yaml

apiVersion: apps/v1
kind: Deployment
metadata:
  name: ai-inference-worker
  labels:
    app: ecoscan-worker
    type: ai-inference
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ecoscan-worker
      type: ai-inference
  template:
    metadata:
      labels:
        app: ecoscan-worker
        type: ai-inference
    spec:
      nodeSelector:
        accelerator: nvidia-tesla-t4
      tolerations:
      - key: nvidia.com/gpu
        operator: Equal
        value: "true"
        effect: NoSchedule
      containers:
      - name: worker
        image: gcr.io/your-project/ecoscan-worker-gpu:latest
        env:
        - name: REDIS_HOST
          value: "redis-service"
        - name: GEMINI_API_KEY
          valueFrom:
            secretKeyRef:
              name: ecoscan-secrets
              key: gemini-api-key
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: ecoscan-secrets
              key: database-url
        - name: NVIDIA_VISIBLE_DEVICES
          value: "all"
        resources:
          requests:
            memory: "8Gi"
            cpu: "2000m"
            nvidia.com/gpu: 1
          limits:
            memory: "16Gi"
            cpu: "4000m"
            nvidia.com/gpu: 1
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ai-inference-worker-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ai-inference-worker
  minReplicas: 1
  maxReplicas: 10
  metrics:
  - type: External
    external:
      metric:
        name: redis_queue_depth
        selector:
          matchLabels:
            queue_name: "queue:ai-inference"
      target:
        type: AverageValue
        averageValue: "10"
```

---

## 4. Custom Model Training

### 4.1 Training Script

```python
# scripts/train_custom_model.py

import argparse
from pathlib import Path
import yaml
from ultralytics import YOLO
from loguru import logger


def train_detection_model(
    dataset_path: str,
    model_name: str,
    base_model: str = 'yolov8n.pt',
    epochs: int = 100,
    batch_size: int = 16,
    img_size: int = 640
):
    """
    Train YOLOv8 detection model
    """
    logger.info(f"Training model: {model_name}")
    logger.info(f"Dataset: {dataset_path}")
    logger.info(f"Base model: {base_model}")
    
    # Load base model
    model = YOLO(base_model)
    
    # Train
    results = model.train(
        data=dataset_path,
        epochs=epochs,
        batch=batch_size,
        imgsz=img_size,
        project='custom_models',
        name=model_name,
        exist_ok=True,
        patience=50,
        save=True,
        save_period=10,
        cache=True,
        device=0,  # Use GPU
        workers=8,
        optimizer='AdamW',
        lr0=0.001,
        lrf=0.01,
        momentum=0.937,
        weight_decay=0.0005,
        warmup_epochs=3,
        warmup_momentum=0.8,
        warmup_bias_lr=0.1,
        box=7.5,
        cls=0.5,
        dfl=1.5,
        pose=12.0,
        kobj=1.0,
        label_smoothing=0.0,
        nbs=64,
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        degrees=0.0,
        translate=0.1,
        scale=0.5,
        shear=0.0,
        perspective=0.0,
        flipud=0.0,
        fliplr=0.5,
        mosaic=1.0,
        mixup=0.0,
        copy_paste=0.0
    )
    
    # Validate
    metrics = model.val()
    
    logger.info("Training completed!")
    logger.info(f"mAP50: {metrics.box.map50:.4f}")
    logger.info(f"mAP50-95: {metrics.box.map:.4f}")
    
    # Export model
    model.export(format='onnx')
    logger.info(f"Model exported to: custom_models/{model_name}/weights/best.onnx")
    
    return results, metrics


def create_dataset_yaml(
    train_path: str,
    val_path: str,
    test_path: str,
    classes: list,
    output_path: str
):
    """
    Create dataset.yaml for YOLO training
    """
    dataset_config = {
        'path': str(Path(train_path).parent.absolute()),
        'train': 'train/images',
        'val': 'val/images',
        'test': 'test/images',
        'names': {i: name for i, name in enumerate(classes)},
        'nc': len(classes)
    }
    
    with open(output_path, 'w') as f:
        yaml.dump(dataset_config, f, default_flow_style=False)
    
    logger.info(f"Dataset config saved to: {output_path}")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Train custom wildlife detection model')
    parser.add_argument('--dataset', required=True, help='Path to dataset.yaml')
    parser.add_argument('--name', required=True, help='Model name')
    parser.add_argument('--base-model', default='yolov8n.pt', help='Base model')
    parser.add_argument('--epochs', type=int, default=100, help='Number of epochs')
    parser.add_argument('--batch-size', type=int, default=16, help='Batch size')
    parser.add_argument('--img-size', type=int, default=640, help='Image size')
    
    args = parser.parse_args()
    
    train_detection_model(
        dataset_path=args.dataset,
        model_name=args.name,
        base_model=args.base_model,
        epochs=args.epochs,
        batch_size=args.batch_size,
        img_size=args.img_size
    )
```

### 4.2 Dataset Preparation

```python
# scripts/prepare_dataset.py

import json
import shutil
from pathlib import Path
from PIL import Image
import random
from loguru import logger


def convert_coco_to_yolo(
    coco_json_path: str,
    images_dir: str,
    output_dir: str,
    split_ratios: dict = {'train': 0.8, 'val': 0.1, 'test': 0.1}
):
    """
    Convert COCO format annotations to YOLO format
    """
    output_path = Path(output_dir)
    
    # Create directory structure
    for split in ['train', 'val', 'test']:
        (output_path / split / 'images').mkdir(parents=True, exist_ok=True)
        (output_path / split / 'labels').mkdir(parents=True, exist_ok=True)
    
    # Load COCO annotations
    with open(coco_json_path) as f:
        coco_data = json.load(f)
    
    # Create category mapping
    categories = {cat['id']: cat['name'] for cat in coco_data['categories']}
    category_ids = {cat['id']: idx for idx, cat in enumerate(coco_data['categories'])}
    
    logger.info(f"Categories: {categories}")
    
    # Group annotations by image
    image_annotations = {}
    for ann in coco_data['annotations']:
        image_id = ann['image_id']
        if image_id not in image_annotations:
            image_annotations[image_id] = []
        image_annotations[image_id].append(ann)
    
    # Process images
    images = coco_data['images']
    random.shuffle(images)
    
    train_count = int(len(images) * split_ratios['train'])
    val_count = int(len(images) * split_ratios['val'])
    
    splits = {
        'train': images[:train_count],
        'val': images[train_count:train_count + val_count],
        'test': images[train_count + val_count:]
    }
    
    for split, split_images in splits.items():
        logger.info(f"Processing {split} split ({len(split_images)} images)...")
        
        for img_info in split_images:
            image_id = img_info['id']
            filename = img_info['file_name']
            width = img_info['width']
            height = img_info['height']
            
            # Copy image
            src_path = Path(images_dir) / filename
            dst_path = output_path / split / 'images' / filename
            
            if src_path.exists():
                shutil.copy(src_path, dst_path)
            else:
                logger.warning(f"Image not found: {src_path}")
                continue
            
            # Convert annotations to YOLO format
            yolo_annotations = []
            
            if image_id in image_annotations:
                for ann in image_annotations[image_id]:
                    category_idx = category_ids[ann['category_id']]
                    bbox = ann['bbox']  # [x, y, width, height]
                    
                    # Convert to YOLO format (normalized center coords + size)
                    x_center = (bbox[0] + bbox[2] / 2) / width
                    y_center = (bbox[1] + bbox[3] / 2) / height
                    box_width = bbox[2] / width
                    box_height = bbox[3] / height
                    
                    yolo_annotations.append(
                        f"{category_idx} {x_center:.6f} {y_center:.6f} {box_width:.6f} {box_height:.6f}"
                    )
            
            # Save YOLO labels
            label_path = output_path / split / 'labels' / f"{Path(filename).stem}.txt"
            with open(label_path, 'w') as f:
                f.write('\n'.join(yolo_annotations))
    
    # Create dataset.yaml
    create_dataset_yaml(
        train_path=str(output_path / 'train'),
        val_path=str(output_path / 'val'),
        test_path=str(output_path / 'test'),
        classes=list(categories.values()),
        output_path=str(output_path / 'dataset.yaml')
    )
    
    logger.info("Dataset preparation complete!")


if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='Convert COCO to YOLO format')
    parser.add_argument('--coco-json', required=True, help='Path to COCO annotations.json')
    parser.add_argument('--images-dir', required=True, help='Path to images directory')
    parser.add_argument('--output-dir', required=True, help='Output directory for YOLO dataset')
    
    args = parser.parse_args()
    
    convert_coco_to_yolo(
        coco_json_path=args.coco_json,
        images_dir=args.images_dir,
        output_dir=args.output_dir
    )
```

---

## 5. Deployment Procedures

### 5.1 Initial Deployment

```bash
#!/bin/bash
# scripts/deploy.sh

set -e

ENV=$1
if [ -z "$ENV" ]; then
    echo "Usage: ./deploy.sh <environment>"
    exit 1
fi

echo "Deploying to $ENV environment..."

# Build and push Docker images
echo "Building Docker images..."
docker build -t gcr.io/your-project/ecoscan-api:latest -f docker/Dockerfile.api .
docker build -t gcr.io/your-project/ecoscan-worker-cpu:latest -f docker/Dockerfile.worker-cpu .
docker build -t gcr.io/your-project/ecoscan-worker-gpu:latest -f docker/Dockerfile.worker-gpu .

echo "Pushing Docker images..."
docker push gcr.io/your-project/ecoscan-api:latest
docker push gcr.io/your-project/ecoscan-worker-cpu:latest
docker push gcr.io/your-project/ecoscan-worker-gpu:latest

# Apply Kubernetes configurations
echo "Applying Kubernetes configurations..."
kubectl apply -f kubernetes/config/$ENV/

# Apply deployments
kubectl apply -f kubernetes/api/
kubectl apply -f kubernetes/workers/

# Wait for rollout
echo "Waiting for deployments to complete..."
kubectl rollout status deployment/ecoscan-api
kubectl rollout status deployment/frame-extraction-worker
kubectl rollout status deployment/ai-inference-worker

echo "Deployment complete!"
```

### 5.2 Rolling Updates

```bash
#!/bin/bash
# scripts/rolling-update.sh

DEPLOYMENT=$1
IMAGE=$2

if [ -z "$DEPLOYMENT" ] || [ -z "$IMAGE" ]; then
    echo "Usage: ./rolling-update.sh <deployment> <image>"
    exit 1
fi

echo "Updating $DEPLOYMENT to $IMAGE..."

# Update image
kubectl set image deployment/$DEPLOYMENT worker=$IMAGE

# Watch rollout
kubectl rollout status deployment/$DEPLOYMENT

# Check if successful
if [ $? -eq 0 ]; then
    echo "Update successful!"
else
    echo "Update failed! Rolling back..."
    kubectl rollout undo deployment/$DEPLOYMENT
fi
```

---

## 6. Testing & Validation

### 6.1 Load Testing

```python
# tests/load_test.py

import asyncio
import aiohttp
import time
from loguru import logger


async def create_batch_job(session, batch_num):
    """
    Create a batch import job
    """
    url = "https://api.example.com/api/batch/import"
    
    payload = {
        "source": "gcs",
        "path": f"gs://test-bucket/batch-{batch_num}/",
        "priority": "normal",
        "processing_config": {
            "frame_interval": 5,
            "min_confidence": 0.4,
            "use_gemini": True
        }
    }
    
    start_time = time.time()
    
    async with session.post(url, json=payload) as response:
        result = await response.json()
        elapsed = time.time() - start_time
        
        logger.info(f"Batch {batch_num}: {result['batch_id']} created in {elapsed:.2f}s")
        
        return result


async def run_load_test(num_batches: int, concurrency: int):
    """
    Run load test with multiple concurrent batch creations
    """
    logger.info(f"Starting load test: {num_batches} batches, concurrency={concurrency}")
    
    async with aiohttp.ClientSession() as session:
        tasks = []
        
        for i in range(num_batches):
            task = create_batch_job(session, i)
            tasks.append(task)
            
            # Limit concurrency
            if len(tasks) >= concurrency:
                await asyncio.gather(*tasks)
                tasks = []
        
        # Process remaining
        if tasks:
            await asyncio.gather(*tasks)
    
    logger.info("Load test complete!")


if __name__ == '__main__':
    asyncio.run(run_load_test(num_batches=100, concurrency=10))
```

---

## Next Steps

Now you're ready to:

1. **Deploy infrastructure** using Terraform
2. **Build and deploy** worker services
3. **Test bulk processing** with sample data
4. **Train custom models** if needed
5. **Monitor and optimize** performance

For questions or issues, refer to:
- [System Design Document](./SCALING_SYSTEM_DESIGN.md)
- [Architecture Overview](./HLD_HIGH_LEVEL_DESIGN.md)
- [Project README](../README.md)

