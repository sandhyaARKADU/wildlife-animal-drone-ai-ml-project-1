# 🌳 Mangrove Tree Detection & Health Assessment - Quick Start Guide

## 📋 Overview

This guide will help you get started with the **Mangrove Tree Detection, Health Assessment, and Disease Detection** features in EcoScan.

---

## 🎯 What Can You Do?

### Core Capabilities
- ✅ **Detect mangrove trees** from aerial/drone imagery
- ✅ **Assess tree health** with a 0-100 health score
- ✅ **Identify diseases** (fungal, bacterial, pest, environmental)
- ✅ **Compare with historical data** to track changes over time
- ✅ **Monitor specific areas** with baseline tracking
- ✅ **Get alerts** for significant health declines or tree loss
- ✅ **Generate reports** with comprehensive analysis

---

## 🚀 Getting Started

### Step 1: Database Setup

First, run the database migration to create the necessary tables:

```bash
# Navigate to backend directory
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/backend

# Run the migration
mysql -u your_user -p ecoscan_db < database/migrations/001_create_mangrove_tables.sql
```

### Step 2: Start the Backend

```bash
# Activate virtual environment
source venv/bin/activate

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 5000
```

### Step 3: Start the Frontend

```bash
# In a new terminal, navigate to frontend
cd /Users/yuvarajtana/Documents/wildlife-animal-drone-ai-ml-project/frontend

# Install dependencies (if not already done)
npm install

# Start development server
npm run dev
```

### Step 4: Access the Application

Open your browser to: **http://localhost:5173**

---

## 📸 Using Mangrove Analysis

### A. First Time Analysis - Setting Baseline

1. **Upload Mangrove Images/Videos**
   - Click "Local" or "Cloud" upload button
   - Select aerial/drone footage of mangrove forests
   - Images should show clear view of canopy

2. **Define Monitoring Area** (Optional but Recommended)
   - Go to "Areas" section
   - Click "Create New Area"
   - Set area name (e.g., "North Mangrove Zone")
   - Mark center coordinates on map
   - Set radius or draw polygon
   - Click "Save Area"

3. **Run Initial Analysis**
   - Select "Mangrove Analysis" mode
   - Click "Analyze" button
   - System will detect:
     * Tree count
     * Canopy density
     * Health status & score
     * Any visible diseases
     * Environmental conditions

4. **Set as Baseline**
   - After analysis completes
   - Click "Set as Baseline" for the area
   - This becomes the reference point for future comparisons

### B. Follow-up Analysis - Tracking Changes

1. **Upload New Images of Same Area**
   - Preferably from similar angle/altitude
   - Can be weeks, months, or years later

2. **Select Same Area**
   - Choose the previously defined monitoring area
   - Or system will auto-match by GPS coordinates

3. **Run Comparison Analysis**
   - Click "Analyze with Historical Comparison"
   - System will:
     * Analyze current state
     * Compare with baseline/previous detection
     * Calculate changes in tree count, health, diseases
     * Generate alerts if significant changes detected

4. **Review Results**
   - View side-by-side comparison
   - Check health trend (improving/stable/declining)
   - Review new diseases or resolved issues
   - Read AI-generated recommendations

---

## 📊 Understanding Results

### Health Score (0-100)

| Score Range | Status | Description |
|------------|--------|-------------|
| 80-100 | **Healthy** | Vibrant green canopy, minimal disease, good density |
| 60-79 | **Stressed** | Some yellowing, minor defoliation, early stress signs |
| 30-59 | **Declining** | Significant yellowing/browning, disease present, thinning canopy |
| 0-29 | **Dead/Critical** | Mostly dead trees, severe disease, major defoliation |

### Health Status Indicators

**Leaf Color Distribution:**
- **Green %**: Healthy foliage
- **Yellow %**: Stressed or nutrient deficient
- **Brown %**: Dead or severely damaged

**Defoliation %:**
- **0-10%**: Normal
- **10-30%**: Moderate concern
- **30%+**: Severe issue

**Canopy Density:**
- **70-100%**: Dense, healthy forest
- **40-70%**: Moderate coverage
- **Below 40%**: Sparse, degraded forest

### Disease Types

1. **Fungal** - Leaf spot disease, blight, mold
2. **Bacterial** - Cankers, wilts
3. **Pest** - Insect damage, caterpillars, beetles
4. **Environmental** - Salt stress, drought, nutrient deficiency

### Alert Levels

- 🔴 **Critical**: >30% tree loss or >20 point health decline
- 🟠 **Warning**: 15-30% tree loss or 10-20 point health decline
- 🔵 **Info**: Minor changes or improvements
- ⚪ **None**: No significant changes

---

## 🗺️ Area-Based Monitoring

### Why Use Areas?

- **Organized Tracking**: Group detections by geographic zone
- **Automatic Comparison**: System auto-compares within same area
- **Baseline Management**: Set and track against baseline values
- **Targeted Alerts**: Get notifications for specific zones

### Creating an Area

```
1. Go to "Mangrove" → "Areas"
2. Click "+ New Area"
3. Fill in:
   - Name: "Zone A - River Delta"
   - Description: "Primary conservation area"
   - Center Coordinates: (from map or GPS)
   - Radius: 500 meters
4. Optional: Draw custom polygon for irregular shapes
5. Save
```

### Setting Baseline

```
1. Analyze your first set of images for the area
2. Review results
3. Click "Set as Baseline" button
4. Baseline values saved:
   - Tree count
   - Health score
   - Canopy density
   - Date of baseline
```

---

## 📈 Viewing Historical Trends

### Timeline View

1. Select an area
2. Click "View Timeline"
3. See chronological progression:
   - Health score over time (line graph)
   - Tree count changes (bar chart)
   - Disease occurrences (timeline markers)

### Comparison View

1. Select two detections to compare
2. Click "Compare"
3. View side-by-side:
   - Before/After images
   - Metrics comparison table
   - Change highlights with bounding boxes
   - AI-generated change summary

---

## 🔔 Alerts & Notifications

### Automatic Alerts

System generates alerts when:
- Tree count drops by >15%
- Health score declines by >10 points
- New diseases detected
- Severe disease progression
- Significant environmental changes

### Managing Alerts

```
1. Go to "Mangrove" → "Alerts"
2. Filter by:
   - Alert level (Critical, Warning, Info)
   - Date range
   - Specific area
3. Click alert to view details
4. Mark as "Reviewed" or "Action Taken"
```

---

## 📄 Exporting Reports

### Generate PDF Report

```
1. Go to detection or comparison result
2. Click "Export Report"
3. Select format:
   - PDF (Comprehensive report with images)
   - CSV (Data only, for analysis)
   - JSON (Raw data for integration)
4. Report includes:
   - Summary metrics
   - Health assessment
   - Disease details
   - Historical comparison (if applicable)
   - Recommendations
   - Maps and bounding box visualizations
```

---

## 💡 Best Practices

### For Accurate Analysis

1. **Image Quality**
   - Use high-resolution images (1920x1080 minimum)
   - Clear weather conditions (no heavy fog/clouds)
   - Consistent time of day (avoid harsh shadows)
   - Similar altitude across surveys (±20%)

2. **Survey Timing**
   - Regular intervals (monthly, quarterly, annually)
   - Same season for comparable results
   - After significant events (storms, restoration projects)

3. **Area Definition**
   - Use GPS-enabled cameras for precise matching
   - Define areas that align with management units
   - Keep areas to manageable size (0.5-2 km²)

4. **Baseline Selection**
   - Choose a comprehensive initial survey
   - Good visibility and coverage
   - Representative of normal conditions

### For Effective Monitoring

1. **Establish Baseline Early**
   - Before starting conservation work
   - During "healthy" season
   - Multiple baseline images preferred

2. **Consistent Methodology**
   - Same drone/camera if possible
   - Similar flight patterns
   - Overlapping coverage areas

3. **Document Context**
   - Note weather conditions
   - Record any recent events (storms, restoration)
   - Add notes about observed changes

4. **Act on Alerts**
   - Investigate critical alerts within 24 hours
   - Plan field verification for warnings
   - Document actions taken

---

## 🔧 API Usage (For Developers)

### Analyze Mangrove Image

```bash
curl -X POST http://localhost:5000/api/v1/mangrove/analyze/image \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@mangrove_image.jpg" \
  -F "area_id=zone-a-123" \
  -F "mission_id=mission-456"
```

### Compare with Historical

```bash
curl -X POST http://localhost:5000/api/v1/mangrove/analyze/compare \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "current_image=@mangrove_2025.jpg" \
  -F "historical_image=@mangrove_2024.jpg" \
  -F "area_id=zone-a-123"
```

### Get Area Timeline

```bash
curl -X GET http://localhost:5000/api/v1/mangrove/areas/zone-a-123/timeline \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🐛 Troubleshooting

### Issue: "No trees detected"

**Solutions:**
- Ensure image shows mangrove forest (not ocean/buildings)
- Check image quality and resolution
- Try adjusting sensitivity to "High" in settings
- Verify it's a top-down or oblique aerial view

### Issue: "Health score seems inaccurate"

**Solutions:**
- Check if image is clear (no blur/fog)
- Ensure adequate lighting (not overexposed/underexposed)
- Verify canopy is visible (not just water/ground)
- Try multiple images of same area for validation

### Issue: "Comparison not working"

**Solutions:**
- Ensure both images are from same/overlapping area
- Check GPS coordinates are within area bounds
- Verify time interval between images (system needs baseline first)
- Try manual comparison mode

### Issue: "Too many false disease detections"

**Solutions:**
- Increase minimum confidence threshold (Settings → 0.6+)
- Use "Low" sensitivity mode
- Verify with field observations
- Review disease types (might be environmental stress vs. actual disease)

---

## 📞 Support & Resources

### Documentation
- **Full Implementation Plan**: [MANGROVE_IMPLEMENTATION_PLAN.md](./MANGROVE_IMPLEMENTATION_PLAN.md)
- **API Documentation**: http://localhost:5000/api/docs
- **System Architecture**: [docs/SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md)

### Sample Data
- **Healthy Mangroves**: `sample_data/healthy_mangrove.jpg`
- **Diseased Mangroves**: `sample_data/diseased_mangrove.jpg`
- **Time Series**: `sample_data/mangrove_2023.jpg`, `mangrove_2024.jpg`, `mangrove_2025.jpg`

### Common Use Cases
1. **Conservation Monitoring**: Track restoration project success
2. **Disease Management**: Early detection of disease outbreaks
3. **Climate Impact**: Monitor sea-level rise and storm damage
4. **Legal Compliance**: Document mangrove coverage for regulations
5. **Research**: Long-term ecological studies

---

## 🎓 Example Workflow

### Scenario: Monthly Conservation Area Monitoring

**Initial Setup (Month 1):**
```
1. Define area "Conservation Zone Alpha"
2. Upload drone footage from initial survey
3. Run analysis → Get baseline: 450 trees, health score 85
4. Set as baseline
5. Schedule monthly surveys
```

**Monthly Check (Month 2-12):**
```
1. Upload new footage
2. System auto-detects same area (GPS match)
3. Run comparison analysis
4. Review:
   - Tree count: 455 (+5, +1.1%) ✅
   - Health score: 83 (-2, stable)
   - New diseases: None
   - Alert level: Info
5. Export monthly report
6. Archive for records
```

**Incident Response (Month 7):**
```
After storm:
1. Upload post-storm footage
2. Analysis shows:
   - Tree count: 425 (-25, -5.6%)
   - Health score: 75 (-10, declining)
   - Storm damage: Moderate
   - Alert level: WARNING 🟠
3. Actions:
   - Field team dispatched
   - Assess damage extent
   - Plan replanting if needed
   - Document recovery in system
```

---

## ✅ Next Steps

1. ✅ Set up database tables (run migration)
2. ✅ Upload first set of mangrove images
3. ✅ Define your monitoring areas
4. ✅ Run baseline analysis
5. ✅ Schedule regular surveys
6. ✅ Enable alert notifications
7. ✅ Plan response protocols

---

**Ready to monitor your mangrove forests! 🌳🔍**

For questions or issues, refer to the main [README.md](./README.md) or open an issue on GitHub.

