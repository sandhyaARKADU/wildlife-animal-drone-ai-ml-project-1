# EcoScan — Low-Level Design (LLD)

**Version**: 1.0  
**Date**: 2025-12-15

---

## 1. Introduction

This document provides detailed low-level design specifications for the EcoScan wildlife detection platform, including database schemas, API contracts, class designs, and implementation details.

---

## 2. Database Design

### 2.1 Complete Schema

```sql
-- =====================================================
-- DATABASE: ecoscan_db
-- =====================================================

CREATE DATABASE IF NOT EXISTS ecoscan_db
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE ecoscan_db;

-- =====================================================
-- TABLE: users
-- =====================================================
CREATE TABLE users (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(120) NOT NULL UNIQUE,
    username        VARCHAR(80) NOT NULL UNIQUE,
    password_hash   VARCHAR(256) NOT NULL,
    full_name       VARCHAR(150),
    organization    VARCHAR(200),
    role            ENUM('admin', 'analyst', 'viewer') DEFAULT 'analyst',
    is_active       BOOLEAN DEFAULT TRUE,
    is_verified     BOOLEAN DEFAULT FALSE,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login      DATETIME,
    
    INDEX idx_users_email (email),
    INDEX idx_users_username (username)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: missions
-- =====================================================
CREATE TABLE missions (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    uuid                    VARCHAR(36) NOT NULL UNIQUE,
    name                    VARCHAR(200) NOT NULL,
    description             TEXT,
    location_name           VARCHAR(200),
    latitude                DECIMAL(10, 8),
    longitude               DECIMAL(11, 8),
    area_km2                DECIMAL(10, 2),
    status                  ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    source_type             ENUM('s3', 'gcs', 'google_drive', 'azure', 'upload'),
    source_path             VARCHAR(500),
    frame_interval          INT DEFAULT 5,
    confidence_threshold    DECIMAL(3, 2) DEFAULT 0.50,
    target_species          JSON,
    total_media_count       INT DEFAULT 0,
    processed_count         INT DEFAULT 0,
    detection_count         INT DEFAULT 0,
    unique_species_count    INT DEFAULT 0,
    user_id                 INT NOT NULL,
    created_at              DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    started_at              DATETIME,
    completed_at            DATETIME,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_missions_uuid (uuid),
    INDEX idx_missions_user_status (user_id, status),
    INDEX idx_missions_created (created_at)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: media_assets
-- =====================================================
CREATE TABLE media_assets (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    uuid                VARCHAR(36) NOT NULL UNIQUE,
    filename            VARCHAR(255) NOT NULL,
    original_filename   VARCHAR(255),
    file_type           ENUM('image', 'video') NOT NULL,
    mime_type           VARCHAR(100),
    file_size           BIGINT,
    storage_type        ENUM('s3', 'gcs', 'google_drive', 'azure', 'local') NOT NULL,
    storage_path        VARCHAR(500) NOT NULL,
    storage_bucket      VARCHAR(200),
    thumbnail_path      VARCHAR(500),
    width               INT,
    height              INT,
    duration            DECIMAL(10, 3),
    fps                 DECIMAL(6, 2),
    latitude            DECIMAL(10, 8),
    longitude           DECIMAL(11, 8),
    altitude            DECIMAL(8, 2),
    captured_at         DATETIME,
    status              ENUM('pending', 'processing', 'completed', 'failed', 'skipped') DEFAULT 'pending',
    frames_extracted    INT DEFAULT 0,
    frames_processed    INT DEFAULT 0,
    error_message       TEXT,
    mission_id          INT NOT NULL,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    processed_at        DATETIME,
    
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    INDEX idx_media_uuid (uuid),
    INDEX idx_media_mission_status (mission_id, status)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: detections
-- =====================================================
CREATE TABLE detections (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    uuid                VARCHAR(36) NOT NULL UNIQUE,
    species             VARCHAR(100) NOT NULL,
    count               INT DEFAULT 1,
    confidence          DECIMAL(4, 3) NOT NULL,
    behavior            VARCHAR(200),
    description         TEXT,
    latitude            DECIMAL(10, 8),
    longitude           DECIMAL(11, 8),
    altitude            DECIMAL(8, 2),
    detection_time      DATETIME NOT NULL,
    frame_number        INT,
    frame_timestamp     DECIMAL(10, 3),
    model_version       VARCHAR(50),
    processing_time_ms  INT,
    is_verified         BOOLEAN DEFAULT FALSE,
    is_false_positive   BOOLEAN DEFAULT FALSE,
    notes               TEXT,
    mission_id          INT NOT NULL,
    media_asset_id      INT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
    FOREIGN KEY (media_asset_id) REFERENCES media_assets(id) ON DELETE SET NULL,
    INDEX idx_detections_uuid (uuid),
    INDEX idx_detections_species (species),
    INDEX idx_detections_mission (mission_id),
    INDEX idx_detections_time (detection_time),
    INDEX idx_detections_location (latitude, longitude)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: bounding_boxes
-- =====================================================
CREATE TABLE bounding_boxes (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    x_min           DECIMAL(6, 5) NOT NULL,
    y_min           DECIMAL(6, 5) NOT NULL,
    x_max           DECIMAL(6, 5) NOT NULL,
    y_max           DECIMAL(6, 5) NOT NULL,
    label           VARCHAR(100),
    confidence      DECIMAL(4, 3),
    detection_id    INT NOT NULL,
    
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE,
    INDEX idx_bbox_detection (detection_id)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: animal_locations
-- =====================================================
CREATE TABLE animal_locations (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    latitude        DECIMAL(10, 8) NOT NULL,
    longitude       DECIMAL(11, 8) NOT NULL,
    geohash         VARCHAR(12),
    species         VARCHAR(100) NOT NULL,
    count           INT DEFAULT 1,
    confidence      DECIMAL(4, 3),
    behavior        VARCHAR(200),
    observed_at     DATETIME NOT NULL,
    marker_color    VARCHAR(20),
    marker_icon     VARCHAR(50),
    cluster_id      VARCHAR(36),
    detection_id    INT,
    mission_id      INT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE SET NULL,
    FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE SET NULL,
    INDEX idx_locations_coords (latitude, longitude),
    INDEX idx_locations_geohash (geohash),
    INDEX idx_locations_species (species),
    INDEX idx_locations_time (observed_at),
    INDEX idx_locations_mission (mission_id)
) ENGINE=InnoDB;

-- =====================================================
-- SPATIAL INDEX (for optimized geo queries)
-- =====================================================
-- If using MySQL 8.0 with spatial extensions:
-- ALTER TABLE animal_locations ADD COLUMN location POINT;
-- UPDATE animal_locations SET location = ST_PointFromText(CONCAT('POINT(', longitude, ' ', latitude, ')'));
-- CREATE SPATIAL INDEX idx_locations_spatial ON animal_locations(location);
```

### 2.2 Entity Relationship Details

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ENTITY RELATIONSHIPS                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   users (1) ─────────────< missions (N)                                     │
│      │                        │                                              │
│      │                        │                                              │
│      │                        ├────────────< media_assets (N)               │
│      │                        │                  │                           │
│      │                        │                  │                           │
│      │                        ├────────────< detections (N)                 │
│      │                        │                  │                           │
│      │                        │                  ├───< bounding_boxes (N)   │
│      │                        │                  │                           │
│      │                        │                  │                           │
│      │                        └────────────< animal_locations (N)           │
│      │                                           │                           │
│      └───────────────────────────────────────────┘                          │
│                                                                              │
│   CARDINALITY:                                                              │
│   - 1 User has many Missions                                                │
│   - 1 Mission has many MediaAssets                                          │
│   - 1 Mission has many Detections                                           │
│   - 1 Mission has many AnimalLocations                                      │
│   - 1 MediaAsset belongs to 1 Mission                                       │
│   - 1 Detection belongs to 1 Mission                                        │
│   - 1 Detection has many BoundingBoxes                                      │
│   - 1 Detection may have 1 AnimalLocation                                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Class Diagrams

### 3.1 Model Classes

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          MODEL CLASSES                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────┐                                           │
│  │           User               │                                           │
│  ├──────────────────────────────┤                                           │
│  │ - id: int                    │                                           │
│  │ - email: str                 │                                           │
│  │ - username: str              │                                           │
│  │ - password_hash: str         │                                           │
│  │ - full_name: str             │                                           │
│  │ - organization: str          │                                           │
│  │ - role: Enum                 │                                           │
│  │ - is_active: bool            │                                           │
│  │ - created_at: datetime       │                                           │
│  │ - last_login: datetime       │                                           │
│  ├──────────────────────────────┤                                           │
│  │ + set_password(pwd: str)     │                                           │
│  │ + check_password(pwd: str)   │                                           │
│  │ + to_dict() -> dict          │                                           │
│  └──────────────────────────────┘                                           │
│                                                                              │
│  ┌──────────────────────────────┐                                           │
│  │          Mission             │                                           │
│  ├──────────────────────────────┤                                           │
│  │ - id: int                    │                                           │
│  │ - uuid: str                  │                                           │
│  │ - name: str                  │                                           │
│  │ - description: str           │                                           │
│  │ - location_name: str         │                                           │
│  │ - latitude: float            │                                           │
│  │ - longitude: float           │                                           │
│  │ - status: Enum               │                                           │
│  │ - source_type: Enum          │                                           │
│  │ - source_path: str           │                                           │
│  │ - frame_interval: int        │                                           │
│  │ - confidence_threshold: float│                                           │
│  │ - target_species: List[str]  │                                           │
│  │ - user_id: int (FK)          │                                           │
│  ├──────────────────────────────┤                                           │
│  │ + to_dict() -> dict          │                                           │
│  └──────────────────────────────┘                                           │
│                                                                              │
│  ┌──────────────────────────────┐                                           │
│  │        Detection             │                                           │
│  ├──────────────────────────────┤                                           │
│  │ - id: int                    │                                           │
│  │ - uuid: str                  │                                           │
│  │ - species: str               │                                           │
│  │ - count: int                 │                                           │
│  │ - confidence: float          │                                           │
│  │ - behavior: str              │                                           │
│  │ - description: str           │                                           │
│  │ - latitude: float            │                                           │
│  │ - longitude: float           │                                           │
│  │ - detection_time: datetime   │                                           │
│  │ - is_verified: bool          │                                           │
│  │ - mission_id: int (FK)       │                                           │
│  │ - media_asset_id: int (FK)   │                                           │
│  ├──────────────────────────────┤                                           │
│  │ + to_dict() -> dict          │                                           │
│  └──────────────────────────────┘                                           │
│                                                                              │
│  ┌──────────────────────────────┐                                           │
│  │       AnimalLocation         │                                           │
│  ├──────────────────────────────┤                                           │
│  │ - id: int                    │                                           │
│  │ - latitude: float            │                                           │
│  │ - longitude: float           │                                           │
│  │ - geohash: str               │                                           │
│  │ - species: str               │                                           │
│  │ - count: int                 │                                           │
│  │ - observed_at: datetime      │                                           │
│  │ - marker_color: str          │                                           │
│  │ - detection_id: int (FK)     │                                           │
│  │ - mission_id: int (FK)       │                                           │
│  ├──────────────────────────────┤                                           │
│  │ + to_dict() -> dict          │                                           │
│  │ + to_geojson_feature() -> {} │                                           │
│  │ + to_geojson_collection()    │                                           │
│  └──────────────────────────────┘                                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Service Classes

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SERVICE CLASSES                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────┐                    │
│  │              BaseStorageService (Abstract)          │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ + connect() -> bool                                 │                    │
│  │ + list_files(path, extensions, recursive) -> List   │                    │
│  │ + download_file(remote, local) -> bool              │                    │
│  │ + download_to_memory(remote) -> bytes               │                    │
│  │ + upload_file(local, remote, meta) -> str           │                    │
│  │ + upload_from_memory(data, remote, type) -> str     │                    │
│  │ + delete_file(remote) -> bool                       │                    │
│  │ + get_file_url(remote, expiry) -> str               │                    │
│  │ + file_exists(remote) -> bool                       │                    │
│  │ + get_file_metadata(remote) -> StorageFile          │                    │
│  └─────────────────────────────────────────────────────┘                    │
│                          △                                                   │
│                          │                                                   │
│    ┌─────────────────────┼─────────────────────┐                            │
│    │                     │                     │                            │
│  ┌─┴───────────┐  ┌──────┴──────┐  ┌──────────┴─┐  ┌─────────────┐         │
│  │S3Storage    │  │GCSStorage   │  │DriveStorage│  │AzureStorage │         │
│  │Service      │  │Service      │  │Service     │  │Service      │         │
│  ├─────────────┤  ├─────────────┤  ├────────────┤  ├─────────────┤         │
│  │- s3_client  │  │- gcs_client │  │- service   │  │- blob_client│         │
│  │- bucket     │  │- bucket     │  │- folder_id │  │- container  │         │
│  └─────────────┘  └─────────────┘  └────────────┘  └─────────────┘         │
│                                                                              │
│  ┌─────────────────────────────────────────────────────┐                    │
│  │                    AIService                        │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ - api_key: str                                      │                    │
│  │ - model: GenerativeModel                            │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ + analyze_image(data, options) -> Dict              │                    │
│  │ + batch_analyze(images, options) -> List[Dict]      │                    │
│  │ + get_species_summary(detections) -> Dict           │                    │
│  │ - _build_detection_prompt(sens, species) -> str     │                    │
│  └─────────────────────────────────────────────────────┘                    │
│                                                                              │
│  ┌─────────────────────────────────────────────────────┐                    │
│  │                 ProcessingService                   │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ - frame_interval: int                               │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ + extract_frames_from_video(data, interval) -> Gen  │                    │
│  │ + get_video_metadata(data) -> Dict                  │                    │
│  │ + process_image(data) -> Dict                       │                    │
│  │ + create_thumbnail(data, size) -> bytes             │                    │
│  │ + extract_gps_from_exif(data) -> Dict               │                    │
│  └─────────────────────────────────────────────────────┘                    │
│                                                                              │
│  ┌─────────────────────────────────────────────────────┐                    │
│  │                  StorageFactory                     │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ - _services: Dict[str, Type]                        │                    │
│  ├─────────────────────────────────────────────────────┤                    │
│  │ + get_service(type, **kwargs) -> BaseStorageService │                    │
│  │ + register_service(name, cls)                       │                    │
│  │ + get_supported_types() -> List[str]                │                    │
│  └─────────────────────────────────────────────────────┘                    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. API Specifications

### 4.1 Authentication APIs

#### POST /api/auth/login

**Request:**
```json
{
  "username": "analyst@example.com",
  "password": "securepassword123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "analyst@example.com",
    "username": "analyst",
    "full_name": "Jane Analyst",
    "organization": "Wildlife Research Institute",
    "role": "analyst",
    "is_active": true,
    "created_at": "2025-12-01T10:00:00Z",
    "last_login": "2025-12-15T08:30:00Z"
  }
}
```

### 4.2 Mission APIs

#### POST /api/missions/

**Request:**
```json
{
  "name": "Serengeti Survey Q4 2025",
  "description": "Quarterly wildlife population survey of the northern sector",
  "location_name": "Serengeti National Park - North",
  "latitude": -2.3333,
  "longitude": 34.8333,
  "source_type": "s3",
  "source_path": "surveys/serengeti-q4-2025/",
  "frame_interval": 5,
  "confidence_threshold": 0.6,
  "target_species": ["Lion", "Elephant", "Zebra", "Giraffe"]
}
```

**Response (201):**
```json
{
  "message": "Mission created successfully",
  "mission": {
    "id": 42,
    "uuid": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Serengeti Survey Q4 2025",
    "description": "Quarterly wildlife population survey of the northern sector",
    "location": {
      "name": "Serengeti National Park - North",
      "latitude": -2.3333,
      "longitude": 34.8333,
      "area_km2": null
    },
    "status": "pending",
    "source_type": "s3",
    "source_path": "surveys/serengeti-q4-2025/",
    "settings": {
      "frame_interval": 5,
      "confidence_threshold": 0.6,
      "target_species": ["Lion", "Elephant", "Zebra", "Giraffe"]
    },
    "stats": {
      "total_media": 0,
      "processed": 0,
      "detections": 0,
      "unique_species": 0
    },
    "created_at": "2025-12-15T10:00:00Z",
    "started_at": null,
    "completed_at": null,
    "user_id": 1
  }
}
```

### 4.3 Detection APIs

#### GET /api/detections/?mission_id=xxx&species=Lion&min_confidence=0.7

**Response (200):**
```json
{
  "detections": [
    {
      "id": 1234,
      "uuid": "660e8400-e29b-41d4-a716-446655440001",
      "species": "Lion",
      "count": 3,
      "confidence": 0.92,
      "behavior": "resting",
      "description": "Pride of lions resting under acacia tree",
      "location": {
        "latitude": -2.3456,
        "longitude": 34.8765,
        "altitude": 1520.5
      },
      "detection_time": "2025-12-15T14:30:00Z",
      "frame_info": {
        "frame_number": 150,
        "frame_timestamp": 25.0
      },
      "verification": {
        "is_verified": true,
        "is_false_positive": false,
        "notes": "Confirmed by field team"
      },
      "bounding_boxes": [
        {
          "id": 1,
          "x_min": 0.15,
          "y_min": 0.30,
          "x_max": 0.45,
          "y_max": 0.70,
          "label": "Adult male lion",
          "confidence": 0.95
        },
        {
          "id": 2,
          "x_min": 0.50,
          "y_min": 0.35,
          "x_max": 0.75,
          "y_max": 0.65,
          "label": "Adult female lion",
          "confidence": 0.91
        }
      ],
      "mission_id": 42,
      "media_asset_id": 567,
      "created_at": "2025-12-15T14:31:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 50,
    "total": 127,
    "pages": 3
  }
}
```

### 4.4 Storage APIs

#### POST /api/storage/browse

**Request:**
```json
{
  "provider": "s3",
  "path": "surveys/serengeti-q4-2025/",
  "recursive": false,
  "media_only": true
}
```

**Response (200):**
```json
{
  "provider": "s3",
  "path": "surveys/serengeti-q4-2025/",
  "files": [
    {
      "name": "DJI_0001.MP4",
      "path": "surveys/serengeti-q4-2025/DJI_0001.MP4",
      "size": 524288000,
      "mime_type": "video/mp4",
      "modified_at": "2025-12-14T16:00:00Z",
      "metadata": {"etag": "\"abc123\""}
    },
    {
      "name": "IMG_001.JPG",
      "path": "surveys/serengeti-q4-2025/IMG_001.JPG",
      "size": 5242880,
      "mime_type": "image/jpeg",
      "modified_at": "2025-12-14T16:05:00Z",
      "metadata": {"etag": "\"def456\""}
    }
  ],
  "count": 2
}
```

### 4.5 Maps APIs

#### GET /api/maps/geojson?days=7&species=Lion

**Response (200):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [34.8765, -2.3456]
      },
      "properties": {
        "id": 1001,
        "species": "Lion",
        "count": 3,
        "confidence": 0.92,
        "behavior": "resting",
        "observed_at": "2025-12-15T14:30:00Z",
        "marker_color": "#f59e0b",
        "marker_icon": "lion"
      }
    },
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [34.8800, -2.3500]
      },
      "properties": {
        "id": 1002,
        "species": "Lion",
        "count": 1,
        "confidence": 0.85,
        "behavior": "walking",
        "observed_at": "2025-12-15T16:45:00Z",
        "marker_color": "#f59e0b",
        "marker_icon": "lion"
      }
    }
  ]
}
```

#### GET /api/maps/track/Lion?days=7

**Response (200):**
```json
{
  "species": "Lion",
  "period_days": 7,
  "track": [
    {
      "latitude": -2.3456,
      "longitude": 34.8765,
      "observed_at": "2025-12-10T08:00:00Z",
      "count": 3,
      "behavior": "hunting"
    },
    {
      "latitude": -2.3460,
      "longitude": 34.8770,
      "observed_at": "2025-12-11T14:30:00Z",
      "count": 3,
      "behavior": "resting"
    },
    {
      "latitude": -2.3500,
      "longitude": 34.8800,
      "observed_at": "2025-12-15T16:45:00Z",
      "count": 1,
      "behavior": "walking"
    }
  ],
  "geojson": {
    "type": "Feature",
    "geometry": {
      "type": "LineString",
      "coordinates": [
        [34.8765, -2.3456],
        [34.8770, -2.3460],
        [34.8800, -2.3500]
      ]
    },
    "properties": {
      "species": "Lion",
      "point_count": 3
    }
  },
  "point_count": 3
}
```

---

## 5. Algorithm Details

### 5.1 Frame Extraction Algorithm

```python
def extract_frames_from_video(video_data, interval_seconds=5, max_frames=None):
    """
    Extract frames from video at specified interval.
    
    Algorithm:
    1. Write video bytes to temporary file (cv2 requires file path)
    2. Open video capture
    3. Get video properties (FPS, total frames)
    4. Calculate frame interval based on FPS and time interval
    5. Iterate through frames, yield at interval
    6. Convert BGR to RGB
    7. Encode as JPEG
    8. Clean up temp file
    
    Time Complexity: O(n) where n = total frames
    Space Complexity: O(1) for streaming, O(m) for max_frames limit
    """
    
    # Calculate frame skip interval
    fps = video.get(cv2.CAP_PROP_FPS)
    frame_interval = int(fps * interval_seconds)
    
    frame_count = 0
    extracted_count = 0
    
    while True:
        ret, frame = video.read()
        if not ret:
            break
        
        if frame_count % frame_interval == 0:
            # Convert BGR -> RGB
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Encode to JPEG
            pil_image = Image.fromarray(frame_rgb)
            buffer = io.BytesIO()
            pil_image.save(buffer, format='JPEG', quality=85)
            
            yield {
                'frame_data': buffer.getvalue(),
                'frame_number': frame_count,
                'timestamp': frame_count / fps
            }
            
            extracted_count += 1
            if max_frames and extracted_count >= max_frames:
                break
        
        frame_count += 1
```

### 5.2 Geospatial Clustering Algorithm

```python
def cluster_locations(locations, precision=4):
    """
    Cluster nearby locations using coordinate rounding.
    
    Algorithm (simple grid-based):
    1. Round coordinates to specified precision
    2. Group by rounded coordinates
    3. Aggregate counts and species per cluster
    
    For production, use:
    - Geohash: Better for large datasets, O(1) lookup
    - H3 (Uber): Hexagonal grid, better for visualization
    - DBSCAN: Density-based, handles irregular clusters
    
    precision=4 gives ~11m resolution
    precision=3 gives ~110m resolution
    precision=2 gives ~1.1km resolution
    """
    
    clusters = {}
    
    for location in locations:
        # Round to precision
        lat_key = round(location.latitude, precision)
        lng_key = round(location.longitude, precision)
        key = (lat_key, lng_key)
        
        if key not in clusters:
            clusters[key] = {
                'lat': lat_key,
                'lng': lng_key,
                'count': 0,
                'total_animals': 0,
                'species': set()
            }
        
        clusters[key]['count'] += 1
        clusters[key]['total_animals'] += location.count
        clusters[key]['species'].add(location.species)
    
    return list(clusters.values())
```

### 5.3 Species Color Assignment

```python
def get_species_color(species):
    """
    Assign consistent color to species for map markers.
    
    Algorithm:
    1. Hash species name (case-insensitive)
    2. Map hash to color palette index
    3. Return hex color
    
    This ensures same species always gets same color across sessions.
    """
    
    COLORS = [
        '#10b981',  # Emerald (Lion)
        '#3b82f6',  # Blue (Elephant)
        '#f59e0b',  # Amber (Giraffe)
        '#ef4444',  # Red (Buffalo)
        '#8b5cf6',  # Violet (Zebra)
        '#ec4899',  # Pink (Flamingo)
        '#06b6d4',  # Cyan (Hippo)
        '#84cc16',  # Lime (Crocodile)
    ]
    
    # Use hash for consistent assignment
    index = hash(species.lower()) % len(COLORS)
    return COLORS[index]
```

---

## 6. Error Handling

### 6.1 Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": [
      {
        "field": "confidence_threshold",
        "message": "Must be between 0 and 1"
      }
    ]
  },
  "request_id": "req_abc123",
  "timestamp": "2025-12-15T10:00:00Z"
}
```

### 6.2 Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Missing or invalid auth token |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource conflict (duplicate) |
| `RATE_LIMITED` | 429 | Too many requests |
| `STORAGE_ERROR` | 500 | Storage provider error |
| `AI_ERROR` | 503 | AI service unavailable |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 7. Security Implementation

### 7.1 Password Hashing

```python
from werkzeug.security import generate_password_hash, check_password_hash

class User(db.Model):
    password_hash = db.Column(db.String(256))
    
    def set_password(self, password):
        # Uses pbkdf2:sha256 with salt
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
```

### 7.2 JWT Token Structure

```
Header:
{
  "alg": "HS256",
  "typ": "JWT"
}

Payload (Access Token):
{
  "sub": 1,                    // User ID
  "iat": 1702630800,          // Issued at
  "exp": 1702634400,          // Expires (1 hour)
  "type": "access"
}

Payload (Refresh Token):
{
  "sub": 1,
  "iat": 1702630800,
  "exp": 1705222800,          // Expires (30 days)
  "type": "refresh"
}
```

---

## 8. Configuration Management

### 8.1 Environment Variables

```bash
# Required
DATABASE_URL=mysql+pymysql://user:pass@host:3306/ecoscan_db
SECRET_KEY=<random-256-bit-key>
JWT_SECRET_KEY=<random-256-bit-key>
GEMINI_API_KEY=<google-ai-api-key>

# Optional - Storage Providers
AWS_ACCESS_KEY_ID=<aws-key>
AWS_SECRET_ACCESS_KEY=<aws-secret>
AWS_S3_BUCKET=ecoscan-media

GCS_BUCKET=ecoscan-media
GCS_CREDENTIALS_FILE=/path/to/credentials.json

GOOGLE_DRIVE_CREDENTIALS_FILE=/path/to/drive-creds.json
GOOGLE_DRIVE_FOLDER_ID=<folder-id>

AZURE_STORAGE_CONNECTION_STRING=<connection-string>
AZURE_CONTAINER_NAME=ecoscan-media

# Optional - Maps
GOOGLE_MAPS_API_KEY=<maps-api-key>

# Optional - Background Jobs
CELERY_BROKER_URL=redis://localhost:6379/0
```

---

## 9. Testing Strategy

### 9.1 Test Categories

| Category | Tools | Coverage Target |
|----------|-------|-----------------|
| Unit Tests | pytest | 80% |
| Integration Tests | pytest + fixtures | API endpoints |
| E2E Tests | Playwright | Critical flows |
| Load Tests | Locust | Performance |

### 9.2 Sample Unit Test

```python
import pytest
from app.services.storage import StorageFactory

def test_storage_factory_returns_s3_service():
    service = StorageFactory.get_service('s3')
    assert service.__class__.__name__ == 'S3StorageService'

def test_storage_factory_raises_for_unknown_type():
    with pytest.raises(ValueError) as exc_info:
        StorageFactory.get_service('unknown')
    assert 'Unsupported storage type' in str(exc_info.value)
```

---

## 10. Appendix

### 10.1 GeoJSON Specification Reference

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [longitude, latitude]  // Note: lon, lat order
      },
      "properties": {
        // Custom properties
      }
    }
  ]
}
```

### 10.2 Supported MIME Types

| Category | Extensions | MIME Types |
|----------|------------|------------|
| Images | .jpg, .jpeg | image/jpeg |
| | .png | image/png |
| | .gif | image/gif |
| | .webp | image/webp |
| Videos | .mp4 | video/mp4 |
| | .avi | video/x-msvideo |
| | .mov | video/quicktime |
| | .mkv | video/x-matroska |
| | .webm | video/webm |

