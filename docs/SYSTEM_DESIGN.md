# EcoScan Drone AI — System Design Document

**Version**: 2.0  
**Date**: 2025-12-17  
**Status**: Proposed Architecture

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Overview](#system-overview)
3. [High-Level Design (HLD)](#high-level-design-hld)
4. [Low-Level Design (LLD)](#low-level-design-lld)
5. [Data Flow](#data-flow)
6. [API Contracts](#api-contracts)
7. [Database Design](#database-design)
8. [Integration Points](#integration-points)
9. [Security Considerations](#security-considerations)
10. [Deployment Architecture](#deployment-architecture)

---

## Executive Summary

This document describes the end-to-end architecture for EcoScan Drone AI, extending the POC to a production-ready system with:

- **Backend Service**: Python/Flask REST API
- **Database**: MySQL for persistent storage
- **Storage Integration**: Google Drive, AWS S3, Azure Blob support
- **AI Processing**: Google Gemini Vision for wildlife detection
- **Geospatial Visualization**: Google Maps integration for real-time animal location tracking

---

## System Overview

### Current State (POC)
```
┌─────────────────────────────────────────────────────────┐
│                    Browser (Client)                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   React UI  │──│ LocalStorage│──│  Gemini API     │  │
│  │             │  │ (Detections)│  │  (Direct Call)  │  │
│  └─────────────┘  └─────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Target State (Production)
```
┌────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                   │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                     React Frontend (Vite)                          │    │
│  │  • Dashboard  • Analytics  • Reports  • Google Maps View           │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────┬──────────────────────────────────────────┘
                                  │ REST API (HTTPS)
┌─────────────────────────────────▼──────────────────────────────────────────┐
│                              API GATEWAY                                    │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                    Flask Backend (Python)                          │    │
│  │  • Authentication  • Rate Limiting  • Request Routing              │    │
│  └────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────┬──────────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼──────────────────────────────────────────┐
│                           SERVICE LAYER                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │   Storage    │  │     AI       │  │   Mission    │  │   GeoMap     │    │
│  │   Service    │  │   Service    │  │   Service    │  │   Service    │    │
│  │              │  │              │  │              │  │              │    │
│  │ • S3         │  │ • Gemini     │  │ • CRUD Ops   │  │ • Location   │    │
│  │ • GDrive     │  │ • Frame Ext  │  │ • Workflow   │  │ • Tracking   │    │
│  │ • Azure      │  │ • Detection  │  │ • Reports    │  │ • Heatmaps   │    │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘    │
└─────────┼─────────────────┼─────────────────┼─────────────────┼────────────┘
          │                 │                 │                 │
┌─────────▼─────────────────▼─────────────────▼─────────────────▼────────────┐
│                           DATA LAYER                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │    MySQL     │  │  Object      │  │   Redis      │  │  External    │    │
│  │   Database   │  │  Storage     │  │   Cache      │  │   APIs       │    │
│  │              │  │              │  │              │  │              │    │
│  │ • Missions   │  │ • S3/GCS    │  │ • Sessions   │  │ • Gemini     │    │
│  │ • Detections │  │ • Thumbnails │  │ • Rate Limit │  │ • Maps       │    │
│  │ • Locations  │  │ • Videos     │  │ • Job Queue  │  │ • Storage    │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## High-Level Design (HLD)

### Component Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ECOSCAN DRONE AI - HLD                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐                  │
│   │   Web App   │     │  Mobile App │     │  Admin      │                  │
│   │  (React)    │     │  (Future)   │     │  Console    │                  │
│   └──────┬──────┘     └──────┬──────┘     └──────┬──────┘                  │
│          │                   │                   │                          │
│          └───────────────────┼───────────────────┘                          │
│                              │                                              │
│                              ▼                                              │
│   ┌──────────────────────────────────────────────────────────────────┐     │
│   │                    API GATEWAY (Flask)                            │     │
│   │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │     │
│   │  │   Auth     │  │   Rate     │  │   CORS     │  │   Logging  │  │     │
│   │  │   Layer    │  │   Limiter  │  │   Handler  │  │   Layer    │  │     │
│   │  └────────────┘  └────────────┘  └────────────┘  └────────────┘  │     │
│   └──────────────────────────┬───────────────────────────────────────┘     │
│                              │                                              │
│          ┌───────────────────┼───────────────────┐                          │
│          │                   │                   │                          │
│          ▼                   ▼                   ▼                          │
│   ┌────────────┐     ┌────────────┐     ┌────────────┐                      │
│   │  Storage   │     │  Analysis  │     │  Mission   │                      │
│   │  Module    │     │  Module    │     │  Module    │                      │
│   │            │     │            │     │            │                      │
│   │ • Import   │     │ • AI Proc  │     │ • CRUD     │                      │
│   │ • Export   │     │ • Detect   │     │ • Reports  │                      │
│   │ • Sync     │     │ • Track    │     │ • Export   │                      │
│   └─────┬──────┘     └─────┬──────┘     └─────┬──────┘                      │
│         │                  │                  │                              │
│         ▼                  ▼                  ▼                              │
│   ┌─────────────────────────────────────────────────────────────────┐      │
│   │                      DATA ACCESS LAYER                          │      │
│   │  ┌────────────┐  ┌────────────┐  ┌────────────┐                 │      │
│   │  │   MySQL    │  │  Object    │  │   Cache    │                 │      │
│   │  │   ORM      │  │  Storage   │  │   Layer    │                 │      │
│   │  └────────────┘  └────────────┘  └────────────┘                 │      │
│   └─────────────────────────────────────────────────────────────────┘      │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────┐      │
│   │                    EXTERNAL INTEGRATIONS                         │      │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐         │      │
│   │  │  Google  │  │  AWS     │  │  Azure   │  │  Google  │         │      │
│   │  │  Drive   │  │  S3      │  │  Blob    │  │  Maps    │         │      │
│   │  └──────────┘  └──────────┘  └──────────┘  └──────────┘         │      │
│   │  ┌──────────┐  ┌──────────┐                                      │      │
│   │  │  Gemini  │  │  SMTP/   │                                      │      │
│   │  │  AI      │  │  Webhook │                                      │      │
│   │  └──────────┘  └──────────┘                                      │      │
│   └─────────────────────────────────────────────────────────────────┘      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Key Components

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| Web Frontend | React + Vite | User interface, maps, dashboards |
| API Gateway | Flask | Request routing, auth, rate limiting |
| Storage Service | Python | Multi-provider storage abstraction |
| AI Service | Python + Gemini | Frame extraction, detection, analysis |
| Mission Service | Python | Business logic, CRUD, reporting |
| GeoMap Service | Python + Google Maps | Location tracking, heatmaps |
| Database | MySQL | Persistent data storage |
| Cache | Redis (optional) | Session, rate limiting, job queue |

---

## Low-Level Design (LLD)

### 1. Storage Service Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      STORAGE SERVICE (LLD)                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                  StorageService (Abstract)                  │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ + list_files(path: str) -> List[FileInfo]            │  │    │
│  │  │ + download_file(file_id: str) -> bytes               │  │    │
│  │  │ + upload_file(data: bytes, path: str) -> str         │  │    │
│  │  │ + delete_file(file_id: str) -> bool                  │  │    │
│  │  │ + get_file_url(file_id: str) -> str                  │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                              ▲                                      │
│           ┌──────────────────┼──────────────────┐                  │
│           │                  │                  │                   │
│  ┌────────┴───────┐ ┌────────┴───────┐ ┌────────┴───────┐          │
│  │ S3Provider     │ │ GDriveProvider │ │ AzureProvider  │          │
│  │                │ │                │ │                │          │
│  │ - bucket       │ │ - credentials  │ │ - container    │          │
│  │ - region       │ │ - folder_id    │ │ - account      │          │
│  │ - access_key   │ │ - scopes       │ │ - sas_token    │          │
│  └────────────────┘ └────────────────┘ └────────────────┘          │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    StorageFactory                           │    │
│  │  + create(provider: str, config: dict) -> StorageService   │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 2. AI Analysis Service Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      AI SERVICE (LLD)                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    AnalysisService                          │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ + analyze_image(image: bytes, opts) -> Detection     │  │    │
│  │  │ + analyze_video(video: bytes, opts) -> List[Det]     │  │    │
│  │  │ + extract_frames(video: bytes, fps) -> List[bytes]   │  │    │
│  │  │ + batch_analyze(images: List) -> List[Detection]     │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                              │                                      │
│                              ▼                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    GeminiClient                             │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ - api_key: str                                       │  │    │
│  │  │ - model: str = "gemini-2.0-flash"                    │  │    │
│  │  │ - schema: dict (structured output)                   │  │    │
│  │  │                                                      │  │    │
│  │  │ + generate_content(image: bytes) -> dict             │  │    │
│  │  │ + validate_response(response: dict) -> Detection     │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                              │                                      │
│                              ▼                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    FrameExtractor                           │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ + extract_at_interval(video, interval_sec) -> frames │  │    │
│  │  │ + extract_keyframes(video) -> frames                 │  │    │
│  │  │ + get_video_metadata(video) -> VideoMeta             │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 3. GeoMap Service Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      GEOMAP SERVICE (LLD)                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    GeoMapService                            │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ + add_location(detection_id, lat, lng, meta) -> Loc  │  │    │
│  │  │ + get_locations(mission_id) -> List[Location]        │  │    │
│  │  │ + get_heatmap_data(filters) -> HeatmapData           │  │    │
│  │  │ + get_tracking_path(species, time_range) -> Path     │  │    │
│  │  │ + reverse_geocode(lat, lng) -> Address               │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                              │                                      │
│          ┌───────────────────┴───────────────────┐                  │
│          ▼                                       ▼                  │
│  ┌────────────────────┐              ┌────────────────────┐        │
│  │  LocationRepository │              │  GoogleMapsClient  │        │
│  │                    │              │                    │        │
│  │ - MySQL storage    │              │ - api_key          │        │
│  │ - spatial queries  │              │ - geocoding        │        │
│  │ - clustering       │              │ - directions       │        │
│  └────────────────────┘              └────────────────────┘        │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                    Coordinate Types                         │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │ Location { lat, lng, altitude?, accuracy? }          │  │    │
│  │  │ BoundingRegion { north, south, east, west }          │  │    │
│  │  │ TrackingPath { points: List[Location], timestamps }  │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### Flow 1: Import Media from Cloud Storage

```
┌──────────────────────────────────────────────────────────────────────────┐
│                IMPORT MEDIA FROM STORAGE FLOW                            │
└──────────────────────────────────────────────────────────────────────────┘

  ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
  │ User    │     │ Frontend│     │ Backend │     │ Storage │     │ Database│
  │         │     │         │     │ API     │     │ Service │     │ (MySQL) │
  └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
       │               │               │               │               │
       │ 1. Select     │               │               │               │
       │    Storage    │               │               │               │
       │──────────────>│               │               │               │
       │               │               │               │               │
       │               │ 2. GET /api/  │               │               │
       │               │    storage/   │               │               │
       │               │    list       │               │               │
       │               │──────────────>│               │               │
       │               │               │               │               │
       │               │               │ 3. List files │               │
       │               │               │──────────────>│               │
       │               │               │               │               │
       │               │               │<──────────────│               │
       │               │               │ 4. File list  │               │
       │               │               │               │               │
       │               │<──────────────│               │               │
       │               │ 5. Display    │               │               │
       │               │    files      │               │               │
       │               │               │               │               │
       │<──────────────│               │               │               │
       │ 6. Show files │               │               │               │
       │               │               │               │               │
       │ 7. Select     │               │               │               │
       │    & Import   │               │               │               │
       │──────────────>│               │               │               │
       │               │               │               │               │
       │               │ 8. POST /api/ │               │               │
       │               │    import     │               │               │
       │               │──────────────>│               │               │
       │               │               │               │               │
       │               │               │ 9. Download   │               │
       │               │               │──────────────>│               │
       │               │               │               │               │
       │               │               │<──────────────│               │
       │               │               │ 10. Media data│               │
       │               │               │               │               │
       │               │               │ 11. Create    │               │
       │               │               │     Mission   │               │
       │               │               │─────────────────────────────>│
       │               │               │               │               │
       │               │               │<─────────────────────────────│
       │               │               │ 12. Mission ID│               │
       │               │               │               │               │
       │               │<──────────────│               │               │
       │               │ 13. Import    │               │               │
       │               │     success   │               │               │
       │               │               │               │               │
       │<──────────────│               │               │               │
       │ 14. Show      │               │               │               │
       │     status    │               │               │               │
       │               │               │               │               │
```

### Flow 2: Process Media & Detect Wildlife

```
┌──────────────────────────────────────────────────────────────────────────┐
│                PROCESS MEDIA & DETECT WILDLIFE FLOW                      │
└──────────────────────────────────────────────────────────────────────────┘

  ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
  │ User    │     │ Frontend│     │ Backend │     │ Gemini  │     │ Database│
  │         │     │         │     │ API     │     │ AI      │     │ (MySQL) │
  └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
       │               │               │               │               │
       │ 1. Click      │               │               │               │
       │    Analyze    │               │               │               │
       │──────────────>│               │               │               │
       │               │               │               │               │
       │               │ 2. POST /api/ │               │               │
       │               │    analyze    │               │               │
       │               │──────────────>│               │               │
       │               │               │               │               │
       │               │               │ 3. Extract    │               │
       │               │               │    frames     │               │
       │               │               │    (if video) │               │
       │               │               │               │               │
       │               │               │ 4. Send frame │               │
       │               │               │    to Gemini  │               │
       │               │               │──────────────>│               │
       │               │               │               │               │
       │               │               │<──────────────│               │
       │               │               │ 5. Detection  │               │
       │               │               │    response   │               │
       │               │               │               │               │
       │               │               │ 6. Extract GPS│               │
       │               │               │    from EXIF/ │               │
       │               │               │    metadata   │               │
       │               │               │               │               │
       │               │               │ 7. Save       │               │
       │               │               │    detections │               │
       │               │               │─────────────────────────────>│
       │               │               │               │               │
       │               │               │<─────────────────────────────│
       │               │               │ 8. Saved      │               │
       │               │               │               │               │
       │               │<──────────────│               │               │
       │               │ 9. Analysis   │               │               │
       │               │    results    │               │               │
       │               │               │               │               │
       │<──────────────│               │               │               │
       │ 10. Display   │               │               │               │
       │     results   │               │               │               │
       │               │               │               │               │
```

### Flow 3: View Animal Locations on Google Maps

```
┌──────────────────────────────────────────────────────────────────────────┐
│                VIEW LOCATIONS ON GOOGLE MAPS FLOW                        │
└──────────────────────────────────────────────────────────────────────────┘

  ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
  │ User    │     │ Frontend│     │ Backend │     │ Google  │     │ Database│
  │         │     │         │     │ API     │     │ Maps    │     │ (MySQL) │
  └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
       │               │               │               │               │
       │ 1. Open       │               │               │               │
       │    Map View   │               │               │               │
       │──────────────>│               │               │               │
       │               │               │               │               │
       │               │ 2. Load       │               │               │
       │               │    Google Maps│               │               │
       │               │    SDK        │               │               │
       │               │──────────────────────────────>│               │
       │               │               │               │               │
       │               │<──────────────────────────────│               │
       │               │ 3. Maps       │               │               │
       │               │    initialized│               │               │
       │               │               │               │               │
       │               │ 4. GET /api/  │               │               │
       │               │    locations  │               │               │
       │               │──────────────>│               │               │
       │               │               │               │               │
       │               │               │ 5. Query      │               │
       │               │               │    locations  │               │
       │               │               │─────────────────────────────>│
       │               │               │               │               │
       │               │               │<─────────────────────────────│
       │               │               │ 6. Location   │               │
       │               │               │    data       │               │
       │               │               │               │               │
       │               │<──────────────│               │               │
       │               │ 7. GeoJSON    │               │               │
       │               │    data       │               │               │
       │               │               │               │               │
       │               │ 8. Render     │               │               │
       │               │    markers    │               │               │
       │               │──────────────────────────────>│               │
       │               │               │               │               │
       │               │<──────────────────────────────│               │
       │               │ 9. Map        │               │               │
       │               │    rendered   │               │               │
       │               │               │               │               │
       │<──────────────│               │               │               │
       │ 10. View map  │               │               │               │
       │     with      │               │               │               │
       │     animals   │               │               │               │
       │               │               │               │               │
```

---

## API Contracts

### Base URL
```
Production: https://api.ecoscan.example.com/v1
Development: http://localhost:5000/api/v1
```

### Authentication
```
Authorization: Bearer <jwt_token>
```

### Endpoints

#### Storage Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/storage/providers` | List configured storage providers |
| GET | `/storage/{provider}/list` | List files from storage |
| POST | `/storage/{provider}/import` | Import files to process |
| GET | `/storage/{provider}/file/{id}` | Get file details |

#### Mission Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/missions` | List all missions |
| POST | `/missions` | Create new mission |
| GET | `/missions/{id}` | Get mission details |
| PUT | `/missions/{id}` | Update mission |
| DELETE | `/missions/{id}` | Delete mission |
| GET | `/missions/{id}/detections` | Get mission detections |

#### Analysis Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/analyze/image` | Analyze single image |
| POST | `/analyze/video` | Analyze video (extract frames) |
| POST | `/analyze/batch` | Batch analyze multiple items |
| GET | `/analyze/status/{job_id}` | Get analysis job status |

#### Detection Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/detections` | List detections (with filters) |
| GET | `/detections/{id}` | Get detection details |
| PUT | `/detections/{id}` | Update detection (manual correction) |
| DELETE | `/detections/{id}` | Delete detection |
| GET | `/detections/export` | Export detections (CSV/JSON) |

#### Location/Map Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/locations` | Get all locations (GeoJSON) |
| GET | `/locations/heatmap` | Get heatmap data |
| GET | `/locations/tracking/{species}` | Get species tracking path |
| GET | `/locations/cluster` | Get clustered locations |
| POST | `/locations/reverse-geocode` | Reverse geocode coordinates |

### Example API Responses

#### Detection Response
```json
{
  "id": "uuid-detection-123",
  "mission_id": "uuid-mission-456",
  "timestamp": "2025-12-17T10:30:00Z",
  "species": "African Elephant",
  "count": 3,
  "confidence": 0.92,
  "behavior": "grazing",
  "description": "Group of elephants near water source",
  "bounding_boxes": [
    {
      "xmin": 0.1, "ymin": 0.2, "xmax": 0.4, "ymax": 0.6,
      "label": "Elephant", "confidence": 0.95
    }
  ],
  "location": {
    "latitude": -2.3456,
    "longitude": 34.5678,
    "altitude": 1200,
    "accuracy": 10
  },
  "thumbnail_url": "https://storage.example.com/thumbs/abc123.jpg",
  "source_file": "drone_footage_001.mp4",
  "frame_number": 150
}
```

#### Locations GeoJSON Response
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [34.5678, -2.3456]
      },
      "properties": {
        "detection_id": "uuid-123",
        "species": "African Elephant",
        "count": 3,
        "confidence": 0.92,
        "timestamp": "2025-12-17T10:30:00Z",
        "icon": "elephant"
      }
    }
  ]
}
```

---

## Database Design

### Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATABASE SCHEMA (ERD)                             │
└─────────────────────────────────────────────────────────────────────────────┘

  ┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
  │     users       │         │   missions      │         │   detections    │
  ├─────────────────┤         ├─────────────────┤         ├─────────────────┤
  │ id (PK)         │────┐    │ id (PK)         │────┐    │ id (PK)         │
  │ email           │    │    │ user_id (FK)    │◄───┘    │ mission_id (FK) │◄──┐
  │ password_hash   │    │    │ name            │         │ species         │   │
  │ name            │    └───>│ description     │         │ count           │   │
  │ role            │         │ status          │         │ confidence      │   │
  │ created_at      │         │ source_type     │         │ behavior        │   │
  │ updated_at      │         │ source_path     │         │ description     │   │
  └─────────────────┘         │ created_at      │         │ timestamp       │   │
                              │ updated_at      │         │ frame_number    │   │
                              └─────────────────┘         │ thumbnail_path  │   │
                                                          │ source_file     │   │
                                                          │ created_at      │   │
  ┌─────────────────┐         ┌─────────────────┐         └────────┬────────┘   │
  │ storage_configs │         │    locations    │                  │            │
  ├─────────────────┤         ├─────────────────┤                  │            │
  │ id (PK)         │         │ id (PK)         │                  │            │
  │ user_id (FK)    │         │ detection_id(FK)│◄─────────────────┘            │
  │ provider        │         │ latitude        │                               │
  │ name            │         │ longitude       │         ┌─────────────────┐   │
  │ config_json     │         │ altitude        │         │ bounding_boxes  │   │
  │ is_active       │         │ accuracy        │         ├─────────────────┤   │
  │ created_at      │         │ address         │         │ id (PK)         │   │
  └─────────────────┘         │ created_at      │         │ detection_id(FK)│◄──┘
                              └─────────────────┘         │ xmin            │
                                                          │ ymin            │
                                                          │ xmax            │
                                                          │ ymax            │
                                                          │ label           │
                                                          │ confidence      │
                                                          └─────────────────┘
```

### Table Definitions

```sql
-- Users table
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role ENUM('admin', 'analyst', 'viewer') DEFAULT 'viewer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Missions table
CREATE TABLE missions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    source_type ENUM('upload', 's3', 'gdrive', 'azure') NOT NULL,
    source_path VARCHAR(500),
    total_frames INT DEFAULT 0,
    processed_frames INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Detections table
CREATE TABLE detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    species VARCHAR(100) NOT NULL,
    count INT DEFAULT 1,
    confidence DECIMAL(4,3) NOT NULL,
    behavior VARCHAR(100),
    description TEXT,
    timestamp TIMESTAMP NOT NULL,
    frame_number INT,
    thumbnail_path VARCHAR(500),
    source_file VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    INDEX idx_species (species),
    INDEX idx_timestamp (timestamp),
    INDEX idx_confidence (confidence)
);

-- Locations table (for Google Maps integration)
CREATE TABLE locations (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL UNIQUE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    altitude DECIMAL(8, 2),
    accuracy DECIMAL(6, 2),
    address VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_coordinates (latitude, longitude),
    SPATIAL INDEX idx_geo (POINT(latitude, longitude))
);

-- Bounding boxes table
CREATE TABLE bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    xmin DECIMAL(5,4) NOT NULL,
    ymin DECIMAL(5,4) NOT NULL,
    xmax DECIMAL(5,4) NOT NULL,
    ymax DECIMAL(5,4) NOT NULL,
    label VARCHAR(100),
    confidence DECIMAL(4,3),
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE
);

-- Storage configurations table
CREATE TABLE storage_configs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    provider ENUM('s3', 'gdrive', 'azure', 'local') NOT NULL,
    name VARCHAR(100) NOT NULL,
    config_json JSON NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_provider_name (user_id, provider, name)
);
```

---

## Integration Points

### 1. Google Drive Integration

```python
# Configuration required:
{
    "client_id": "xxx.apps.googleusercontent.com",
    "client_secret": "xxx",
    "refresh_token": "xxx",
    "folder_id": "optional_folder_id"
}

# Scopes required:
- https://www.googleapis.com/auth/drive.readonly
- https://www.googleapis.com/auth/drive.metadata.readonly
```

### 2. AWS S3 Integration

```python
# Configuration required:
{
    "aws_access_key_id": "AKIA...",
    "aws_secret_access_key": "xxx",
    "region": "us-east-1",
    "bucket": "ecoscan-media"
}
```

### 3. Azure Blob Integration

```python
# Configuration required:
{
    "account_name": "ecoscanstore",
    "account_key": "xxx",
    "container": "drone-footage"
}
# Or using SAS token:
{
    "account_name": "ecoscanstore",
    "sas_token": "sv=2020-08-04&ss=b&srt=sco&sp=rl...",
    "container": "drone-footage"
}
```

### 4. Google Maps Integration

```python
# Configuration required:
{
    "maps_api_key": "AIza...",
    "geocoding_enabled": True
}

# Frontend SDK:
# Include in index.html:
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_KEY&libraries=visualization"></script>
```

### 5. Google Gemini AI Integration

```python
# Configuration required:
{
    "gemini_api_key": "AIza...",
    "model": "gemini-2.0-flash-exp",
    "max_output_tokens": 2048
}
```

---

## Security Considerations

### Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC): admin, analyst, viewer
- API rate limiting per user/IP

### Data Protection
- All API keys stored in environment variables / secret manager
- Media files encrypted at rest
- HTTPS required for all communications
- CORS configured for allowed origins only

### Audit Trail
- All API calls logged with user, timestamp, action
- Detection modifications tracked with history
- Export operations audited

---

## Deployment Architecture

### Development
```
┌─────────────────────────────────────────────────┐
│                  Local Machine                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ React    │  │ Flask    │  │ MySQL    │       │
│  │ :5173    │  │ :5000    │  │ :3306    │       │
│  └──────────┘  └──────────┘  └──────────┘       │
└─────────────────────────────────────────────────┘
```

### Production (Cloud)
```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLOUD DEPLOYMENT                                 │
│                                                                         │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐              │
│   │   CDN       │     │  Load       │     │   Cloud     │              │
│   │  (Static)   │     │  Balancer   │     │   SQL       │              │
│   │  Vercel/    │     │             │     │   (MySQL)   │              │
│   │  Netlify    │     └──────┬──────┘     └─────────────┘              │
│   └─────────────┘            │                                          │
│                              │                                          │
│                    ┌─────────┴─────────┐                                │
│                    │                   │                                │
│             ┌──────┴──────┐     ┌──────┴──────┐                         │
│             │  Flask App  │     │  Flask App  │                         │
│             │  (Pod 1)    │     │  (Pod 2)    │                         │
│             │  Cloud Run/ │     │  Cloud Run/ │                         │
│             │  K8s        │     │  K8s        │                         │
│             └─────────────┘     └─────────────┘                         │
│                                                                         │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐              │
│   │   Redis     │     │   Object    │     │   Secret    │              │
│   │   Cache     │     │   Storage   │     │   Manager   │              │
│   │             │     │   (S3/GCS)  │     │             │              │
│   └─────────────┘     └─────────────┘     └─────────────┘              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Summary

This system design provides a scalable, secure architecture for wildlife detection from drone footage with:

1. **Multi-provider storage support** (S3, Google Drive, Azure)
2. **AI-powered wildlife detection** (Google Gemini)
3. **Real-time location tracking** (Google Maps)
4. **Persistent storage** (MySQL)
5. **REST API** (Flask)
6. **Modern frontend** (React + Vite)

The architecture supports future enhancements like real-time streaming, mobile apps, and enterprise integrations.
