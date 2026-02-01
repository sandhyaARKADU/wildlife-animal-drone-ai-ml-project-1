# VisionAI Backend Architecture

## Current Structure (v3.0.0)

```
backend/
├── app/
│   ├── api/                    # API Layer (HTTP endpoints)
│   │   ├── analysis.py         # Main analysis endpoints (/analyze, /video)
│   │   ├── auth.py             # Authentication endpoints
│   │   ├── batch.py            # Batch processing endpoints
│   │   ├── detections.py       # Detection history endpoints
│   │   ├── environment.py      # Environment comparison endpoints
│   │   ├── locations.py        # Location management endpoints
│   │   ├── missions.py         # Mission tracking endpoints
│   │   ├── ml.py               # ML model endpoints
│   │   ├── organizations.py    # Multi-tenant org endpoints
│   │   ├── privacy.py          # Privacy/redaction endpoints
│   │   ├── reports.py          # Report generation endpoints
│   │   ├── storage.py          # Cloud storage endpoints
│   │   └── websocket.py        # WebSocket handlers
│   │
│   ├── core/                   # Core Business Logic
│   │   ├── analysis_orchestrator.py  # Unified ML+LLM analysis coordinator
│   │   ├── decision_engine.py        # Smart method selection engine
│   │   ├── exceptions.py             # Custom exception classes
│   │   └── report_engine.py          # Report generation logic
│   │
│   ├── middleware/             # Request Middleware
│   │   ├── rate_limiter.py     # API rate limiting
│   │   └── request_logger.py   # Request logging
│   │
│   ├── observability/          # Monitoring & Logging
│   │   ├── logging.py          # Structured logging config
│   │   ├── metrics.py          # Prometheus metrics
│   │   └── sentry.py           # Error tracking
│   │
│   ├── services/               # Service Layer
│   │   ├── ai_service.py       # Legacy AI service (Gemini)
│   │   ├── ml_service.py       # Legacy ML service wrapper
│   │   ├── processing.py       # Media processing (video frames, annotations)
│   │   ├── video_processing_service.py  # Video processing service
│   │   ├── environment_comparison_service.py  # Image comparison
│   │   ├── persistence_service.py  # Database persistence
│   │   ├── training_service.py     # Model training service
│   │   │
│   │   ├── ml/                 # ML Models
│   │   │   ├── detector.py     # YOLO11 object detector
│   │   │   ├── model_manager.py  # Model lifecycle management
│   │   │   └── scene_analyzer.py # Scene classification
│   │   │
│   │   ├── llm/                # LLM Providers
│   │   │   ├── gemini_service.py   # Google Gemini Vision
│   │   │   └── multi_provider.py   # Multi-provider fallback
│   │   │
│   │   ├── storage/            # Cloud Storage Providers
│   │   │   ├── base.py         # Abstract storage interface
│   │   │   ├── s3.py           # AWS S3
│   │   │   ├── gcs.py          # Google Cloud Storage
│   │   │   ├── azure.py        # Azure Blob Storage
│   │   │   └── google_drive.py # Google Drive
│   │   │
│   │   ├── batch/              # Batch Processing
│   │   │   ├── processor.py    # Batch job processor
│   │   │   ├── poller.py       # Cloud storage polling
│   │   │   └── scheduler.py    # Job scheduling
│   │   │
│   │   ├── analytics/          # Analytics Services
│   │   │   └── people_counter.py  # People counting
│   │   │
│   │   ├── anomaly/            # Anomaly Detection
│   │   │   └── anomaly_detector.py
│   │   │
│   │   ├── security/           # Security Services
│   │   │   └── activity_detector.py
│   │   │
│   │   ├── assets/             # Asset Management
│   │   │   └── manager.py
│   │   │
│   │   ├── billing/            # Billing Services
│   │   │   └── stripe_service.py
│   │   │
│   │   └── enterprise/         # Enterprise Features
│   │       └── audit_logger.py
│   │
│   ├── utils/                  # Utilities
│   │   ├── constants.py        # Application constants
│   │   ├── image_processing.py # Image manipulation
│   │   ├── security.py         # Security utilities
│   │   └── validation.py       # Input validation
│   │
│   ├── auth_utils.py           # Authentication utilities
│   ├── database.py             # Database connection & ORM
│   └── main.py                 # FastAPI application entry
│
├── workers/                    # Background Workers (Celery)
│   ├── batch_worker.py         # Batch processing worker
│   ├── celery_app.py           # Celery configuration
│   └── report_worker.py        # Report generation worker
│
├── database/                   # Database Scripts
│   ├── init.sql                # Initial schema
│   ├── migrations/             # SQL migrations
│   └── run_migration.py        # Migration runner
│
├── tests/                      # Test Suite
│   ├── conftest.py
│   ├── test_activity_detector.py
│   ├── test_billing.py
│   ├── test_llm_providers.py
│   ├── test_people_counter.py
│   └── test_security.py
│
├── config.py                   # Configuration settings
├── requirements.txt            # Python dependencies
├── Dockerfile                  # Container build
└── start.sh                    # Startup script
```

## Key Components

### 1. Decision Engine (`core/decision_engine.py`)
The brain of the analysis system that automatically selects the optimal analysis method.

**Factors Analyzed:**
- Image complexity (edge density)
- Color distribution (HSV histogram)
- Scene type classification
- Estimated object count

**Method Selection:**
| Condition | Method | Reason |
|-----------|--------|--------|
| Low complexity, standard objects | ML Only | Fast processing |
| High complexity, many objects | Hybrid | Accuracy + detail |
| Wildlife/nature scene | LLM Only | Species identification |
| Contains text/signs | LLM Only | OCR capabilities |

### 2. Analysis Orchestrator (`core/analysis_orchestrator.py`)
Coordinates ML and LLM analysis based on Decision Engine output.

**Responsibilities:**
- Receives decision from engine
- Calls ML service (YOLO11)
- Calls LLM service (Gemini)
- Merges results for Hybrid mode
- Returns unified AnalysisResult

### 3. Processing Service (`services/processing.py`)
Media processing with frame deduplication.

**Features:**
- Video frame extraction (2 FPS)
- Frame similarity detection (perceptual hash + histogram + structural)
- Bounding box annotation
- Image coordinate normalization

**Deduplication Algorithm:**
1. Compute perceptual hash of each frame
2. Calculate histogram similarity
3. Compute structural similarity
4. Weighted combination (40% hash + 30% histogram + 30% structural)
5. Skip frames with >92% similarity

### 4. ML Service (`services/ml/detector.py`)
YOLO11 object detection.

**Configuration:**
- Model: YOLO11 Medium (yolo11m)
- Confidence threshold: 0.25
- IOU threshold: 0.45
- 80 COCO classes

### 5. LLM Service (`services/llm/gemini_service.py`)
Google Gemini Vision analysis.

**Output:**
- Scene overview
- Detected objects with counts
- Bounding boxes (normalized coordinates)
- Scene classification
- Time of day
- Environment analysis

---

## Proposed Clean Architecture (Future)

For better maintainability and scalability, consider this domain-driven structure:

```
backend/
├── app/
│   ├── domain/                 # Domain Layer (Pure Business Logic)
│   │   ├── analysis/
│   │   │   ├── entities.py     # AnalysisResult, Detection, BoundingBox
│   │   │   ├── services.py     # AnalysisDomainService
│   │   │   └── repositories.py # AnalysisRepository interface
│   │   │
│   │   ├── media/
│   │   │   ├── entities.py     # Frame, Video, Image
│   │   │   ├── services.py     # MediaProcessingService
│   │   │   └── repositories.py
│   │   │
│   │   └── batch/
│   │       ├── entities.py     # BatchJob, BatchResult
│   │       ├── services.py     # BatchDomainService
│   │       └── repositories.py
│   │
│   ├── application/            # Application Layer (Use Cases)
│   │   ├── analysis/
│   │   │   ├── commands.py     # AnalyzeImageCommand, AnalyzeVideoCommand
│   │   │   ├── queries.py      # GetAnalysisQuery
│   │   │   └── handlers.py     # Command/Query handlers
│   │   │
│   │   └── batch/
│   │       ├── commands.py
│   │       └── handlers.py
│   │
│   ├── infrastructure/         # Infrastructure Layer (External Services)
│   │   ├── persistence/
│   │   │   ├── mysql/
│   │   │   │   ├── models.py   # SQLAlchemy models
│   │   │   │   └── repositories.py  # Repository implementations
│   │   │   └── migrations/
│   │   │
│   │   ├── ml/
│   │   │   ├── yolo_detector.py
│   │   │   └── model_manager.py
│   │   │
│   │   ├── llm/
│   │   │   ├── gemini_provider.py
│   │   │   ├── openai_provider.py
│   │   │   └── provider_factory.py
│   │   │
│   │   ├── storage/
│   │   │   ├── s3_adapter.py
│   │   │   ├── gcs_adapter.py
│   │   │   └── storage_factory.py
│   │   │
│   │   └── messaging/
│   │       ├── celery_config.py
│   │       └── event_publisher.py
│   │
│   ├── api/                    # API Layer (HTTP/WebSocket)
│   │   ├── v1/
│   │   │   ├── routes/
│   │   │   │   ├── analysis.py
│   │   │   │   ├── batch.py
│   │   │   │   └── storage.py
│   │   │   └── schemas/
│   │   │       ├── requests.py
│   │   │       └── responses.py
│   │   │
│   │   └── middleware/
│   │
│   ├── core/                   # Shared Core
│   │   ├── config.py
│   │   ├── exceptions.py
│   │   └── dependencies.py     # DI container
│   │
│   └── main.py
│
├── workers/
├── tests/
└── ...
```

### Benefits of Clean Architecture:
1. **Separation of Concerns** - Each layer has clear responsibilities
2. **Testability** - Domain logic can be tested without infrastructure
3. **Flexibility** - Easy to swap implementations (e.g., different database)
4. **Scalability** - Can extract services to microservices
5. **Maintainability** - Clear boundaries reduce coupling

---

## API Endpoints Summary

### Analysis
- `POST /api/analyze/image` - Analyze single image
- `POST /api/analyze/video` - Analyze video
- `GET /api/analyze/status/{id}` - Get analysis status

### Batch
- `POST /api/batch/jobs` - Create batch job
- `GET /api/batch/jobs` - List batch jobs
- `GET /api/batch/jobs/{id}` - Get job status

### Storage
- `GET /api/storage/providers` - List storage providers
- `POST /api/storage/connect` - Connect provider
- `GET /api/storage/files` - List files

### Reports
- `GET /api/reports/dashboard` - Dashboard data
- `POST /api/reports/export` - Export report

---

## Configuration

### Environment Variables
```bash
# Database
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password
MYSQL_DATABASE=visionai

# ML Model
YOLO_MODEL=yolo11m
ML_CONFIDENCE_THRESHOLD=0.25

# LLM
GEMINI_API_KEY=your-key
LLM_PROVIDER=gemini

# Video Processing
VIDEO_FRAME_INTERVAL=0.5
VIDEO_MAX_FRAMES=60
VIDEO_SIMILARITY_THRESHOLD=0.92
VIDEO_ENABLE_DEDUP=true

# Storage
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
```

---

## Recent Changes (v3.0.0)

### Frame Deduplication
- Added perceptual hash computation
- Histogram similarity comparison
- Structural similarity check
- Configurable threshold (92% default)

### Bounding Box Fixes
- Proper coordinate normalization (0-1 to pixels)
- Clamping to image boundaries
- Invalid box filtering

### Scene Classification
- Prioritized LLM classification over pre-analysis
- Better enum values (forest_woodland, urban_city, etc.)

### Confidence Calculation
- Fallback confidence from bounding boxes
- Average confidence from detected objects
