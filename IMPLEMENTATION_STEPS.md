# 🚀 Mangrove Detection Implementation - Step-by-Step Guide

## 📋 Overview

This document provides **manual step-by-step instructions** to complete the mangrove tree detection, health assessment, and historical comparison features.

---

## ✅ What Has Been Created

I've created the following files for you:

### 1. **Database Models** ✅
- `backend/app/models/mangrove_detection.py` - Mangrove detection model
- `backend/app/models/area.py` - Geographic area tracking
- `backend/app/models/historical_comparison.py` - Change tracking
- Updated `backend/app/models/__init__.py` - Includes new models
- Updated `backend/app/models/mission.py` - Added mangrove relationships
- Updated `backend/app/models/location.py` - Added mangrove support
- Updated `backend/app/models/user.py` - Added areas relationship

### 2. **AI Service** ✅
- `backend/app/services/mangrove_ai_service.py` - Mangrove-specific AI analysis

### 3. **Database Migration** ✅
- `backend/database/migrations/001_create_mangrove_tables.sql` - SQL schema

### 4. **Documentation** ✅
- `MANGROVE_IMPLEMENTATION_PLAN.md` - Complete implementation plan
- `MANGROVE_QUICK_START.md` - User guide for using the system

---

## 🎯 What YOU Need to Do

Here are the remaining steps to complete the implementation:

### Phase 1: Backend Setup (1-2 hours)

#### Step 1: Run Database Migration

```bash
# Navigate to backend directory
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend

# Connect to MySQL and run migration
mysql -u your_username -p your_database_name < database/migrations/001_create_mangrove_tables.sql

# OR if you have specific user:
mysql -u ecoscan -p ecoscan_db < database/migrations/001_create_mangrove_tables.sql
```

**Verify tables created:**
```bash
mysql -u your_username -p -e "SHOW TABLES" your_database_name
```

You should see these new tables:
- ✅ `areas`
- ✅ `mangrove_detections`
- ✅ `mangroove_bounding_boxes`
- ✅ `disease_records`
- ✅ `historical_comparisons`

#### Step 2: Create Backend API Endpoints

You need to create: `backend/app/api/mangrove.py`

**Create the file:**
```bash
touch backend/app/api/mangrove.py
```

**Add the following content:**

```python
"""
Mangrove Analysis API Routes
"""
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import io

from app.database import get_db
from app.models.user import User
from app.models.mangrove_detection import MangroveDetection, DiseaseRecord
from app.models.area import Area
from app.models.historical_comparison import HistoricalComparison
from app.models.mission import Mission
from app.models.location import Location
from app.services.mangrove_ai_service import MangroveAIService
from app.auth_utils import get_current_user

router = APIRouter(prefix="/api/v1/mangrove", tags=["mangrove"])


@router.post("/analyze/image")
async def analyze_mangrove_image(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    area_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Analyze a single mangrove image"""
    try:
        # Read image data
        image_data = await file.read()
        
        # Initialize AI service
        ai_service = MangroveAIService()
        
        # Analyze image
        result = ai_service.analyze_mangrove_image(image_data)
        
        # Create detection record
        detection = MangroveDetection(
            mission_id=mission_id,
            area_id=area_id,
            tree_count=result.tree_count,
            canopy_density=result.canopy_density,
            confidence=result.confidence,
            health_status=result.health_status,
            health_score=result.health_score,
            diseases_detected=[d['name'] for d in result.diseases_detected],
            disease_severity=result.disease_severity,
            leaf_color_distribution=result.leaf_color_distribution,
            defoliation_percentage=result.defoliation_percentage,
            water_level=result.water_level,
            human_impact_detected=result.human_impact,
            storm_damage=result.storm_damage,
            description=result.description,
            source_file=file.filename
        )
        
        db.add(detection)
        db.commit()
        db.refresh(detection)
        
        # Create disease records
        for disease_data in result.diseases_detected:
            disease_record = DiseaseRecord(
                detection_id=detection.id,
                disease_name=disease_data['name'],
                disease_type=disease_data['type'],
                severity=disease_data['severity'],
                confidence=disease_data['confidence'],
                affected_area_percentage=disease_data.get('affected_area_percent', 0),
                symptoms_detected=disease_data.get('symptoms', [])
            )
            db.add(disease_record)
        
        db.commit()
        
        # If area specified, check for historical comparison
        if area_id:
            area = db.query(Area).filter(Area.id == area_id).first()
            if area and area.baseline_detection_id:
                # TODO: Create historical comparison
                pass
        
        return {
            "success": True,
            "detection": detection.to_dict(),
            "message": "Mangrove analysis completed successfully"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detections")
async def list_mangrove_detections(
    area_id: Optional[str] = None,
    health_status: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List mangrove detections with filters"""
    query = db.query(MangroveDetection)
    
    if area_id:
        query = query.filter(MangroveDetection.area_id == area_id)
    
    if health_status:
        query = query.filter(MangroveDetection.health_status == health_status)
    
    detections = query.order_by(MangroveDetection.timestamp.desc()).limit(limit).all()
    
    return {
        "detections": [d.to_dict() for d in detections],
        "total": len(detections)
    }


@router.post("/areas")
async def create_area(
    name: str = Form(...),
    description: Optional[str] = Form(None),
    center_latitude: float = Form(...),
    center_longitude: float = Form(...),
    radius_meters: Optional[float] = Form(1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new monitoring area"""
    area = Area(
        user_id=current_user.id,
        name=name,
        description=description,
        center_latitude=center_latitude,
        center_longitude=center_longitude,
        radius_meters=radius_meters
    )
    
    db.add(area)
    db.commit()
    db.refresh(area)
    
    return {
        "success": True,
        "area": area.to_dict()
    }


@router.get("/areas")
async def list_areas(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all monitoring areas for current user"""
    areas = db.query(Area).filter(Area.user_id == current_user.id).all()
    
    return {
        "areas": [a.to_dict() for a in areas],
        "total": len(areas)
    }


@router.get("/areas/{area_id}/timeline")
async def get_area_timeline(
    area_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get timeline of detections for an area"""
    detections = db.query(MangroveDetection)\
        .filter(MangroveDetection.area_id == area_id)\
        .order_by(MangroveDetection.timestamp.asc())\
        .all()
    
    timeline_data = []
    for detection in detections:
        timeline_data.append({
            'timestamp': detection.timestamp.isoformat(),
            'tree_count': detection.tree_count,
            'health_score': float(detection.health_score),
            'health_status': detection.health_status.value,
            'canopy_density': float(detection.canopy_density),
            'diseases_count': len(detection.diseases_detected or [])
        })
    
    return {
        "area_id": area_id,
        "timeline": timeline_data,
        "total_surveys": len(timeline_data)
    }


@router.get("/health/summary")
async def get_health_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get overall health summary across all areas"""
    detections = db.query(MangroveDetection).all()
    
    if not detections:
        return {
            "total_detections": 0,
            "average_health_score": 0,
            "health_distribution": {}
        }
    
    total_trees = sum(d.tree_count for d in detections)
    avg_health = sum(float(d.health_score) for d in detections) / len(detections)
    
    health_dist = {}
    for d in detections:
        status = d.health_status.value
        health_dist[status] = health_dist.get(status, 0) + 1
    
    return {
        "total_detections": len(detections),
        "total_trees": total_trees,
        "average_health_score": round(avg_health, 2),
        "health_distribution": health_dist
    }
```

#### Step 3: Register Mangrove Routes

**Edit `backend/app/api/__init__.py`:**

Add this import and route registration:

```python
from app.api import mangrove

# In your app initialization (where other routes are registered):
app.include_router(mangrove.router)
```

**OR if you're using a different structure, edit `backend/app/main.py`:**

Add after other route imports:

```python
from app.api import mangrove

# After other include_router calls:
app.include_router(mangrove.router)
```

#### Step 4: Test Backend

```bash
# Start the backend
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

**Verify API is working:**

Open browser: http://localhost:5000/api/docs

You should see new endpoints:
- POST `/api/v1/mangrove/analyze/image`
- GET `/api/v1/mangrove/detections`
- POST `/api/v1/mangrove/areas`
- GET `/api/v1/mangrove/areas`
- GET `/api/v1/mangrove/areas/{area_id}/timeline`
- GET `/api/v1/mangrove/health/summary`

---

### Phase 2: Frontend Components (2-3 hours)

#### Step 1: Create Mangrove TypeScript Types

**Create: `frontend/src/types/mangrove.ts`**

```typescript
export interface MangroveDetection {
  id: string;
  mission_id: string;
  area_id?: string;
  tree_count: number;
  canopy_density: number;
  confidence: number;
  health_status: 'healthy' | 'stressed' | 'declining' | 'dead';
  health_score: number;
  diseases_detected: string[];
  disease_severity: 'none' | 'mild' | 'moderate' | 'severe';
  leaf_color_distribution: {
    green: number;
    yellow: number;
    brown: number;
  };
  defoliation_percentage: number;
  water_level?: string;
  human_impact_detected: string[];
  storm_damage: any;
  timestamp: string;
  description: string;
  bounding_boxes: BoundingBox[];
  disease_records?: DiseaseRecord[];
  location?: Location;
}

export interface DiseaseRecord {
  id: string;
  disease_name: string;
  disease_type: 'fungal' | 'bacterial' | 'pest' | 'environmental' | 'unknown';
  severity: 'mild' | 'moderate' | 'severe';
  confidence: number;
  affected_area_percentage: number;
  symptoms_detected: string[];
  treatment_recommended?: string;
}

export interface Area {
  id: string;
  name: string;
  description?: string;
  center_latitude: number;
  center_longitude: number;
  radius_meters: number;
  baseline_tree_count: number;
  baseline_health_score: number;
  baseline_date?: string;
  last_surveyed?: string;
  survey_count: number;
  active: boolean;
}

export interface HistoricalComparison {
  id: string;
  tree_count_change: number;
  tree_count_change_percent: number;
  health_score_change: number;
  health_trend: 'improving' | 'stable' | 'declining';
  canopy_density_change: number;
  new_diseases: string[];
  resolved_diseases: string[];
  change_summary: string;
  alert_level: 'none' | 'info' | 'warning' | 'critical';
  recommendations: string[];
}
```

#### Step 2: Create Mangrove API Service

**Create: `frontend/src/services/mangroveService.ts`**

```typescript
import axios from 'axios';
import type { MangroveDetection, Area, HistoricalComparison } from '../types/mangrove';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const mangroveService = {
  // Analyze image
  async analyzeImage(file: File, missionId: string, areaId?: string): Promise<MangroveDetection> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    if (areaId) formData.append('area_id', areaId);

    const response = await axios.post(`${API_URL}/mangrove/analyze/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data.detection;
  },

  // Get detections
  async getDetections(areaId?: string, healthStatus?: string): Promise<MangroveDetection[]> {
    const params = new URLSearchParams();
    if (areaId) params.append('area_id', areaId);
    if (healthStatus) params.append('health_status', healthStatus);

    const response = await axios.get(`${API_URL}/mangrove/detections?${params}`);
    return response.data.detections;
  },

  // Create area
  async createArea(area: Partial<Area>): Promise<Area> {
    const formData = new FormData();
    formData.append('name', area.name!);
    if (area.description) formData.append('description', area.description);
    formData.append('center_latitude', area.center_latitude!.toString());
    formData.append('center_longitude', area.center_longitude!.toString());
    if (area.radius_meters) formData.append('radius_meters', area.radius_meters.toString());

    const response = await axios.post(`${API_URL}/mangrove/areas`, formData);
    return response.data.area;
  },

  // Get areas
  async getAreas(): Promise<Area[]> {
    const response = await axios.get(`${API_URL}/mangrove/areas`);
    return response.data.areas;
  },

  // Get area timeline
  async getAreaTimeline(areaId: string): Promise<any> {
    const response = await axios.get(`${API_URL}/mangrove/areas/${areaId}/timeline`);
    return response.data;
  },

  // Get health summary
  async getHealthSummary(): Promise<any> {
    const response = await axios.get(`${API_URL}/mangrove/health/summary`);
    return response.data;
  }
};
```

#### Step 3: Create Basic Mangrove Analyzer Component

**Create: `frontend/src/components/mangrove/MangroveAnalyzer.tsx`**

This is a simplified version - you can enhance it later:

```typescript
import React, { useState } from 'react';
import { mangroveService } from '../../services/mangroveService';
import type { MangroveDetection } from '../../types/mangrove';

const MangroveAnalyzer: React.FC = () => {
  const [detection, setDetection] = useState<MangroveDetection | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    try {
      const result = await mangroveService.analyzeImage(file, 'test-mission-id');
      setDetection(result);
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-white mb-4">Mangrove Analysis</h2>
      
      <input 
        type="file" 
        accept="image/*" 
        onChange={handleFileUpload}
        className="mb-4"
      />

      {isAnalyzing && <p className="text-yellow-400">Analyzing...</p>}

      {detection && (
        <div className="bg-gray-800 p-4 rounded-lg">
          <h3 className="text-xl font-bold text-emerald-400 mb-2">Results</h3>
          <p className="text-white">Tree Count: {detection.tree_count}</p>
          <p className="text-white">Health Score: {detection.health_score.toFixed(1)}/100</p>
          <p className="text-white">Health Status: {detection.health_status}</p>
          <p className="text-white">Canopy Density: {detection.canopy_density.toFixed(1)}%</p>
          <p className="text-white">Diseases: {detection.diseases_detected.length}</p>
        </div>
      )}
    </div>
  );
};

export default MangroveAnalyzer;
```

#### Step 4: Add Mangrove Tab to Main App

**Edit: `frontend/src/App.tsx`**

Add a new tab for Mangrove analysis:

1. Import the component:
```typescript
import MangroveAnalyzer from './components/mangrove/MangroveAnalyzer';
```

2. Add a new view state (e.g., `'MANGROVE'`)

3. Add a button/tab to switch to mangrove view

4. Render the component when the view is selected

---

### Phase 3: Testing (30 minutes)

#### Test Database

```bash
mysql -u your_username -p

USE ecoscan_db;

# Check tables exist
SHOW TABLES LIKE '%mangrove%';
SHOW TABLES LIKE '%area%';

# Should see:
# - areas
# - mangrove_detections
# - mangroove_bounding_boxes
# - disease_records
# - historical_comparisons
```

#### Test Backend API

1. Start backend server
2. Go to http://localhost:5000/api/docs
3. Try the `/api/v1/mangrove/health/summary` endpoint
4. Should return empty data (no detections yet)

#### Test Frontend

1. Start frontend: `npm run dev`
2. Navigate to Mangrove section
3. Upload a mangrove image
4. Verify analysis completes
5. Check results display correctly

---

## 📚 Additional Features to Implement (Optional)

These are nice-to-have features you can add later:

### 1. Historical Comparison Service

**Create: `backend/app/services/comparison_service.py`**

```python
from app.models.mangrove_detection import MangroveDetection
from app.models.historical_comparison import HistoricalComparison

class ComparisonService:
    def compare_detections(self, current: MangroveDetection, previous: MangroveDetection):
        """Compare two detections and create comparison record"""
        comparison = HistoricalComparison(
            current_detection_id=current.id,
            previous_detection_id=previous.id,
            area_id=current.area_id
        )
        
        comparison.calculate_changes(current, previous)
        comparison.generate_alert()
        
        return comparison
```

### 2. MangroveHealthDashboard Component

Create a dashboard with:
- Health score gauge
- Tree count chart
- Disease distribution pie chart
- Timeline of changes

### 3. MangroveComparisonView Component

Create a split-view comparison:
- Side-by-side images
- Before/after metrics
- Change highlights
- Recommendations panel

### 4. Export Reports

Add PDF/CSV export functionality for detections and comparisons.

---

## 📋 Verification Checklist

Before considering implementation complete:

- [ ] Database tables created successfully
- [ ] Backend server starts without errors
- [ ] Mangrove API endpoints visible in `/api/docs`
- [ ] Frontend builds without errors
- [ ] Can upload and analyze mangrove image
- [ ] Detection results display correctly
- [ ] Can create monitoring areas
- [ ] Health metrics calculate correctly
- [ ] Disease detection works
- [ ] Basic reporting functionality

---

## 🚨 Common Issues & Solutions

### Issue: Import errors in backend

**Solution:** Make sure all model files are properly imported in `__init__.py`

### Issue: Database foreign key errors

**Solution:** Run migration in correct order, ensure base tables (users, missions) exist first

### Issue: Frontend TypeScript errors

**Solution:** Check type definitions match backend API responses

### Issue: API authentication errors

**Solution:** Implement or mock authentication for testing

---

## 📞 Next Steps

1. **Run the database migration** (Step 1)
2. **Create the API endpoint file** (Step 2)
3. **Test the backend** (Step 4)
4. **Create frontend types and service** (Phase 2, Steps 1-2)
5. **Create basic analyzer component** (Phase 2, Step 3)
6. **Test end-to-end** (Phase 3)

---

## 📖 Reference Documentation

- **Implementation Plan**: [MANGROVE_IMPLEMENTATION_PLAN.md](./MANGROVE_IMPLEMENTATION_PLAN.md)
- **User Guide**: [MANGROVE_QUICK_START.md](./MANGROVE_QUICK_START.md)
- **Backend Setup**: [backend/HOW_TO_RUN.md](./backend/HOW_TO_RUN.md)
- **Frontend Setup**: [frontend/QUICK_START.md](./frontend/QUICK_START.md)

---

**Good luck with the implementation! 🌳🚀**

If you encounter any issues, refer to the detailed implementation plan or reach out for help.

