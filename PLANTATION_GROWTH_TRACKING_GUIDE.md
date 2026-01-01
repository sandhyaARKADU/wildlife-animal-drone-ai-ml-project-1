# 🌱 Mangrove Plantation Growth Tracking - Complete Guide

## 📋 Overview

This guide explains how to use the EcoScan system to **track mangrove plantation growth over time** with regular monitoring intervals (2 weeks, monthly, quarterly).

Perfect for:
- 🌳 Restoration projects
- 🌱 Reforestation programs
- 📊 Research studies
- 💚 Conservation initiatives
- 📈 Progress reporting to donors/stakeholders

---

## 🎯 What You Can Track

### Growth Measurements
- ✅ **Tree Height** - Average, min, max (in cm)
- ✅ **Canopy Diameter** - Crown spread (in cm)
- ✅ **Stem Diameter** - Trunk thickness at base (in mm)
- ✅ **Growth Rate** - cm/day and cm/month
- ✅ **Growth Uniformity** - How evenly trees are growing

### Survival Analysis
- ✅ **Survival Count** - Number of living trees
- ✅ **Survival Rate** - Percentage alive
- ✅ **Mortality Count** - Trees lost
- ✅ **Mortality Rate** - Percentage lost

### Health Assessment
- ✅ **Health Score** - 0-100 overall health
- ✅ **Health Status** - Excellent, good, fair, poor
- ✅ **Leaf Color** - Vibrant, normal, pale, discolored
- ✅ **New Growth** - Presence of new leaves/shoots
- ✅ **Stress Indicators** - Signs of problems

### Environmental Conditions
- ✅ **Water Level** - Flooded, moist, normal, dry
- ✅ **Soil Condition** - Erosion, compaction, quality
- ✅ **Pest Presence** - Insect damage
- ✅ **Disease Detection** - Disease signs

---

## 🚀 Quick Start Workflow

### Step 1: Create Plantation Project (Day 1 - Planting Day)

```
1. Go to "Plantation Projects"
2. Click "+ New Project"
3. Fill in details:
   ├─ Project Name: "North Delta Restoration 2025"
   ├─ Area: Select monitoring area
   ├─ Plantation Date: 2025-01-15
   ├─ Species Planted: ["Rhizophora mucronata", "Avicennia marina"]
   ├─ Total Saplings: 1000
   ├─ Initial Height: 25 cm (average sapling height)
   ├─ Planting Area: 2000 sqm
   ├─ Monitoring Frequency: "Biweekly" (or monthly)
   ├─ Target Survival Rate: 75%
   └─ Target Height: 150 cm (at 2 years)
4. Save Project
```

**Result:** Project created, next monitoring date auto-calculated (e.g., Jan 29 for biweekly)

### Step 2: First Monitoring (2 Weeks Later)

```
1. Upload drone/aerial image of plantation
2. Select Project: "North Delta Restoration 2025"
3. Click "Analyze Growth"
4. System will:
   ├─ Count surviving saplings
   ├─ Measure average height
   ├─ Assess health
   ├─ Detect any issues
   └─ Generate recommendations
5. Review Results:
   ├─ Surviving Trees: 985/1000 (98.5%)
   ├─ Average Height: 28 cm (+3cm growth)
   ├─ Growth Rate: 0.21 cm/day
   ├─ Health Score: 88/100 (Good)
   ├─ Issues: Minor pest activity detected
   └─ Recommendations: Monitor pest levels, continue current care
6. Save Growth Record
```

### Step 3: Regular Monitoring (Every 2 Weeks or Monthly)

```
Repeat Step 2 at each interval:
- Week 4: Second monitoring
- Week 6: Third monitoring
- Week 8: Fourth monitoring
- ...and so on

System automatically:
├─ Calculates growth since last monitoring
├─ Updates project statistics
├─ Tracks survival trends
├─ Generates progress reports
└─ Alerts if issues detected
```

### Step 4: View Progress & Reports

```
1. Go to Project Dashboard
2. View:
   ├─ Growth Timeline (chart)
   ├─ Survival Trend (chart)
   ├─ Health Trend (chart)
   ├─ All Monitoring Records (table)
   ├─ Project Completion: 45%
   └─ Estimated Completion: 18 months
3. Export:
   ├─ PDF Report (comprehensive)
   ├─ CSV Data (for analysis)
   └─ Charts (for presentations)
```

---

## 📊 Detailed Workflow

### Phase 1: Project Setup

#### A. Define Monitoring Area

Before creating a plantation project, define the geographic area:

```
1. Go to "Areas" → "+ New Area"
2. Set:
   ├─ Name: "Restoration Zone A"
   ├─ Center GPS: (lat, lng)
   ├─ Radius: 200 meters
   └─ Description: "Coastal restoration project"
3. Save Area
```

**Why?** This helps organize multiple projects and ensures images are matched to correct plantations.

#### B. Create Plantation Project

```json
{
  "name": "Coastal Restoration Phase 1",
  "description": "Restoration of degraded coastal area",
  "project_type": "restoration",
  "area_id": "area-zone-a-123",
  
  "plantation_date": "2025-01-15",
  "species_planted": [
    "Rhizophora mucronata",
    "Avicennia marina",
    "Sonneratia alba"
  ],
  "total_saplings_planted": 1500,
  "planting_density_per_sqm": 0.75,
  "planting_area_sqm": 2000,
  
  "initial_average_height_cm": 25,
  "initial_survival_rate": 100,
  
  "monitoring_frequency": "biweekly",
  "target_survival_rate": 75,
  "target_height_cm": 150,
  "target_completion_months": 24,
  
  "funding_source": "Environmental NGO Grant",
  "project_partners": ["Local Community", "University Research Team"]
}
```

#### C. Set Monitoring Schedule

**Frequency Options:**
- **Weekly** (7 days) - For intensive monitoring or research
- **Biweekly** (14 days) - Recommended for first 3 months
- **Monthly** (30 days) - Standard for established plantations
- **Quarterly** (90 days) - For mature plantations

**Best Practice:**
- First 3 months: Biweekly (critical establishment period)
- Months 4-12: Monthly
- After 1 year: Quarterly

---

### Phase 2: Growth Monitoring

#### A. Capture Images

**Image Requirements:**
- ✅ Taken from consistent altitude (30-50 meters)
- ✅ Overhead or slight angle (30-45 degrees)
- ✅ Good lighting (avoid harsh shadows)
- ✅ Clear weather (no heavy fog/rain)
- ✅ Cover entire plantation area
- ✅ High resolution (1920x1080 minimum)

**Image Tips:**
```
Good Image:
├─ Consistent height and angle
├─ Even lighting
├─ All saplings visible
├─ Clear focus
└─ Minimal shadows

Bad Image:
├─ Too high (trees too small)
├─ Too angled (perspective distortion)
├─ Harsh shadows (can't see trees)
├─ Blurry (measurement errors)
└─ Partial coverage (incomplete data)
```

#### B. Run Growth Analysis

```python
# Via API (example)
POST /api/v1/plantation/analyze-growth

{
  "project_id": "project-123",
  "image": <file>,
  "monitoring_date": "2025-01-29",
  "recorded_by": "Field Team A"
}
```

**System Processing:**
1. Identifies individual saplings
2. Measures heights (using scale reference)
3. Counts surviving vs. dead trees
4. Assesses health and color
5. Detects issues (pests, disease, stress)
6. Compares with previous monitoring
7. Calculates growth rates
8. Generates recommendations

**Analysis Output:**
```json
{
  "monitoring_round": 1,
  "days_since_plantation": 14,
  
  "survival": {
    "surviving_trees": 1485,
    "survival_rate": 99.0,
    "mortality_count": 15,
    "mortality_rate": 1.0
  },
  
  "measurements": {
    "average_height_cm": 28.5,
    "min_height_cm": 22.0,
    "max_height_cm": 35.0,
    "average_canopy_diameter_cm": 12.0,
    "average_stem_diameter_mm": 8.5
  },
  
  "growth_since_last": {
    "height_growth_cm": 3.5,
    "growth_rate_cm_per_day": 0.25,
    "growth_uniformity": "uniform"
  },
  
  "health": {
    "health_score": 88,
    "health_status": "good",
    "leaf_color_quality": "vibrant",
    "new_growth_present": true,
    "stress_indicators": []
  },
  
  "environment": {
    "weather_condition": "sunny",
    "water_level": "moist",
    "soil_condition": "good",
    "pest_presence": false,
    "disease_presence": false
  },
  
  "issues_detected": [],
  "observations": "Strong initial growth, uniform development across plantation. No significant issues detected.",
  "recommendations": [
    "Continue current watering schedule",
    "Monitor for pest activity as temperatures rise",
    "Next monitoring in 14 days"
  ]
}
```

---

### Phase 3: Progress Tracking

#### A. View Timeline

**Growth Timeline Chart:**
```
Height (cm)
   |
150|                                    Target --------
   |                              
100|                        •
   |                   •        
 50|            •   
   |      •  
 25|  •
   |_______________________________________________
     0   2w  1m  6w  2m 10w 3m 14w 4m ... 24m
         (Months since plantation)

Legend:
• = Actual measurements
--- = Target trajectory
```

**Survival Timeline Chart:**
```
Survival (%)
   |
100|  •---•---•---•---•
   |                   \
 75|                     •---•---• Target
   |
 50|
   |
   |_______________________________________________
     0   2w  1m  6w  2m 10w 3m 14w 4m ... 24m
```

#### B. Monitoring Records Table

| Date | Round | Days | Surviving | Survival % | Avg Height | Growth (cm) | Health | Issues |
|------|-------|------|-----------|------------|------------|-------------|--------|--------|
| 2025-01-15 | 0 | 0 | 1500 | 100% | 25 | - | - | Baseline |
| 2025-01-29 | 1 | 14 | 1485 | 99% | 28.5 | +3.5 | 88 (Good) | None |
| 2025-02-12 | 2 | 28 | 1478 | 98.5% | 32.0 | +3.5 | 86 (Good) | Minor pests |
| 2025-02-26 | 3 | 42 | 1470 | 98% | 36.5 | +4.5 | 84 (Good) | Resolved |
| 2025-03-12 | 4 | 56 | 1465 | 97.7% | 41.0 | +4.5 | 85 (Good) | None |

---

## 📈 Understanding Results

### Growth Rate Benchmarks

**Healthy Growth Rates (Typical Mangrove Saplings):**

| Time Period | Expected Growth | Status |
|-------------|----------------|--------|
| Week 1-4 | 0.1-0.3 cm/day | Establishment |
| Month 2-3 | 0.3-0.5 cm/day | Active Growth |
| Month 4-6 | 0.4-0.6 cm/day | Rapid Growth |
| Month 7-12 | 0.3-0.5 cm/day | Steady Growth |
| Year 2+ | 0.2-0.4 cm/day | Mature Growth |

**Monthly Growth (Approximate):**
- Month 1: 9-12 cm
- Month 2: 12-15 cm
- Month 3: 12-18 cm
- Months 4-12: 10-15 cm/month
- Year 2+: 6-12 cm/month

### Survival Rate Benchmarks

| Time Period | Good Survival | Acceptable | Concerning |
|-------------|---------------|------------|------------|
| Month 1 | >95% | 90-95% | <90% |
| Month 3 | >90% | 85-90% | <85% |
| Month 6 | >85% | 80-85% | <80% |
| Year 1 | >80% | 75-80% | <75% |
| Year 2 | >75% | 70-75% | <70% |

### Health Score Interpretation

| Score | Status | Indicators |
|-------|--------|------------|
| 90-100 | **Excellent** | Vibrant green, rapid growth, no issues |
| 70-89 | **Good** | Healthy, steady growth, minor issues |
| 50-69 | **Fair** | Moderate stress, slow growth, some issues |
| 30-49 | **Poor** | Severe stress, stunted, major issues |
| 0-29 | **Critical** | Dying, severe damage, intervention needed |

---

## 🚨 Alert System

### Automated Alerts

System generates alerts for:

#### 🔴 Critical Alerts (Immediate Action Required)

- **Severe Mortality**: Survival rate drops below 50%
- **Mass Die-off**: >20% mortality in single monitoring period
- **Extreme Stunting**: Growth rate <0.05 cm/day for 3+ consecutive monitorings
- **Severe Disease**: Disease affecting >30% of trees
- **Complete Failure**: No growth or all trees dying

**Action:** Immediate field investigation and intervention

#### 🟠 Warning Alerts (Prompt Attention Needed)

- **High Mortality**: Survival rate drops below target (e.g., <75%)
- **Declining Health**: Health score drops >20 points
- **Slow Growth**: Growth rate <0.1 cm/day for 2+ periods
- **Disease Outbreak**: New disease detected affecting >10%
- **Pest Infestation**: Significant pest damage observed

**Action:** Field visit within 1 week, implement interventions

#### 🔵 Info Alerts (Informational)

- **Good Progress**: Exceeding growth targets
- **High Survival**: Survival rate above expectations
- **Milestone Reached**: Height milestones achieved
- **Improvement**: Health score increasing

**Action:** Continue current practices, document success

---

## 📊 Reports & Analytics

### Monthly Progress Report

**Auto-generated report includes:**

```
PROJECT: Coastal Restoration Phase 1
PERIOD: January 15 - February 15, 2025 (Month 1)

════════════════════════════════════════════════════════

EXECUTIVE SUMMARY
• Status: ON TRACK ✓
• Completion: 15% (of 24-month target)
• Overall Health: GOOD (85/100)
• Survival Rate: 98.5% (Target: 75%)

════════════════════════════════════════════════════════

GROWTH METRICS
┌─────────────────────┬──────────┬──────────┬──────────┐
│ Metric              │ Initial  │ Current  │ Change   │
├─────────────────────┼──────────┼──────────┼──────────┤
│ Average Height (cm) │ 25.0     │ 36.5     │ +11.5    │
│ Survival Count      │ 1500     │ 1470     │ -30      │
│ Survival Rate (%)   │ 100.0    │ 98.0     │ -2.0     │
│ Health Score        │ N/A      │ 85       │ -        │
└─────────────────────┴──────────┴──────────┴──────────┘

GROWTH RATE
• Daily: 0.27 cm/day
• Monthly: 11.5 cm/month
• Status: ABOVE AVERAGE ✓

════════════════════════════════════════════════════════

MONITORING ROUNDS COMPLETED: 3
• Jan 29: Good progress, no issues
• Feb 12: Minor pest activity, monitored
• Feb 26: Pest activity resolved, strong growth

════════════════════════════════════════════════════════

ISSUES & INTERVENTIONS
• Week 4: Minor leaf-eating caterpillars detected
  Action: Natural predator encouragement, monitoring
  Result: Resolved by Week 6

════════════════════════════════════════════════════════

RECOMMENDATIONS FOR NEXT MONTH
1. Continue biweekly monitoring
2. Maintain current watering schedule
3. Prepare for monsoon season (June-Sep)
4. Consider supplemental fertilization at Month 3

════════════════════════════════════════════════════════

NEXT MONITORING: March 12, 2025
```

### Comparison with Similar Projects

```
YOUR PROJECT vs. SIMILAR PROJECTS

Growth Rate Comparison:
Your Project:     0.27 cm/day  ████████████░░░░ 76th percentile
Regional Average: 0.22 cm/day  ████████████░░░░ 
Best in Region:   0.35 cm/day  ████████████████ 

Survival Rate Comparison:
Your Project:     98.0%  ████████████████░░ 90th percentile
Regional Average: 92.5%  ████████████████░░
Best in Region:   99.5%  ████████████████░░

Conclusion: Your project is performing ABOVE AVERAGE
```

---

## 💡 Best Practices

### 1. Consistent Monitoring

**Do:**
- ✅ Stick to schedule (biweekly/monthly)
- ✅ Monitor same time of day (10am-2pm ideal)
- ✅ Use same altitude and angle
- ✅ Document weather conditions
- ✅ Take multiple images if possible

**Don't:**
- ❌ Skip monitoring periods
- ❌ Change methodology mid-project
- ❌ Monitor in extreme weather
- ❌ Rush image capture
- ❌ Forget to note observations

### 2. Image Quality

**Checklist:**
- ✅ 1920x1080 resolution minimum
- ✅ Consistent altitude (30-50m)
- ✅ Overhead or 45° angle
- ✅ Clear focus on saplings
- ✅ Good, even lighting
- ✅ Full plantation coverage
- ✅ Include scale reference if possible

### 3. Data Management

**Best Practices:**
- 📁 Organize images by date and project
- 📝 Add field notes for each monitoring
- 💾 Backup all data regularly
- 📊 Export reports monthly
- 🗂️ Archive completed projects

### 4. Intervention Timing

**When to Intervene:**

| Issue | Threshold | Action Timeline |
|-------|-----------|-----------------|
| High mortality | >10% in 2 weeks | Within 3 days |
| Slow growth | <0.1 cm/day for 1 month | Within 1 week |
| Disease outbreak | >5% affected | Within 5 days |
| Pest damage | Visible on >20% | Within 1 week |
| Water stress | Visible wilting | Within 2 days |

---

## 🔧 API Reference

### Create Plantation Project

```http
POST /api/v1/plantation/projects
Content-Type: application/json

{
  "name": "Restoration Project 2025",
  "area_id": "area-123",
  "plantation_date": "2025-01-15",
  "species_planted": ["Rhizophora mucronata"],
  "total_saplings_planted": 1000,
  "initial_average_height_cm": 25,
  "monitoring_frequency": "biweekly",
  "target_survival_rate": 75,
  "target_height_cm": 150
}
```

### Record Growth Monitoring

```http
POST /api/v1/plantation/analyze-growth
Content-Type: multipart/form-data

project_id: project-123
image: <file>
monitoring_date: 2025-01-29
recorded_by: Field Team A
```

### Get Project Timeline

```http
GET /api/v1/plantation/projects/{project_id}/timeline
```

### Get Growth Report

```http
GET /api/v1/plantation/projects/{project_id}/report?period=monthly
```

---

## 📞 Troubleshooting

### Issue: "Can't count saplings accurately"

**Solutions:**
- Ensure image altitude is consistent (30-50m)
- Check image resolution (needs 1920x1080+)
- Verify lighting (avoid harsh shadows)
- Consider manual count verification for first 3 monitorings
- Adjust AI sensitivity settings

### Issue: "Growth measurements seem inaccurate"

**Solutions:**
- Verify scale reference in image
- Check if altitude has changed
- Ensure saplings are clearly visible
- Compare with manual field measurements
- Recalibrate if systematic error detected

### Issue: "Survival rate calculation incorrect"

**Solutions:**
- Verify initial sapling count is correct
- Check if AI is confusing saplings with weeds
- Manually verify count in first few monitorings
- Adjust detection sensitivity
- Consider adding markers for reference

### Issue: "Missing scheduled monitoring"

**Solutions:**
- Check notification settings
- Set calendar reminders
- Assign backup monitoring team
- Have contingency date (+/- 3 days acceptable)
- Document reason for delay

---

## ✅ Success Metrics

### Project Success Criteria

**Minimum Success (75% target):**
- ✅ Survival rate ≥ 75% at 2 years
- ✅ Average height ≥ 100 cm at 2 years
- ✅ Health score ≥ 60 throughout
- ✅ No major disease outbreaks
- ✅ Uniform growth distribution

**Good Success (85% target):**
- ✅ Survival rate ≥ 85% at 2 years
- ✅ Average height ≥ 125 cm at 2 years
- ✅ Health score ≥ 75 throughout
- ✅ Minimal interventions needed
- ✅ Strong community of established trees

**Excellent Success (95% target):**
- ✅ Survival rate ≥ 95% at 2 years
- ✅ Average height ≥ 150 cm+ at 2 years
- ✅ Health score ≥ 85 throughout
- ✅ Self-sustaining ecosystem
- ✅ Natural regeneration beginning

---

## 🎯 Example Timeline

### Typical 24-Month Plantation Project

**Months 1-3 (Establishment):**
- Monitoring: Biweekly
- Expected survival: 95-100%
- Expected growth: 10-15 cm/month
- Focus: Watering, protection, pest control

**Months 4-6 (Early Growth):**
- Monitoring: Monthly
- Expected survival: 90-95%
- Expected growth: 12-18 cm/month
- Focus: Health monitoring, weed control

**Months 7-12 (Active Growth):**
- Monitoring: Monthly
- Expected survival: 85-90%
- Expected growth: 10-15 cm/month
- Focus: Structural development, canopy formation

**Months 13-18 (Maturation):**
- Monitoring: Monthly to Quarterly
- Expected survival: 80-85%
- Expected growth: 8-12 cm/month
- Focus: Root development, self-sufficiency

**Months 19-24 (Establishment Complete):**
- Monitoring: Quarterly
- Expected survival: 75-80%
- Expected growth: 6-10 cm/month
- Focus: Long-term sustainability, natural regeneration

---

**Ready to track your mangrove plantation growth! 🌱📈🌳**

For questions, refer to `IMPLEMENTATION_STEPS.md` for setup instructions.

