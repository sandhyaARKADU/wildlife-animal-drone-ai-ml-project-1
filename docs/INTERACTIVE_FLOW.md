# EcoScan Drone AI — Interactive Flow Diagrams

**Version**: 2.0  
**Date**: 2025-12-17

This document describes the interactive flows and user journeys through the application.

---

## Table of Contents

1. [User Registration & Login Flow](#user-registration--login-flow)
2. [Storage Configuration Flow](#storage-configuration-flow)
3. [Import from Cloud Storage Flow](#import-from-cloud-storage-flow)
4. [Direct Upload & Analysis Flow](#direct-upload--analysis-flow)
5. [View Detections on Google Maps Flow](#view-detections-on-google-maps-flow)
6. [Analytics & Reporting Flow](#analytics--reporting-flow)
7. [End-to-End Complete Flow](#end-to-end-complete-flow)

---

## User Registration & Login Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    USER REGISTRATION & LOGIN FLOW                           │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────┐
    │   START     │
    └──────┬──────┘
           │
           ▼
    ┌─────────────────┐
    │ User opens app  │
    └────────┬────────┘
           │
           ▼
    ┌─────────────────┐     Yes    ┌─────────────────┐
    │ Has account?    │──────────>│ Enter email &   │
    └────────┬────────┘           │ password        │
           │ No                   └────────┬────────┘
           ▼                               │
    ┌─────────────────┐                    ▼
    │ Click Register  │           ┌─────────────────┐
    └────────┬────────┘           │ POST /auth/login│
           │                      └────────┬────────┘
           ▼                               │
    ┌─────────────────┐                    ▼
    │ Fill form:      │           ┌─────────────────┐
    │ • Email         │           │ Valid?          │
    │ • Password      │           └────────┬────────┘
    │ • Name          │                  │ │
    └────────┬────────┘            Yes ◄─┘ └─► No
           │                        │         │
           ▼                        ▼         ▼
    ┌─────────────────┐     ┌───────────┐ ┌───────────┐
    │ POST /auth/     │     │ Store JWT │ │ Show      │
    │ register        │     │ token     │ │ error     │
    └────────┬────────┘     └─────┬─────┘ └───────────┘
           │                      │
           ▼                      ▼
    ┌─────────────────┐     ┌─────────────────┐
    │ Account created │     │ Redirect to     │
    │ + JWT token     │     │ Dashboard       │
    └────────┬────────┘     └────────┬────────┘
           │                         │
           └────────────┬────────────┘
                        ▼
                 ┌─────────────┐
                 │ DASHBOARD   │
                 └─────────────┘
```

---

## Storage Configuration Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    STORAGE CONFIGURATION FLOW                               │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │ Settings Page   │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │ Click "Add      │
    │ Storage"        │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────────────────────────────┐
    │ Select Provider                          │
    │ ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐│
    │ │  S3   │ │GDrive │ │ Azure │ │ Local ││
    │ └───────┘ └───────┘ └───────┘ └───────┘│
    └────────────────────┬────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
  ┌───────────┐   ┌───────────┐   ┌───────────┐
  │ S3 Config │   │ GDrive    │   │ Azure     │
  │ Form      │   │ Config    │   │ Config    │
  │           │   │ Form      │   │ Form      │
  │• Bucket   │   │• Client ID│   │• Account  │
  │• Region   │   │• Secret   │   │• Key      │
  │• Key ID   │   │• Token    │   │• Container│
  │• Secret   │   │• Folder   │   │           │
  └─────┬─────┘   └─────┬─────┘   └─────┬─────┘
        │               │               │
        └───────────────┼───────────────┘
                        ▼
              ┌─────────────────┐
              │ POST /storage/  │
              │ configs         │
              └────────┬────────┘
                        │
                        ▼
              ┌─────────────────┐
              │ Test Connection │
              └────────┬────────┘
                        │
          ┌─────────────┼─────────────┐
          ▼                           ▼
    ┌───────────┐             ┌───────────┐
    │ Success   │             │ Failed    │
    │ ✓ Config  │             │ Show      │
    │ saved     │             │ error     │
    └───────────┘             └───────────┘
```

---

## Import from Cloud Storage Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    IMPORT FROM CLOUD STORAGE FLOW                           │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │ Dashboard       │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │ Click "Import   │
    │ from Storage"   │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────────────────────────────┐
    │ Select Storage Configuration            │
    │ ┌───────────────────────────────────┐  │
    │ │ • My S3 Bucket (s3)              │  │
    │ │ • Team Drive Folder (gdrive)     │  │
    │ │ • Azure Wildlife Footage (azure) │  │
    │ └───────────────────────────────────┘  │
    └────────────────────┬────────────────────┘
                         │
                         ▼
              ┌─────────────────┐
              │ GET /storage/   │
              │ {id}/list       │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────┐
    │ File Browser                            │
    │ ┌─────────────────────────────────────┐│
    │ │ 📁 drone_footage_2025/              ││
    │ │   ├── 📷 mission_001.jpg ✓         ││
    │ │   ├── 🎬 survey_flight.mp4 ✓       ││
    │ │   ├── 📷 capture_002.png ✓         ││
    │ │   └── 📁 archive/                   ││
    │ └─────────────────────────────────────┘│
    │ [Select All]  Selected: 3 files        │
    └────────────────────┬────────────────────┘
                         │
                         ▼
              ┌─────────────────┐
              │ Create Mission  │
              │ Name: _______   │
              │ Desc: _______   │
              └────────┬────────┘
                        │
                        ▼
              ┌─────────────────┐
              │ POST /missions  │
              └────────┬────────┘
                        │
                        ▼
              ┌─────────────────┐
              │ POST /storage/  │
              │ {id}/import     │
              │ {mission_id,    │
              │  file_ids}      │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────┐
    │ Processing Progress                     │
    │ ┌─────────────────────────────────────┐│
    │ │ ████████████░░░░░░░░  60%          ││
    │ │ Processing: survey_flight.mp4       ││
    │ │ Detections found: 12                ││
    │ └─────────────────────────────────────┘│
    └────────────────────┬────────────────────┘
                         │
                         ▼
              ┌─────────────────┐
              │ Mission         │
              │ Complete!       │
              │ View Results →  │
              └─────────────────┘
```

---

## Direct Upload & Analysis Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    DIRECT UPLOAD & ANALYSIS FLOW                            │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │ Live Ops View   │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────────────────────────────┐
    │ Upload Area                             │
    │ ┌─────────────────────────────────────┐│
    │ │                                     ││
    │ │  📤 Drag & drop files here         ││
    │ │     or click to browse              ││
    │ │                                     ││
    │ │  Supports: JPG, PNG, MP4, AVI      ││
    │ └─────────────────────────────────────┘│
    └────────────────────┬────────────────────┘
                         │
                         ▼
              ┌─────────────────┐
              │ File selected   │
              │ safari_clip.mp4 │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────┐
    │ Analysis Options                        │
    │ ┌─────────────────────────────────────┐│
    │ │ Sensitivity:   [◉ Medium ▼]        ││
    │ │ Min Confidence: [0.3    ]           ││
    │ │ ☑ Extract GPS from EXIF             ││
    │ │ Frame Interval: [2.0 sec]           ││
    │ └─────────────────────────────────────┘│
    │ [🔍 Analyze]                            │
    └────────────────────┬────────────────────┘
                         │
                         ▼
              ┌─────────────────┐
              │ POST /analyze/  │
              │ video           │
              │ (multipart)     │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────┐
    │ Real-time Analysis                      │
    │ ┌─────────────────────────────────────┐│
    │ │ [Video Preview with Bounding Boxes] ││
    │ │   ┌─────────┐                       ││
    │ │   │ Elephant│  ← AI Detection       ││
    │ │   │ 92%     │                       ││
    │ │   └─────────┘                       ││
    │ └─────────────────────────────────────┘│
    │                                         │
    │ Detection Log:                          │
    │ ┌─────────────────────────────────────┐│
    │ │ 🐘 Elephant (3) - 92% - grazing     ││
    │ │ 🦓 Zebra (5) - 88% - running        ││
    │ │ 🦁 Lion (1) - 76% - resting         ││
    │ └─────────────────────────────────────┘│
    └─────────────────────────────────────────┘
```

---

## View Detections on Google Maps Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    GOOGLE MAPS VISUALIZATION FLOW                           │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │ Analytics View  │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │ Click "Map View"│
    └────────┬────────┘
             │
             ▼
              ┌─────────────────┐
              │ GET /locations  │
              │ (GeoJSON)       │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────────────────────────────────────┐
    │ Google Maps View                                                        │
    │ ┌─────────────────────────────────────────────────────────────────────┐│
    │ │                                                                     ││
    │ │                    🔴 Heatmap overlay                              ││
    │ │              ░░░▒▒▒▓▓▓███▓▓▓▒▒▒░░░                                ││
    │ │           ░░▒▒▓▓▓██████████████▓▓▓▒▒░░                             ││
    │ │                                                                     ││
    │ │     🐘 ─────────────────────────────────────── 🐘                  ││
    │ │      └── Tracking path for elephants ──────────┘                   ││
    │ │                                                                     ││
    │ │   📍 Marker clusters                                                ││
    │ │    (5)  →  Shows: 3 Elephants, 2 Zebras                           ││
    │ │                                                                     ││
    │ └─────────────────────────────────────────────────────────────────────┘│
    │                                                                         │
    │ Filters: [Species ▼] [Date Range ▼] [Confidence ▼]                     │
    │                                                                         │
    │ Legend:                                                                 │
    │ 🐘 Elephant  🦓 Zebra  🦁 Lion  🦏 Rhino  📍 Other                      │
    └─────────────────────────────────────────────────────────────────────────┘

                         │
                         ▼
    ┌─────────────────────────────────────────┐
    │ Click on Marker                         │
    │ ┌─────────────────────────────────────┐│
    │ │ 🐘 African Elephant                 ││
    │ │ Count: 3                            ││
    │ │ Confidence: 92%                     ││
    │ │ Behavior: Grazing                   ││
    │ │ Time: 2025-12-17 10:30 AM          ││
    │ │ Location: Serengeti, Tanzania       ││
    │ │                                     ││
    │ │ [📷 View Thumbnail] [📋 Details]    ││
    │ └─────────────────────────────────────┘│
    └─────────────────────────────────────────┘
```

---

## Analytics & Reporting Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    ANALYTICS & REPORTING FLOW                               │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │ Analytics View  │
    └────────┬────────┘
             │
             ▼
              ┌─────────────────┐
              │ GET /detections/│
              │ summary         │
              └────────┬────────┘
                        │
                        ▼
    ┌─────────────────────────────────────────────────────────────────────────┐
    │ Analytics Dashboard                                                     │
    │ ┌─────────────────────────────────────────────────────────────────────┐│
    │ │ Summary Cards                                                       ││
    │ │ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐                    ││
    │ │ │  247    │ │  1,482  │ │   12    │ │  87.3%  │                    ││
    │ │ │Detections│ │ Animals │ │ Species │ │Avg Conf.│                    ││
    │ │ └─────────┘ └─────────┘ └─────────┘ └─────────┘                    ││
    │ └─────────────────────────────────────────────────────────────────────┘│
    │                                                                         │
    │ ┌───────────────────────────────┐ ┌───────────────────────────────────┐│
    │ │ Activity Trend (Line Chart)  │ │ Species Distribution (Pie Chart) ││
    │ │                              │ │                                   ││
    │ │      📈                      │ │       ██████ Elephant 35%        ││
    │ │   ──/──\──/\──              │ │     ████ Zebra 28%               ││
    │ │  /       \/                  │ │   ██ Lion 15%                     ││
    │ │                              │ │ █ Other 22%                       ││
    │ └───────────────────────────────┘ └───────────────────────────────────┘│
    │                                                                         │
    │ ┌───────────────────────────────┐ ┌───────────────────────────────────┐│
    │ │ Confidence Heatmap           │ │ Top Species (Bar Chart)          ││
    │ │ (Scatter Plot)               │ │                                   ││
    │ │  •  •••                      │ │ Elephant ████████████ 520        ││
    │ │   ••  ••• •                  │ │ Zebra    ████████░░░░ 412        ││
    │ │  • •••••                     │ │ Lion     █████░░░░░░░ 225        ││
    │ └───────────────────────────────┘ └───────────────────────────────────┘│
    └─────────────────────────────────────────────────────────────────────────┘

                         │
                         ▼
    ┌─────────────────────────────────────────┐
    │ Reports View                            │
    │ ┌─────────────────────────────────────┐│
    │ │ Filters                             ││
    │ │ [Mission ▼] [Species ▼] [Date ▼]   ││
    │ └─────────────────────────────────────┘│
    │                                         │
    │ ┌─────────────────────────────────────┐│
    │ │ Export Options                      ││
    │ │ [📄 JSON] [📊 CSV] [🗺️ GeoJSON]     ││
    │ └─────────────────────────────────────┘│
    │                                         │
    │              GET /missions/{id}/export  │
    │                        │                │
    │                        ▼                │
    │              ┌─────────────────┐        │
    │              │ Download file   │        │
    │              │ mission_001.csv │        │
    │              └─────────────────┘        │
    └─────────────────────────────────────────┘
```

---

## End-to-End Complete Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    END-TO-END COMPLETE FLOW                                 │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────────────┐
    │                           USER JOURNEY                                │
    └───────────────────────────────────────────────────────────────────────┘

         ┌─────────┐
         │ START   │
         └────┬────┘
              │
              ▼
    ┌─────────────────┐     ┌─────────────────┐
    │ 1. REGISTER /   │────▶│ 2. CONFIGURE    │
    │    LOGIN        │     │    STORAGE      │
    │                 │     │    (optional)   │
    │ POST /auth/     │     │ POST /storage/  │
    │ register        │     │ configs         │
    └─────────────────┘     └────────┬────────┘
                                     │
              ┌──────────────────────┴──────────────────────┐
              │                                             │
              ▼                                             ▼
    ┌─────────────────┐                         ┌─────────────────┐
    │ 3a. IMPORT FROM │                         │ 3b. DIRECT      │
    │     STORAGE     │                         │     UPLOAD      │
    │                 │                         │                 │
    │ GET /storage/   │                         │ POST /analyze/  │
    │ {id}/list       │                         │ image           │
    │ POST /storage/  │                         │                 │
    │ {id}/import     │                         │                 │
    └────────┬────────┘                         └────────┬────────┘
             │                                           │
             └────────────────────┬──────────────────────┘
                                  │
                                  ▼
                       ┌─────────────────┐
                       │ 4. AI ANALYSIS  │
                       │                 │
                       │ Gemini Vision   │
                       │ • Detection     │
                       │ • Bounding box  │
                       │ • GPS extract   │
                       └────────┬────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │ 5. STORE        │
                       │    RESULTS      │
                       │                 │
                       │ • MySQL         │
                       │ • Detections    │
                       │ • Locations     │
                       └────────┬────────┘
                                │
              ┌─────────────────┼─────────────────┐
              │                 │                 │
              ▼                 ▼                 ▼
    ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
    │ 6a. VIEW ON MAP │ │ 6b. ANALYTICS   │ │ 6c. EXPORT      │
    │                 │ │                 │ │     REPORTS     │
    │ GET /locations  │ │ GET /detections/│ │                 │
    │ (GeoJSON)       │ │ summary         │ │ GET /missions/  │
    │                 │ │                 │ │ {id}/export     │
    │ • Markers       │ │ • Charts        │ │                 │
    │ • Heatmaps      │ │ • Trends        │ │ • JSON          │
    │ • Tracking      │ │ • Distribution  │ │ • CSV           │
    │ • Clusters      │ │                 │ │ • GeoJSON       │
    └─────────────────┘ └─────────────────┘ └─────────────────┘
                                │
                                ▼
                         ┌─────────┐
                         │  END    │
                         └─────────┘


    ┌───────────────────────────────────────────────────────────────────────┐
    │                        SERVICE CONNECTIONS                            │
    └───────────────────────────────────────────────────────────────────────┘

    ┌───────────────┐        ┌───────────────┐        ┌───────────────┐
    │   FRONTEND    │◄──────▶│    BACKEND    │◄──────▶│   EXTERNAL    │
    │   (React)     │  REST  │    (Flask)    │  APIs  │   SERVICES    │
    └───────────────┘        └───────┬───────┘        └───────────────┘
                                     │
                                     │ SQLAlchemy
                                     ▼
                             ┌───────────────┐
                             │    MySQL      │
                             │   Database    │
                             └───────────────┘

    External Services:
    ┌──────────────────────────────────────────────────────────────────────┐
    │                                                                      │
    │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │
    │  │ Google  │  │   AWS   │  │ Google  │  │  Azure  │  │ Google  │   │
    │  │ Gemini  │  │   S3    │  │ Drive   │  │  Blob   │  │  Maps   │   │
    │  │   AI    │  │         │  │         │  │         │  │         │   │
    │  └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │
    │      │             │            │            │            │         │
    │      │             └────────────┼────────────┘            │         │
    │      │                          │                         │         │
    │      ▼                          ▼                         ▼         │
    │  ┌───────────────────────────────────────────────────────────┐     │
    │  │                     FLASK BACKEND                          │     │
    │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │     │
    │  │  │ AI Service  │  │  Storage    │  │  GeoMap Service │    │     │
    │  │  │             │  │  Service    │  │                 │    │     │
    │  │  └─────────────┘  └─────────────┘  └─────────────────┘    │     │
    │  └───────────────────────────────────────────────────────────┘     │
    │                                                                      │
    └──────────────────────────────────────────────────────────────────────┘
```

---

## API Request/Response Examples

### Create Mission and Analyze

```bash
# 1. Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Response: {"access_token": "eyJ...", "user": {...}}

# 2. Create Mission
curl -X POST http://localhost:5000/api/v1/missions \
  -H "Authorization: Bearer eyJ..." \
  -H "Content-Type: application/json" \
  -d '{"name": "Safari Survey 2025", "source_type": "upload"}'

# Response: {"mission": {"id": "uuid-123", "name": "Safari Survey 2025", ...}}

# 3. Analyze Image
curl -X POST http://localhost:5000/api/v1/analyze/image \
  -H "Authorization: Bearer eyJ..." \
  -F "file=@elephant.jpg" \
  -F "mission_id=uuid-123" \
  -F "sensitivity=medium"

# Response: {"detections": [{...}], "count": 1}

# 4. Get Locations as GeoJSON
curl http://localhost:5000/api/v1/locations \
  -H "Authorization: Bearer eyJ..."

# Response: {"type": "FeatureCollection", "features": [...]}
```

---

This interactive flow document provides a visual guide to all user journeys and system interactions in the EcoScan Drone AI application.

