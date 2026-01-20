# EcoScan Drone AI - Database Schema

## Core Tables

### User
```sql
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Mission
```sql
CREATE TABLE missions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    source_type VARCHAR(50),  -- 'upload', 'storage', 'stream'
    status VARCHAR(50) DEFAULT 'pending',  -- 'pending', 'processing', 'completed', 'failed'
    processed_frames INT DEFAULT 0,
    total_frames INT DEFAULT 0,
    started_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Detection
```sql
CREATE TABLE detections (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    species VARCHAR(100),      -- Primary detected species/object
    count INT DEFAULT 0,       -- Object count
    confidence FLOAT,          -- 0.0 - 1.0
    behavior VARCHAR(255),     -- Observed behavior
    description TEXT,          -- Scene description (legacy)
    scene_summary TEXT,        -- Comprehensive scene summary
    ecological_assessment TEXT,
    primary_objects JSON,      -- Structured object data
    environment JSON,          -- Environment details
    notable_features JSON,     -- Array of notable features
    analysis_mode VARCHAR(50), -- 'ml', 'llm', 'hybrid'
    decision_method VARCHAR(50),
    image_complexity FLOAT,
    source_file VARCHAR(255),
    frame_number INT,          -- For video frames
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id)
);
```

### BoundingBox
```sql
CREATE TABLE bounding_boxes (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    xmin FLOAT NOT NULL,
    ymin FLOAT NOT NULL,
    xmax FLOAT NOT NULL,
    ymax FLOAT NOT NULL,
    label VARCHAR(100),
    confidence FLOAT,
    category VARCHAR(50),  -- 'animal', 'person', 'vehicle', etc.
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE
);
```

### Location
```sql
CREATE TABLE locations (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NOT NULL,
    latitude FLOAT,
    longitude FLOAT,
    altitude FLOAT,
    accuracy FLOAT,
    source VARCHAR(50),  -- 'gps', 'exif', 'manual'
    FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE
);
```

### EnvironmentAnalysis
```sql
CREATE TABLE environment_analyses (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    detection_id VARCHAR(36),
    scene_summary TEXT,
    ecological_assessment TEXT,
    confidence FLOAT,
    primary_objects JSON,
    environment JSON,
    notable_features JSON,
    ecosystem_health_score FLOAT,
    ecosystem_threats JSON,
    ecosystem_positive_indicators JSON,
    human_impact_presence BOOLEAN,
    human_impact_types JSON,
    human_impact_severity VARCHAR(50),
    source_file VARCHAR(255),
    analysis_mode VARCHAR(50),
    sensitivity VARCHAR(50),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id)
);
```

### EnvironmentComparison
```sql
CREATE TABLE environment_comparisons (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36) NOT NULL,
    analysis_id_1 VARCHAR(36),
    analysis_id_2 VARCHAR(36),
    comparison_result JSON,
    changes_detected JSON,
    similarity_score FLOAT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id)
);
```

### StorageConfig
```sql
CREATE TABLE storage_configs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    provider VARCHAR(50) NOT NULL,  -- 's3', 'azure', 'gdrive', 'gcs', 'local'
    name VARCHAR(255) NOT NULL,
    config_encrypted TEXT,  -- Encrypted JSON config
    is_active BOOLEAN DEFAULT TRUE,
    last_synced DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY unique_user_provider_name (user_id, provider, name)
);
```

### BatchJob
```sql
CREATE TABLE batch_jobs (
    id VARCHAR(36) PRIMARY KEY,
    mission_id VARCHAR(36),
    storage_config_id VARCHAR(36),
    status VARCHAR(50) DEFAULT 'pending',  -- 'pending', 'processing', 'completed', 'failed', 'cancelled'
    total_files INT DEFAULT 0,
    processed_files INT DEFAULT 0,
    failed_files INT DEFAULT 0,
    errors JSON,
    started_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id),
    FOREIGN KEY (storage_config_id) REFERENCES storage_configs(id)
);
```

## JSON Field Structures

### primary_objects
```json
{
  "animals": [
    {"species": "deer", "count": 3, "behavior": "grazing", "confidence": 0.89}
  ],
  "trees": {
    "total_count": 50,
    "types": [{"tree_type": "oak", "count": 30}],
    "density": "moderate"
  },
  "objects": [
    {"name": "vehicle", "category": "vehicle", "count": 1}
  ],
  "people": [
    {"count": 2, "activity": "walking"}
  ],
  "text_detected": [
    {"text": "PARK", "type": "sign"}
  ]
}
```

### environment
```json
{
  "scene_type": "forest",
  "location_type": "outdoor",
  "terrain_type": "hilly",
  "vegetation_coverage": "dense",
  "weather_visible": "clear",
  "lighting": "daylight",
  "water_bodies": [
    {"type": "stream", "size": "small", "condition": "clear"}
  ],
  "ecosystem_health": {
    "overall_score": 0.85,
    "threats": ["erosion"],
    "positive_indicators": ["diverse wildlife"]
  },
  "human_impact": {
    "presence": false,
    "types": [],
    "severity": null
  }
}
```
