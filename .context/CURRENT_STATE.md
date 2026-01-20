# EcoScan Drone AI - Current State & Recent Changes

Last Updated: January 2026

## Current Version: 3.0.0

## Recent Major Changes

### 1. Smart Analysis Engine (Backend Refactoring)
- Removed manual ML/LLM/Hybrid mode selection from frontend
- Implemented `DecisionEngine` that automatically selects analysis method
- Created `AnalysisOrchestrator` to coordinate ML and LLM services
- Default model changed from `yolo11n` to `yolo11m` for better accuracy

### 2. Removed Modules
- **Mangrove Health** - Removed (was a specialized module)
- **Mangrove Compare** - Removed (merged into general comparison)

### 3. Video Analysis Improvements
- Frame extraction rate: 2 frames/second (0.5s interval)
- Key frame detection for detailed AI analysis
- Three quality modes: `fast`, `balanced`, `detailed`
- Frame images included in response (original, annotated, thumbnail)
- Video summary generation across all frames

### 4. Image Annotation
- Bounding boxes drawn on detected objects
- Labels with confidence percentages
- Color-coded by category
- Toggle between annotated and original view in UI

### 5. Navigation Restructuring
- **Main tabs**: Detection, Compare, Reports, Cloud Storage
- **More dropdown**: Training, Documentation
- Training moved to dedicated route: `/training`
- Cloud Storage moved from dedicated route to HomePage view

### 6. API Fixes
- Fixed double prefix issue in storage and batch routers
- Storage configs endpoint now works without authentication (returns empty)

## Known Issues / Pending Work

### Cloud Storage Batch Processing
- Full end-to-end flow needs testing:
  1. Configure storage provider
  2. Browse/select files
  3. Trigger batch analysis
  4. View results in reports
- Storage poller and scheduler are implemented but not auto-started

### Authentication
- Most endpoints work without auth (guest mode)
- Full auth flow needs testing with real users

### Performance
- Large video files may timeout (consider chunked upload)
- Batch processing of many files may need progress tracking

## Configuration

### Environment Variables (Backend)
```env
DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/ecoscan
GEMINI_API_KEY=your-api-key
UPLOAD_FOLDER=./uploads
THUMBNAIL_FOLDER=./thumbnails
DEBUG=true
CORS_ORIGINS=["http://localhost:5173"]
```

### Frontend Environment
```env
VITE_API_URL=http://localhost:5001/api/v1
```

## Running the Project

### Backend
```bash
cd backend
pip install -r requirements.txt
python -m app.main
# Or: uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## File Locations

### Key Backend Files
- `backend/app/main.py` - App entry, router registration
- `backend/app/core/decision_engine.py` - Analysis method selection
- `backend/app/core/analysis_orchestrator.py` - Unified analysis pipeline
- `backend/app/api/analysis.py` - Image/video analysis endpoints
- `backend/app/api/storage.py` - Cloud storage endpoints
- `backend/app/api/batch.py` - Batch processing endpoints
- `backend/app/services/processing.py` - Image/video processing, annotation

### Key Frontend Files
- `frontend/src/App.tsx` - Router setup
- `frontend/src/pages/HomePage.tsx` - Main app with tab navigation
- `frontend/src/components/ObjectDetector.tsx` - Detection UI
- `frontend/src/components/StorageUploadComponent.tsx` - Cloud storage UI
- `frontend/src/services/storageService.ts` - Storage API client

## Design Decisions

### Why Decision Engine?
Users don't need to know whether ML or LLM is better for their image. The system analyzes characteristics and selects automatically.

### Why YOLO11m as Default?
- `yolo11n` (nano) is fast but lower accuracy
- `yolo11m` (medium) balances speed and accuracy
- `yolo11l` (large) is most accurate but slower

### Why Key Frame Analysis for Video?
Analyzing every frame with LLM is expensive. Key frames (first, last, distributed middle) get detailed analysis, others get fast ML detection.

### Why Cloud Storage as a View?
Moving from a dedicated route to a tab makes it more accessible and fits the single-page app design.
