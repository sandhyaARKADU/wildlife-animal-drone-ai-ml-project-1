# EcoScan — High-Level Design (HLD)

**Version**: 1.0  
**Date**: 2025-12-15

---

## 1. Introduction

### 1.1 Purpose
This document provides the high-level architecture and design for the EcoScan wildlife detection platform. It describes the major components, their interactions, and key design decisions.

### 1.2 Scope
- End-to-end system architecture
- Component responsibilities
- Integration patterns
- Data flow between services

---

## 2. Architecture Overview

### 2.1 Layered Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            PRESENTATION LAYER                                │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         React Frontend                                 │  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │Dashboard│  │Analytics│  │ Reports │  │  Maps   │  │Settings │   │  │
│  │   │  View   │  │  View   │  │  View   │  │  View   │  │  View   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                              API LAYER                                       │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         Flask REST API                                 │  │
│  │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │   │  Auth   │  │Missions │  │Detection│  │ Storage │  │  Maps   │   │  │
│  │   │  API    │  │   API   │  │   API   │  │   API   │  │   API   │   │  │
│  │   └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                            SERVICE LAYER                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │
│  │   Storage   │  │     AI      │  │ Processing  │  │     Maps        │    │
│  │   Service   │  │   Service   │  │   Service   │  │    Service      │    │
│  │             │  │             │  │             │  │                 │    │
│  │  - S3       │  │  - Gemini   │  │  - Frame    │  │  - Locations    │    │
│  │  - GCS      │  │    Vision   │  │    Extract  │  │  - GeoJSON      │    │
│  │  - Drive    │  │  - Analysis │  │  - Resize   │  │  - Clustering   │    │
│  │  - Azure    │  │             │  │  - EXIF     │  │                 │    │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘    │
├─────────────────────────────────────────────────────────────────────────────┤
│                             DATA LAYER                                       │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │         MySQL               │  │            Redis                     │  │
│  │                             │  │                                      │  │
│  │  - Users                    │  │  - Job Queue                        │  │
│  │  - Missions                 │  │  - Session Cache                    │  │
│  │  - Detections               │  │  - Rate Limiting                    │  │
│  │  - Media Assets             │  │                                      │  │
│  │  - Animal Locations         │  │                                      │  │
│  └─────────────────────────────┘  └─────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────────┤
│                          EXTERNAL SERVICES                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐    │
│  │   Google    │  │    AWS      │  │   Google    │  │     Azure       │    │
│  │   Gemini    │  │     S3      │  │   Maps      │  │     Blob        │    │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Component Design

### 3.1 Frontend Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      REACT FRONTEND                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌────────────────────────────────────────────────────────┐    │
│   │                    App Shell                            │    │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐ │    │
│   │  │ Header   │  │  Sidebar │  │    Content Area      │ │    │
│   │  │ (Nav)    │  │  (Menu)  │  │    (Router)          │ │    │
│   │  └──────────┘  └──────────┘  └──────────────────────┘ │    │
│   └────────────────────────────────────────────────────────┘    │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                      PAGES                                │  │
│   │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │  │
│   │  │ Dashboard   │  │  Analytics  │  │   Reports   │      │  │
│   │  │ - Video     │  │  - Charts   │  │  - Filters  │      │  │
│   │  │   Analyzer  │  │  - Stats    │  │  - Export   │      │  │
│   │  │ - Detection │  │  - Trends   │  │  - Grid     │      │  │
│   │  │   List      │  │             │  │             │      │  │
│   │  │ - Radar     │  │             │  │             │      │  │
│   │  │ - Stats     │  │             │  │             │      │  │
│   │  └─────────────┘  └─────────────┘  └─────────────┘      │  │
│   │                                                          │  │
│   │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │  │
│   │  │   Maps      │  │  Missions   │  │  Settings   │      │  │
│   │  │ - Google    │  │  - List     │  │  - Profile  │      │  │
│   │  │   Maps      │  │  - Create   │  │  - Storage  │      │  │
│   │  │ - Markers   │  │  - Status   │  │  - API Keys │      │  │
│   │  │ - Heatmap   │  │  - Import   │  │             │      │  │
│   │  └─────────────┘  └─────────────┘  └─────────────┘      │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                     SERVICES                              │  │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │  │
│   │  │ API      │  │ Auth     │  │ Storage  │  │ Maps     │ │  │
│   │  │ Client   │  │ Context  │  │ Context  │  │ Context  │ │  │
│   │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Backend Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      FLASK BACKEND                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                      ROUTES (Blueprints)                  │  │
│   │                                                           │  │
│   │  /api/auth/*        - Authentication (login, register)   │  │
│   │  /api/missions/*    - Mission CRUD & processing          │  │
│   │  /api/detections/*  - Detection management               │  │
│   │  /api/storage/*     - Storage provider operations        │  │
│   │  /api/analytics/*   - Statistics & exports               │  │
│   │  /api/maps/*        - Geospatial data & GeoJSON          │  │
│   │                                                           │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                      SERVICES                             │  │
│   │                                                           │  │
│   │  ┌─────────────────┐      ┌─────────────────┐           │  │
│   │  │ StorageService  │      │   AIService     │           │  │
│   │  │                 │      │                 │           │  │
│   │  │ - S3Storage     │      │ - analyze_image │           │  │
│   │  │ - GCSStorage    │      │ - batch_analyze │           │  │
│   │  │ - DriveStorage  │      │ - get_summary   │           │  │
│   │  │ - AzureStorage  │      │                 │           │  │
│   │  │                 │      │                 │           │  │
│   │  │ Interface:      │      │                 │           │  │
│   │  │ - list_files()  │      │                 │           │  │
│   │  │ - download()    │      │                 │           │  │
│   │  │ - upload()      │      │                 │           │  │
│   │  │ - get_url()     │      │                 │           │  │
│   │  └─────────────────┘      └─────────────────┘           │  │
│   │                                                           │  │
│   │  ┌─────────────────┐      ┌─────────────────┐           │  │
│   │  │ProcessingService│      │   MapsService   │           │  │
│   │  │                 │      │                 │           │  │
│   │  │ - extract_frames│      │ - get_locations │           │  │
│   │  │ - get_metadata  │      │ - get_geojson   │           │  │
│   │  │ - create_thumb  │      │ - get_clusters  │           │  │
│   │  │ - extract_gps   │      │ - get_tracks    │           │  │
│   │  └─────────────────┘      └─────────────────┘           │  │
│   │                                                           │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                       MODELS                              │  │
│   │                                                           │  │
│   │  User ─────────┬───── Mission ─────┬───── MediaAsset     │  │
│   │                │                   │                      │  │
│   │                │                   └───── Detection       │  │
│   │                │                          │               │  │
│   │                │                          ├── BoundingBox │  │
│   │                │                          │               │  │
│   │                └───── AnimalLocation ─────┘               │  │
│   │                                                           │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3.3 Storage Abstraction Pattern

```
┌─────────────────────────────────────────────────────────────────┐
│                    STORAGE ABSTRACTION                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│                    ┌─────────────────────┐                      │
│                    │  BaseStorageService │ (Abstract)           │
│                    │                     │                      │
│                    │  + connect()        │                      │
│                    │  + list_files()     │                      │
│                    │  + download_file()  │                      │
│                    │  + upload_file()    │                      │
│                    │  + get_file_url()   │                      │
│                    │  + delete_file()    │                      │
│                    └──────────┬──────────┘                      │
│                               │                                  │
│         ┌─────────────────────┼─────────────────────┐           │
│         │                     │                     │           │
│         ▼                     ▼                     ▼           │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐     │
│  │ S3Storage   │      │ GCSStorage  │      │AzureStorage │     │
│  │             │      │             │      │             │     │
│  │  boto3      │      │  google-    │      │  azure-     │     │
│  │             │      │  cloud      │      │  storage    │     │
│  └─────────────┘      └─────────────┘      └─────────────┘     │
│         │                     │                     │           │
│         │                     ▼                     │           │
│         │            ┌─────────────┐                │           │
│         │            │DriveStorage │                │           │
│         │            │             │                │           │
│         │            │  google-api │                │           │
│         │            │  client     │                │           │
│         │            └─────────────┘                │           │
│         │                                           │           │
│         └───────────────────┬───────────────────────┘           │
│                             │                                    │
│                             ▼                                    │
│                    ┌─────────────────┐                          │
│                    │ StorageFactory  │                          │
│                    │                 │                          │
│                    │ get_service(    │                          │
│                    │   provider_type │                          │
│                    │ )               │                          │
│                    └─────────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Data Flow Diagrams

### 4.1 Mission Processing Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       MISSION PROCESSING FLOW                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌─────────┐                                                               │
│   │  User   │                                                               │
│   └────┬────┘                                                               │
│        │                                                                     │
│        │ 1. Create Mission                                                  │
│        │    (name, location, settings)                                      │
│        ▼                                                                     │
│   ┌─────────────┐     ┌─────────────┐                                       │
│   │   Mission   │────▶│   Browse    │                                       │
│   │   Created   │     │   Storage   │                                       │
│   └─────────────┘     └──────┬──────┘                                       │
│                              │                                               │
│                              │ 2. Select Files                              │
│                              ▼                                               │
│                       ┌─────────────┐                                       │
│                       │   Import    │                                       │
│                       │   Files     │                                       │
│                       └──────┬──────┘                                       │
│                              │                                               │
│                              │ 3. Create MediaAsset Records                 │
│                              ▼                                               │
│                       ┌─────────────┐                                       │
│                       │   Start     │                                       │
│                       │   Mission   │                                       │
│                       └──────┬──────┘                                       │
│                              │                                               │
│        ┌─────────────────────┼─────────────────────┐                        │
│        │                     │                     │                        │
│        ▼                     ▼                     ▼                        │
│   ┌─────────┐          ┌─────────┐          ┌─────────┐                    │
│   │Download │          │Download │          │Download │                    │
│   │ File 1  │          │ File 2  │          │ File N  │                    │
│   └────┬────┘          └────┬────┘          └────┬────┘                    │
│        │                    │                    │                          │
│        ▼                    ▼                    ▼                          │
│   ┌─────────┐          ┌─────────┐          ┌─────────┐                    │
│   │Extract  │          │Process  │          │Extract  │                    │
│   │ Frames  │          │ Image   │          │ Frames  │                    │
│   └────┬────┘          └────┬────┘          └────┬────┘                    │
│        │                    │                    │                          │
│        ▼                    ▼                    ▼                          │
│   ┌─────────────────────────────────────────────────────┐                  │
│   │                   AI Analysis                        │                  │
│   │                 (Gemini Vision)                      │                  │
│   │                                                      │                  │
│   │   - Species identification                          │                  │
│   │   - Count estimation                                │                  │
│   │   - Confidence scoring                              │                  │
│   │   - Bounding box generation                         │                  │
│   │   - Behavior description                            │                  │
│   └─────────────────────────┬───────────────────────────┘                  │
│                             │                                               │
│                             ▼                                               │
│   ┌─────────────────────────────────────────────────────┐                  │
│   │                   Store Results                      │                  │
│   │                                                      │                  │
│   │   ┌────────────┐  ┌────────────┐  ┌──────────────┐ │                  │
│   │   │ Detections │  │ Bounding   │  │   Animal     │ │                  │
│   │   │            │  │   Boxes    │  │   Locations  │ │                  │
│   │   └────────────┘  └────────────┘  └──────────────┘ │                  │
│   └─────────────────────────────────────────────────────┘                  │
│                             │                                               │
│                             ▼                                               │
│                       ┌─────────────┐                                       │
│                       │   Mission   │                                       │
│                       │  Completed  │                                       │
│                       └─────────────┘                                       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Google Maps Integration Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       GOOGLE MAPS DATA FLOW                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │                         DATABASE                                      │  │
│   │                                                                       │  │
│   │   ┌─────────────────┐         ┌─────────────────────┐               │  │
│   │   │   Detections    │────────▶│   Animal Locations  │               │  │
│   │   │                 │         │                     │               │  │
│   │   │ - latitude      │         │ - latitude          │               │  │
│   │   │ - longitude     │         │ - longitude         │               │  │
│   │   │ - species       │         │ - species           │               │  │
│   │   │ - confidence    │         │ - count             │               │  │
│   │   │ - timestamp     │         │ - observed_at       │               │  │
│   │   └─────────────────┘         │ - marker_color      │               │  │
│   │                               └──────────┬──────────┘               │  │
│   └──────────────────────────────────────────┼───────────────────────────┘  │
│                                              │                               │
│                                              ▼                               │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │                          MAPS API                                     │  │
│   │                                                                       │  │
│   │   GET /api/maps/locations                                            │  │
│   │   ├── Query by: days, species, mission, bounds                       │  │
│   │   └── Returns: Array of location objects                             │  │
│   │                                                                       │  │
│   │   GET /api/maps/geojson                                              │  │
│   │   ├── Query by: days, species                                        │  │
│   │   └── Returns: GeoJSON FeatureCollection                             │  │
│   │                                                                       │  │
│   │   GET /api/maps/clusters                                             │  │
│   │   ├── Query by: days, precision                                      │  │
│   │   └── Returns: Aggregated cluster data                               │  │
│   │                                                                       │  │
│   │   GET /api/maps/track/{species}                                      │  │
│   │   ├── Query by: days                                                 │  │
│   │   └── Returns: Movement track as LineString                          │  │
│   │                                                                       │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                              │                               │
│                                              ▼                               │
│   ┌──────────────────────────────────────────────────────────────────────┐  │
│   │                        FRONTEND MAP VIEW                              │  │
│   │                                                                       │  │
│   │   ┌─────────────────────────────────────────────────────────────┐   │  │
│   │   │                    Google Maps                               │   │  │
│   │   │                                                              │   │  │
│   │   │   ┌──────────────────────────────────────────────────────┐  │   │  │
│   │   │   │                                                       │  │   │  │
│   │   │   │     🦁 Lion (5)           🦓 Zebra (12)              │  │   │  │
│   │   │   │                                                       │  │   │  │
│   │   │   │              🐘 Elephant (3)                          │  │   │  │
│   │   │   │                                                       │  │   │  │
│   │   │   │   🦒 Giraffe (2)                                      │  │   │  │
│   │   │   │                                                       │  │   │  │
│   │   │   │                    ─────── Movement Track ───────     │  │   │  │
│   │   │   │                                                       │  │   │  │
│   │   │   └──────────────────────────────────────────────────────┘  │   │  │
│   │   │                                                              │   │  │
│   │   │   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────┐   │   │  │
│   │   │   │ Markers │  │ Heatmap │  │Clusters │  │Species Track│   │   │  │
│   │   │   │  Mode   │  │  Mode   │  │  Mode   │  │    Mode     │   │   │  │
│   │   │   └─────────┘  └─────────┘  └─────────┘  └─────────────┘   │   │  │
│   │   │                                                              │   │  │
│   │   └─────────────────────────────────────────────────────────────┘   │  │
│   │                                                                       │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. API Design

### 5.1 RESTful Endpoints Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| **Authentication** |||
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, get JWT |
| POST | `/api/auth/refresh` | Refresh token |
| GET | `/api/auth/me` | Get current user |
| **Missions** |||
| GET | `/api/missions/` | List missions |
| POST | `/api/missions/` | Create mission |
| GET | `/api/missions/{uuid}` | Get mission |
| PUT | `/api/missions/{uuid}` | Update mission |
| DELETE | `/api/missions/{uuid}` | Delete mission |
| POST | `/api/missions/{uuid}/start` | Start processing |
| **Detections** |||
| GET | `/api/detections/` | List detections |
| POST | `/api/detections/` | Create detection |
| GET | `/api/detections/{uuid}` | Get detection |
| POST | `/api/detections/{uuid}/verify` | Verify detection |
| DELETE | `/api/detections/{uuid}` | Delete detection |
| **Storage** |||
| GET | `/api/storage/providers` | List providers |
| POST | `/api/storage/browse` | Browse files |
| POST | `/api/storage/import` | Import files |
| POST | `/api/storage/url` | Get signed URL |
| **Analytics** |||
| GET | `/api/analytics/summary` | Get summary |
| GET | `/api/analytics/species` | Species breakdown |
| GET | `/api/analytics/timeline` | Time series |
| GET | `/api/analytics/heatmap` | Heatmap data |
| GET | `/api/analytics/export` | Export data |
| **Maps** |||
| GET | `/api/maps/locations` | Get locations |
| GET | `/api/maps/geojson` | GeoJSON export |
| GET | `/api/maps/clusters` | Clustered data |
| GET | `/api/maps/track/{species}` | Movement track |

### 5.2 Response Format

```json
{
  "success": true,
  "data": { ... },
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 100,
    "pages": 5
  },
  "error": null
}
```

---

## 6. Technology Choices

### 6.1 Frontend Stack Rationale

| Technology | Choice | Rationale |
|------------|--------|-----------|
| Framework | React 19 | Mature ecosystem, hooks, TypeScript support |
| Build | Vite | Fast HMR, modern ES modules |
| Styling | Tailwind v4 | Utility-first, rapid prototyping |
| Charts | Recharts | React-native, declarative |
| Maps | Google Maps JS API | Best documentation, features |
| State | React Context + hooks | Simple, no Redux overhead |

### 6.2 Backend Stack Rationale

| Technology | Choice | Rationale |
|------------|--------|-----------|
| Language | Python 3.10+ | AI/ML ecosystem, rapid development |
| Framework | Flask 3.0 | Lightweight, flexible, blueprints |
| ORM | SQLAlchemy | Mature, migrations support |
| Database | MySQL 8.0 | Reliable, spatial extensions |
| Queue | Redis + Celery | Simple, proven for background jobs |
| Auth | JWT | Stateless, mobile-friendly |

---

## 7. Scalability Considerations

### 7.1 Horizontal Scaling

```
┌─────────────────────────────────────────────────────────────────┐
│                     HORIZONTAL SCALING                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │                    LOAD BALANCER                           │ │
│   └────────────────────────┬──────────────────────────────────┘ │
│                            │                                     │
│        ┌───────────────────┼───────────────────┐                │
│        │                   │                   │                │
│        ▼                   ▼                   ▼                │
│   ┌─────────┐         ┌─────────┐         ┌─────────┐          │
│   │ API-1   │         │ API-2   │         │ API-N   │          │
│   └─────────┘         └─────────┘         └─────────┘          │
│        │                   │                   │                │
│        └───────────────────┼───────────────────┘                │
│                            │                                     │
│                            ▼                                     │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │                    DATABASE CLUSTER                        │ │
│   │   ┌─────────┐    ┌─────────┐    ┌─────────┐              │ │
│   │   │ Primary │───▶│ Replica │    │ Replica │              │ │
│   │   │         │    │   (R)   │    │   (R)   │              │ │
│   │   └─────────┘    └─────────┘    └─────────┘              │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                  │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │                    WORKER POOL                             │ │
│   │   ┌─────────┐    ┌─────────┐    ┌─────────┐              │ │
│   │   │Worker-1 │    │Worker-2 │    │Worker-N │              │ │
│   │   │(Celery) │    │(Celery) │    │(Celery) │              │ │
│   │   └─────────┘    └─────────┘    └─────────┘              │ │
│   │        │              │              │                     │ │
│   │        └──────────────┼──────────────┘                     │ │
│   │                       │                                     │ │
│   │                       ▼                                     │ │
│   │              ┌─────────────────┐                           │ │
│   │              │  REDIS CLUSTER  │                           │ │
│   │              └─────────────────┘                           │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 7.2 Scaling Triggers

| Metric | Threshold | Action |
|--------|-----------|--------|
| API Response Time | > 500ms p95 | Add API instances |
| Queue Depth | > 1000 jobs | Add workers |
| DB Connections | > 80% pool | Add read replicas |
| Memory Usage | > 85% | Scale vertically or add instances |

---

## 8. Security Design

### 8.1 Security Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                      SECURITY LAYERS                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   LAYER 1: NETWORK                                              │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │  - HTTPS everywhere (TLS 1.3)                           │   │
│   │  - WAF rules                                             │   │
│   │  - DDoS protection                                       │   │
│   │  - Rate limiting                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│   LAYER 2: AUTHENTICATION                                       │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │  - JWT tokens (short-lived access, long-lived refresh)  │   │
│   │  - Password hashing (bcrypt)                             │   │
│   │  - Session management                                    │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│   LAYER 3: AUTHORIZATION                                        │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │  - Role-based access (admin, analyst, viewer)           │   │
│   │  - Resource ownership checks                             │   │
│   │  - API scope validation                                  │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│   LAYER 4: DATA                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │  - Encryption at rest                                    │   │
│   │  - API keys in secret manager (not in code/frontend)    │   │
│   │  - Input validation & sanitization                       │   │
│   │  - SQL injection prevention (ORM)                        │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 9. Deployment Strategy

### 9.1 Environments

| Environment | Purpose | Infrastructure |
|-------------|---------|----------------|
| Development | Local dev | Docker Compose |
| Staging | Testing | Cloud (reduced) |
| Production | Live | Cloud (full) |

### 9.2 CI/CD Pipeline

```
┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐
│  Push   │──▶│  Build  │──▶│  Test   │──▶│ Deploy  │──▶│ Monitor │
│  Code   │   │         │   │         │   │ Staging │   │         │
└─────────┘   └─────────┘   └─────────┘   └────┬────┘   └─────────┘
                                               │
                                               ▼
                                          ┌─────────┐
                                          │ Manual  │
                                          │ Approve │
                                          └────┬────┘
                                               │
                                               ▼
                                          ┌─────────┐
                                          │ Deploy  │
                                          │  Prod   │
                                          └─────────┘
```

---

## 10. Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| AI service downtime | High | Queue retry, graceful degradation |
| Storage provider outage | Medium | Multi-provider support |
| Database failure | High | Read replicas, backups |
| Cost overrun (AI) | Medium | Budget limits, adaptive sampling |
| Security breach | Critical | WAF, encryption, auditing |

