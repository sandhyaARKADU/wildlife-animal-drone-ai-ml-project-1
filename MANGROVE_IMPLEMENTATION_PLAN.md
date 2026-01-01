# 🌳 Mangrove Tree Detection & Health Assessment Implementation Plan

## 📋 Overview

This document outlines the implementation plan to extend the EcoScan system for **Mangrove Tree Detection, Health Assessment, Disease Detection, and Historical Comparison**.

---

## 🎯 Requirements

### Core Features
1. **Mangrove Tree Detection** - Identify and count mangrove trees in images/videos
2. **Health Assessment** - Evaluate tree health (healthy, stressed, declining, dead)
3. **Disease Detection** - Identify common mangrove diseases and pests
4. **Historical Comparison** - Compare current state with previous captures of same area
5. **Change Tracking** - Monitor changes over time (deforestation, recovery, disease spread)
6. **Area-based Analysis** - Group detections by geographic area/zone

### Health Indicators to Monitor
- **Canopy Density** - Leaf coverage and thickness
- **Leaf Color** - Green (healthy), yellow/brown (stressed/diseased)
- **Defoliation** - Leaf loss percentage
- **Growth Patterns** - Irregular growth, stunted trees
- **Disease Signs** - Spots, discoloration, wilting, dead branches
- **Environmental Stress** - Salinity damage, erosion, flooding impact

### Common Mangrove Diseases to Detect
1. **Leaf Spot Disease** - Fungal infection with dark spots
2. **Root Rot** - Waterlogging and pathogen damage
3. **Insect Infestation** - Caterpillars, beetles, scale insects
4. **Nutrient Deficiency** - Yellowing, stunted growth
5. **Salt Stress** - Brown tips, leaf burn
6. **Mechanical Damage** - Storm damage, human impact

---

## 🏗️ Architecture Changes

### 1. New Database Models

#### MangroveDetection Model
```python
class MangroveDetection(Base):
    """Mangrove tree detection with health assessment"""
    __tablename__ = 'mangrove_detections'
    
    id = String(36), primary_key
    mission_id = ForeignKey('missions.id')
    area_id = ForeignKey('areas.id')  # NEW: Geographic area
    
    # Detection Details
    tree_count = Integer
    canopy_density = Float  # 0-100%
    confidence = Float
    
    # Health Assessment
    health_status = Enum('healthy', 'stressed', 'declining', 'dead')
    health_score = Float  # 0-100
    
    # Disease Detection
    diseases_detected = JSON  # List of detected diseases
    disease_severity = Enum('none', 'mild', 'moderate', 'severe')
    
    # Environmental Assessment
    leaf_color_distribution = JSON  # {green: %, yellow: %, brown: %}
    defoliation_percentage = Float
    
    # Metadata
    timestamp = DateTime
    frame_number = Integer
    source_file = String
    thumbnail_path = String
    
    # Relationships
    bounding_boxes = relationship('MangrooveBoundingBox')
    historical_comparison = relationship('HistoricalComparison')
```

#### Area Model (NEW)
```python
class Area(Base):
    """Geographic areas for grouping detections"""
    __tablename__ = 'areas'
    
    id = String(36), primary_key
    name = String  # e.g., "Zone A", "North Sector"
    description = Text
    
    # Geographic Bounds
    center_latitude = Float
    center_longitude = Float
    radius_meters = Float
    polygon_coordinates = JSON  # GeoJSON polygon
    
    # Baseline Data
    baseline_tree_count = Integer
    baseline_health_score = Float
    baseline_date = DateTime
    
    # Tracking
    created_at = DateTime
    last_surveyed = DateTime
    survey_count = Integer
```

#### HistoricalComparison Model (NEW)
```python
class HistoricalComparison(Base):
    """Comparison between current and historical detections"""
    __tablename__ = 'historical_comparisons'
    
    id = String(36), primary_key
    current_detection_id = ForeignKey('mangrove_detections.id')
    previous_detection_id = ForeignKey('mangrove_detections.id')
    area_id = ForeignKey('areas.id')
    
    # Changes Detected
    tree_count_change = Integer  # +/- count
    tree_count_change_percent = Float
    
    health_score_change = Float  # +/- score
    health_trend = Enum('improving', 'stable', 'declining')
    
    canopy_density_change = Float
    defoliation_change = Float
    
    # Disease Changes
    new_diseases = JSON  # Diseases not present before
    resolved_diseases = JSON  # Diseases no longer detected
    
    # Analysis
    change_summary = Text  # AI-generated summary
    alert_level = Enum('none', 'info', 'warning', 'critical')
    
    # Metadata
    comparison_date = DateTime
    time_interval_days = Integer
```

#### DiseaseRecord Model (NEW)
```python
class DiseaseRecord(Base):
    """Individual disease detection record"""
    __tablename__ = 'disease_records'
    
    id = String(36), primary_key
    detection_id = ForeignKey('mangrove_detections.id')
    
    disease_name = String
    disease_type = Enum('fungal', 'bacterial', 'pest', 'environmental', 'unknown')
    severity = Enum('mild', 'moderate', 'severe')
    confidence = Float
    
    affected_area_percentage = Float
    symptoms_detected = JSON  # List of visible symptoms
    
    bounding_boxes = relationship('MangrooveBoundingBox')
    treatment_recommended = Text
    
    detected_at = DateTime
```

### 2. Enhanced AI Service

#### New MangroveAIService
```python
class MangroveAIService(AIService):
    """Specialized AI service for mangrove analysis"""
    
    def analyze_mangrove_image(self, image_data: bytes, options: AnalysisOptions):
        """
        Analyze mangrove forest health and detect diseases
        """
        pass
    
    def compare_with_historical(self, current_image: bytes, historical_images: List[bytes], area_id: str):
        """
        Compare current state with historical data
        """
        pass
    
    def assess_tree_health(self, image_data: bytes):
        """
        Detailed health assessment of mangrove trees
        """
        pass
    
    def detect_diseases(self, image_data: bytes):
        """
        Detect and classify mangrove diseases
        """
        pass
    
    def calculate_health_score(self, detection_result: dict) -> float:
        """
        Calculate overall health score 0-100
        """
        pass
```

### 3. New API Endpoints

#### Mangrove Analysis Endpoints
```
POST   /api/v1/mangrove/analyze/image         - Analyze single image
POST   /api/v1/mangrove/analyze/video         - Analyze video
POST   /api/v1/mangrove/analyze/batch         - Batch process multiple files
POST   /api/v1/mangrove/analyze/compare       - Compare with historical data

GET    /api/v1/mangrove/detections            - List detections with filters
GET    /api/v1/mangrove/detections/{id}       - Get detection details
GET    /api/v1/mangrove/detections/{id}/history - Get historical comparisons

GET    /api/v1/mangrove/areas                 - List monitored areas
POST   /api/v1/mangrove/areas                 - Create area
GET    /api/v1/mangrove/areas/{id}            - Get area details
GET    /api/v1/mangrove/areas/{id}/timeline   - Get area health timeline
GET    /api/v1/mangrove/areas/{id}/comparison - Compare area over time

GET    /api/v1/mangrove/diseases              - List detected diseases
GET    /api/v1/mangrove/diseases/{id}         - Get disease details
GET    /api/v1/mangrove/diseases/types        - Get disease type statistics

GET    /api/v1/mangrove/health/summary        - Overall health summary
GET    /api/v1/mangrove/health/trends         - Health trends over time
GET    /api/v1/mangrove/health/alerts         - Health alerts and warnings

POST   /api/v1/mangrove/baseline/set          - Set baseline for area
GET    /api/v1/mangrove/baseline/compare      - Compare current vs baseline
```

### 4. Frontend Components

#### New Components to Create
```
MangroveAnalyzer.tsx        - Main analysis interface
MangroveHealthDashboard.tsx - Health metrics dashboard
MangroveComparisonView.tsx  - Historical comparison viewer
MangroveMapView.tsx         - Area-based map visualization
MangroveTimelineView.tsx    - Timeline of changes
MangroveAlertPanel.tsx      - Disease and health alerts
MangroveReportExport.tsx    - Generate PDF/CSV reports
```

---

## 🚀 Implementation Steps

### Phase 1: Database Schema (Week 1)
1. ✅ Create migration files for new tables
2. ✅ Add MangroveDetection model
3. ✅ Add Area model
4. ✅ Add HistoricalComparison model
5. ✅ Add DiseaseRecord model
6. ✅ Run migrations

### Phase 2: AI Service Enhancement (Week 2-3)
1. ✅ Extend AI prompts for mangrove-specific detection
2. ✅ Create health assessment algorithm
3. ✅ Implement disease detection logic
4. ✅ Build historical comparison system
5. ✅ Add change detection algorithms
6. ✅ Test with sample mangrove images

### Phase 3: Backend API (Week 3-4)
1. ✅ Create mangrove API routes
2. ✅ Implement CRUD operations for areas
3. ✅ Build historical comparison endpoints
4. ✅ Add health metrics calculations
5. ✅ Create disease tracking endpoints
6. ✅ Add export functionality (CSV, JSON, PDF)

### Phase 4: Frontend UI (Week 4-5)
1. ✅ Create MangroveAnalyzer component
2. ✅ Build health dashboard with charts
3. ✅ Implement comparison viewer
4. ✅ Add area-based map visualization
5. ✅ Create timeline view
6. ✅ Add alert notifications
7. ✅ Implement report generation

### Phase 5: Testing & Refinement (Week 6)
1. ✅ Test with real mangrove footage
2. ✅ Validate health assessment accuracy
3. ✅ Test historical comparison logic
4. ✅ Optimize AI prompts based on results
5. ✅ User acceptance testing
6. ✅ Documentation

---

## 🤖 AI Prompt Design

### Mangrove Detection Prompt
```text
Analyze this aerial/drone image of a mangrove forest and provide:

1. Tree Count: Total number of visible mangrove trees
2. Canopy Density: Percentage of area covered by canopy (0-100%)
3. Health Assessment:
   - Overall health status: healthy, stressed, declining, or dead
   - Health score: 0-100 (100 = perfect health)
   - Leaf color distribution: % green, % yellow, % brown
   - Defoliation: % of trees with significant leaf loss

4. Disease Detection:
   - List any visible diseases or stress indicators
   - Severity: mild, moderate, severe
   - Symptoms: spots, discoloration, wilting, dead branches, etc.
   - Affected area: % of forest showing symptoms

5. Environmental Observations:
   - Water levels (flooded, normal, dry)
   - Human impact (logging, development, pollution)
   - Storm damage or mechanical damage
   - Invasive species presence

6. Bounding Boxes:
   - Individual tree locations (for healthy trees)
   - Diseased area boundaries
   - Dead tree locations

Return structured JSON with confidence scores for each assessment.
```

### Historical Comparison Prompt
```text
Compare these two images of the same mangrove area taken at different times:

Image 1: [Earlier date]
Image 2: [Current date]

Analyze and report:

1. Tree Count Changes:
   - Previous count vs current count
   - Net gain/loss
   - Percentage change

2. Health Changes:
   - Previous health score vs current
   - Areas of improvement
   - Areas of decline
   - New dead zones

3. Disease Progression:
   - New diseases detected
   - Diseases that resolved
   - Disease spread area

4. Environmental Changes:
   - Canopy density change
   - Water level changes
   - New human impact
   - Recovery areas

5. Change Summary:
   - Overall trend: improving, stable, or declining
   - Alert level: none, info, warning, critical
   - Recommended actions

Return detailed comparison with confidence scores.
```

### Disease Identification Prompt
```text
Examine this close-up image of mangrove trees for disease identification:

Identify:
1. Disease Type:
   - Fungal (leaf spots, blight)
   - Bacterial (cankers, wilts)
   - Pest damage (insects, crustaceans)
   - Environmental stress (salt, drought, nutrient)

2. Symptoms Present:
   - Leaf discoloration
   - Spots or lesions
   - Wilting
   - Dead branches
   - Bark damage
   - Root exposure

3. Severity Assessment:
   - Mild: <10% affected
   - Moderate: 10-30% affected
   - Severe: >30% affected

4. Recommended Treatment:
   - Immediate actions
   - Long-term management
   - Prevention strategies

Return structured disease diagnosis with confidence scores.
```

---

## 📊 Health Scoring Algorithm

### Health Score Calculation (0-100)
```python
def calculate_health_score(detection: dict) -> float:
    """
    Calculate overall health score based on multiple factors
    """
    score = 100.0
    
    # Leaf color (40% weight)
    green_percent = detection.get('leaf_color_distribution', {}).get('green', 0)
    yellow_percent = detection.get('leaf_color_distribution', {}).get('yellow', 0)
    brown_percent = detection.get('leaf_color_distribution', {}).get('brown', 0)
    
    color_score = (green_percent * 1.0) + (yellow_percent * 0.5) + (brown_percent * 0.0)
    score -= (100 - color_score) * 0.4
    
    # Defoliation (30% weight)
    defoliation = detection.get('defoliation_percentage', 0)
    score -= defoliation * 0.3
    
    # Disease presence (20% weight)
    diseases = detection.get('diseases_detected', [])
    if diseases:
        disease_impact = len(diseases) * 5  # Each disease -5 points
        score -= min(disease_impact, 20)
    
    # Canopy density (10% weight)
    canopy_density = detection.get('canopy_density', 100)
    if canopy_density < 50:
        score -= (50 - canopy_density) * 0.2
    
    return max(0, min(100, score))

def categorize_health(score: float) -> str:
    """Categorize health based on score"""
    if score >= 80:
        return 'healthy'
    elif score >= 60:
        return 'stressed'
    elif score >= 30:
        return 'declining'
    else:
        return 'dead'
```

---

## 🗺️ Area-Based Comparison Strategy

### 1. Area Definition
- Users define geographic areas/zones to monitor
- Each area has GPS bounds (polygon or circle)
- Set baseline values for comparison

### 2. Matching Algorithm
```python
def find_area_for_detection(latitude: float, longitude: float) -> Optional[Area]:
    """
    Find which area a detection belongs to
    """
    # Check if point is within area polygon/circle
    # Return matching area or None
    pass

def find_historical_detections(area_id: str, days_back: int = 30) -> List[Detection]:
    """
    Find previous detections in the same area
    """
    # Query detections within time range
    # Return ordered by date
    pass

def calculate_changes(current: Detection, previous: Detection) -> HistoricalComparison:
    """
    Calculate changes between two detections
    """
    # Compare tree counts
    # Compare health scores
    # Compare diseases
    # Generate summary
    pass
```

### 3. Alert System
```python
def generate_alerts(comparison: HistoricalComparison) -> List[Alert]:
    """
    Generate alerts based on changes
    """
    alerts = []
    
    # Tree loss alert
    if comparison.tree_count_change_percent < -20:
        alerts.append({
            'level': 'critical',
            'type': 'tree_loss',
            'message': f'Significant tree loss: {abs(comparison.tree_count_change_percent)}%'
        })
    
    # Health decline alert
    if comparison.health_score_change < -15:
        alerts.append({
            'level': 'warning',
            'type': 'health_decline',
            'message': f'Health score decreased by {abs(comparison.health_score_change)} points'
        })
    
    # New disease alert
    if comparison.new_diseases:
        alerts.append({
            'level': 'warning',
            'type': 'disease_detected',
            'message': f'New diseases detected: {", ".join(comparison.new_diseases)}'
        })
    
    return alerts
```

---

## 📁 File Structure

```
backend/
├── app/
│   ├── models/
│   │   ├── mangrove_detection.py  # NEW
│   │   ├── area.py                # NEW
│   │   ├── historical_comparison.py  # NEW
│   │   └── disease_record.py      # NEW
│   ├── api/
│   │   └── mangrove.py            # NEW - All mangrove endpoints
│   ├── services/
│   │   ├── mangrove_ai_service.py  # NEW - Mangrove AI analysis
│   │   ├── comparison_service.py   # NEW - Historical comparison
│   │   └── health_scoring_service.py  # NEW - Health calculations
│   └── utils/
│       ├── area_matcher.py        # NEW - Area matching logic
│       └── alert_generator.py     # NEW - Alert system
│
frontend/src/
├── components/
│   ├── mangrove/
│   │   ├── MangroveAnalyzer.tsx        # NEW
│   │   ├── MangroveHealthDashboard.tsx # NEW
│   │   ├── MangroveComparisonView.tsx  # NEW
│   │   ├── MangroveMapView.tsx         # NEW
│   │   ├── MangroveTimelineView.tsx    # NEW
│   │   └── MangroveAlertPanel.tsx      # NEW
│   └── shared/
│       └── HealthScoreGauge.tsx        # NEW - Health score visualization
├── services/
│   └── mangroveService.ts              # NEW - API client
└── types/
    └── mangrove.ts                     # NEW - TypeScript types

database/
└── migrations/
    ├── 001_create_mangrove_tables.sql  # NEW
    └── 002_add_area_support.sql        # NEW
```

---

## 🧪 Testing Strategy

### 1. Sample Data Required
- ✅ Healthy mangrove forest images
- ✅ Diseased mangrove images (various diseases)
- ✅ Time-series images of same area
- ✅ Different mangrove species
- ✅ Various environmental conditions

### 2. Test Cases
1. **Detection Accuracy**
   - Tree count accuracy (±5%)
   - Health classification accuracy (±10%)
   - Disease identification accuracy

2. **Historical Comparison**
   - Change detection accuracy
   - Alert threshold validation
   - False positive rate

3. **Performance**
   - Image processing time (<5s per image)
   - Video processing time
   - Batch processing throughput

### 3. Validation Metrics
- Precision and recall for tree detection
- Health score correlation with ground truth
- Disease identification accuracy
- User satisfaction scores

---

## 📈 Success Criteria

### MVP (Minimum Viable Product)
- ✅ Detect mangrove trees in images/videos
- ✅ Assess basic health (healthy/unhealthy)
- ✅ Detect obvious diseases
- ✅ Compare two images manually
- ✅ Generate simple reports

### Full Product
- ✅ Accurate tree counting (>90% accuracy)
- ✅ Detailed health assessment (5-point scale)
- ✅ Identify 5+ common diseases
- ✅ Automatic historical comparison
- ✅ Area-based tracking
- ✅ Timeline visualization
- ✅ Alert system
- ✅ Export reports (PDF, CSV)

---

## 🔧 Configuration

### Environment Variables (Add to .env)
```env
# Mangrove Analysis Settings
MANGROVE_MODE_ENABLED=true
MANGROVE_HEALTH_THRESHOLD=60
MANGROVE_ALERT_EMAIL=alerts@example.com

# Historical Comparison
HISTORICAL_COMPARISON_DAYS=30
AUTO_COMPARE_ENABLED=true

# Area Management
DEFAULT_AREA_RADIUS_METERS=1000
MAX_AREAS_PER_USER=50
```

### AI Model Configuration
```python
# config.py
MANGROVE_AI_CONFIG = {
    'model': 'gemini-2.0-flash-exp',
    'temperature': 0.3,  # Lower for more consistent results
    'max_tokens': 4096,
    'health_threshold': 60,
    'disease_confidence_threshold': 0.4
}
```

---

## 📚 Documentation to Create

1. **User Guide** - How to use mangrove analysis features
2. **API Documentation** - Complete endpoint reference
3. **Health Assessment Guide** - Understanding health scores
4. **Disease Identification Guide** - Common mangrove diseases
5. **Best Practices** - Tips for accurate analysis

---

## 🚀 Quick Start After Implementation

### For Users
```bash
# 1. Upload mangrove drone footage
# 2. Select "Mangrove Analysis" mode
# 3. Define area boundaries on map
# 4. Set baseline values (first survey)
# 5. Process images/videos
# 6. Review health dashboard
# 7. Check historical comparisons
# 8. Export reports
```

### For Developers
```bash
# 1. Run database migrations
alembic upgrade head

# 2. Start backend
cd backend
uvicorn app.main:app --reload

# 3. Start frontend
cd frontend
npm run dev

# 4. Test mangrove endpoint
curl -X POST http://localhost:5000/api/v1/mangrove/analyze/image \
  -F "file=@mangrove_image.jpg" \
  -F "area_id=zone-a"
```

---

## 📞 Next Steps

1. **Review this plan** with stakeholders
2. **Gather sample mangrove data** for testing
3. **Set up development environment**
4. **Begin Phase 1 implementation**
5. **Schedule weekly progress reviews**

---

**Ready to implement? Let's transform EcoScan into a powerful mangrove monitoring system! 🌳📊**

