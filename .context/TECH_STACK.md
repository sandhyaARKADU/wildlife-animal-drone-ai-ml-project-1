# EcoScan Drone AI - Tech Stack & Architecture

## Frontend

### Framework & Language
- **React 19.x** with TypeScript
- **Vite** for build tooling
- **React Router** for navigation

### Styling
- **Tailwind CSS** for utility-first styling
- Custom CSS classes: `glass-panel`, `tab-nav`, `tab-item`
- Dark theme with gradient backgrounds (slate-900/950)
- Color scheme: Emerald (primary), Cyan (secondary), Purple (training)

### Key Patterns
- Functional components with hooks
- `import type` for type-only imports
- Custom SVG icon components in `Icons.tsx`
- Service layer for API calls (`services/*.ts`)

### Directory Structure
```
frontend/
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── icons/        # SVG icon components
│   │   ├── ObjectDetector.tsx
│   │   ├── EnvironmentComparison.tsx
│   │   ├── ReportsModule.tsx
│   │   ├── ModelTrainingPage.tsx
│   │   └── StorageUploadComponent.tsx
│   ├── pages/            # Route pages
│   │   ├── HomePage.tsx  # Main app with tabs
│   │   ├── TrainingPage.tsx
│   │   ├── DocsPage.tsx
│   │   └── docs/         # Documentation subpages
│   ├── services/         # API clients
│   │   ├── reportsService.ts
│   │   └── storageService.ts
│   └── App.tsx           # Router setup
```

## Backend

### Framework & Language
- **FastAPI** (Python 3.9+)
- **Uvicorn** as ASGI server
- **SQLAlchemy** ORM

### Database
- **MySQL** with PyMySQL driver
- Alembic for migrations (optional)

### AI/ML Services
- **Ultralytics YOLO11** - Object detection (yolo11n, yolo11m, yolo11l)
- **Google Gemini API** - Vision AI for detailed analysis
- **OpenCV & PIL** - Image/video processing

### Directory Structure
```
backend/
├── app/
│   ├── api/              # FastAPI routers
│   │   ├── analysis.py   # /api/v1/analyze/*
│   │   ├── storage.py    # /api/v1/storage/*
│   │   ├── batch.py      # /api/v1/batch/*
│   │   ├── ml.py         # /api/v1/ml/*
│   │   ├── reports.py    # /api/v1/reports/*
│   │   └── ...
│   ├── core/             # Core business logic
│   │   ├── decision_engine.py    # Analysis method selection
│   │   ├── analysis_orchestrator.py
│   │   └── exceptions.py
│   ├── models/           # SQLAlchemy models
│   ├── services/         # Business services
│   │   ├── ml/           # ML services
│   │   │   ├── detector.py
│   │   │   └── training.py
│   │   ├── llm/          # LLM services
│   │   │   └── gemini_service.py
│   │   ├── batch/        # Batch processing
│   │   │   ├── processor.py
│   │   │   ├── poller.py
│   │   │   └── scheduler.py
│   │   ├── storage/      # Cloud storage
│   │   └── processing.py # Image/video processing
│   ├── main.py           # App entry point
│   └── database.py       # DB connection
├── config.py             # Settings
└── requirements.txt
```

## Key Design Patterns

### Decision Engine
The `DecisionEngine` analyzes image characteristics to select the best analysis method:
- Image size, complexity, edge density
- Color variance, brightness, contrast
- Scene type detection (nature, urban, aerial, etc.)
- Quick object count with YOLO11n

### Analysis Orchestrator
Coordinates between Decision Engine, ML services, and LLM services:
- `analyze()` - Auto-select method
- `analyze_with_method()` - Force specific method
- `_analyze_ml()`, `_analyze_llm()`, `_analyze_hybrid()`

### Lazy Loading
Services use lazy loading to avoid import cycles:
```python
@property
def ml_service(self):
    if self._ml_service is None:
        from app.services.ml.detector import ObjectDetector
        self._ml_service = ObjectDetector(model_name='yolo11m')
    return self._ml_service
```

## API Architecture

### Router Prefixes (defined in main.py)
- `/api/v1/analyze` - Analysis endpoints
- `/api/v1/storage` - Cloud storage
- `/api/v1/batch` - Batch processing
- `/api/v1/ml` - Model management
- `/api/v1/reports` - Reports & analytics
- `/api/v1/environment` - Environment comparison
- `/api/v1/missions` - Mission management
- `/api/v1/detections` - Detection records

### Authentication
- JWT-based auth (optional for most endpoints)
- `get_optional_user` - Works with or without auth
- `get_current_user` - Requires authentication
