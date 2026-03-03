"""
EcoScan Drone AI - Database Models
Defines SQLAlchemy ORM models for all database tables
"""
import uuid
from datetime import datetime
import json
from sqlalchemy import (
    Column, String, Integer, Boolean, DateTime, ForeignKey, 
    Float, Text, Enum, JSON
)
from sqlalchemy.types import TypeDecorator
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(100))
    role = Column(Enum("admin", "analyst", "viewer"), default="viewer", index=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    missions = relationship("Mission", back_populates="user")
    storage_configs = relationship("StorageConfig", back_populates="user")


class Mission(Base):
    __tablename__ = "missions"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    status = Column(Enum("pending", "queued", "processing", "completed", "failed", "cancelled"),
                    default="pending", index=True)
    source_type = Column(Enum("upload", "s3", "gdrive", "azure", "gcs", "local"), 
                        default="upload", nullable=False)
    source_path = Column(String(500))
    total_frames = Column(Integer, default=0)
    processed_frames = Column(Integer, default=0)
    error_message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="missions")
    detections = relationship("Detection", back_populates="mission", cascade="all, delete-orphan")
    mangrove_detections = relationship("MangroveDetection", back_populates="mission", cascade="all, delete-orphan")
    media_assets = relationship("MediaAsset", back_populates="mission", cascade="all, delete-orphan")


class Detection(Base):
    __tablename__ = "detections"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(36), ForeignKey("missions.id"), nullable=False, index=True)
    batch_job_id = Column(String(36), ForeignKey("batch_jobs.id"), index=True)
    species = Column(String(100), nullable=False, index=True)
    count = Column(Integer, default=1)
    confidence = Column(Float, nullable=False, index=True)
    behavior = Column(String(100))
    description = Column(Text)
    scene_brief = Column(Text)
    scene_classification = Column(String(100))
    scene_summary = Column(Text)
    ecological_assessment = Column(Text)
    primary_objects = Column(JSON)
    environment = Column(JSON)
    notable_features = Column(JSON)
    high_confidence_counts = Column(JSON)
    objects_count = Column(Integer)
    detected_categories = Column(JSON)
    analysis_mode = Column(String(20), default="llm", index=True)
    decision_method = Column(String(20), nullable=True)
    image_complexity = Column(Float, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    frame_number = Column(Integer)
    thumbnail_path = Column(String(500))
    source_file = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    # New generalized fields
    scene_overview = Column(Text)
    time_of_day = Column(String(100))
    lighting_conditions = Column(String(100))
    scene_explanation = Column(Text)
    detected_objects = Column(JSON)
    anomalies = Column(JSON)
    
    # Relationships
    mission = relationship("Mission", back_populates="detections")
    batch_job = relationship("BatchJob")
    location = relationship("Location", back_populates="detection", uselist=False, cascade="all, delete-orphan")
    bounding_boxes = relationship("BoundingBox", back_populates="detection", cascade="all, delete-orphan")
    
    def to_dict(self, include_boxes=False, include_location=False):
        """Convert detection to dictionary for API response."""
        data = {
            "id": self.id,
            "mission_id": self.mission_id,
            "batch_job_id": self.batch_job_id,
            "species": self.species,
            "count": self.count,
            "confidence": self.confidence,
            "behavior": self.behavior,
            "description": self.description,
            "scene_brief": self.scene_brief,
            "scene_classification": self.scene_classification,
            "scene_summary": self.scene_summary,
            "ecological_assessment": self.ecological_assessment,
            "primary_objects": self.primary_objects,
            "environment": self.environment,
            "notable_features": self.notable_features,
            "high_confidence_counts": self.high_confidence_counts,
            "objects_count": self.objects_count,
            "detected_categories": self.detected_categories,
            "analysis_mode": self.analysis_mode,
            "decision_method": self.decision_method,
            "image_complexity": self.image_complexity,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "frame_number": self.frame_number,
            "thumbnail_path": self.thumbnail_path,
            "source_file": self.source_file,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "scene_overview": self.scene_overview,
            "time_of_day": self.time_of_day,
            "lighting_conditions": self.lighting_conditions,
            "scene_explanation": self.scene_explanation,
            "detected_objects": self.detected_objects,
            "anomalies": self.anomalies
        }
        
        if include_boxes and self.bounding_boxes:
            data["bounding_boxes"] = [
                {
                    "id": bbox.id,
                    "xmin": bbox.xmin,
                    "ymin": bbox.ymin,
                    "xmax": bbox.xmax,
                    "ymax": bbox.ymax,
                    "confidence": bbox.confidence,
                    "label": bbox.label
                }
                for bbox in self.bounding_boxes
            ]
            
        if include_location and self.location:
            data["location"] = {
                "id": self.location.id,
                "latitude": self.location.latitude,
                "longitude": self.location.longitude,
                "altitude": self.location.altitude,
                "accuracy": self.location.accuracy,
                "heading": self.location.heading,
                "address": self.location.address,
                "region": self.location.region,
                "country": self.location.country,
                "created_at": self.location.created_at.isoformat() if self.location.created_at else None
            }
            
        return data


class BoundingBox(Base):
    __tablename__ = "bounding_boxes"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    detection_id = Column(String(36), ForeignKey("detections.id"), nullable=False, index=True)
    # DB schema uses xmin/xmax/ymin/ymax and label (see database/init.sql)
    xmin = Column('xmin', Float, nullable=False)
    ymin = Column('ymin', Float, nullable=False)
    xmax = Column('xmax', Float, nullable=False)
    ymax = Column('ymax', Float, nullable=False)
    confidence = Column(Float, nullable=False)
    label = Column('label', String(100), nullable=False, index=True)
    
    # Relationships
    detection = relationship("Detection", back_populates="bounding_boxes")

    # Compatibility properties so other code can continue to use x/y/width/height/object_class
    @property
    def x(self) -> float:
        return float(self.xmin or 0)

    @x.setter
    def x(self, value: float):
        self.xmin = value

    @property
    def y(self) -> float:
        return float(self.ymin or 0)

    @y.setter
    def y(self, value: float):
        self.ymin = value

    @property
    def width(self) -> float:
        try:
            return float((self.xmax or 0) - (self.xmin or 0))
        except Exception:
            return 0.0

    @width.setter
    def width(self, value: float):
        # set xmax based on xmin + width
        self.xmax = (self.xmin or 0) + (value or 0)

    @property
    def height(self) -> float:
        try:
            return float((self.ymax or 0) - (self.ymin or 0))
        except Exception:
            return 0.0

    @height.setter
    def height(self, value: float):
        # set ymax based on ymin + height
        self.ymax = (self.ymin or 0) + (value or 0)

    @property
    def object_class(self) -> str:
        return self.label or ''

    @object_class.setter
    def object_class(self, value: str):
        self.label = value


class Location(Base):
    __tablename__ = "locations"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    detection_id = Column(String(36), ForeignKey("detections.id"), nullable=False, unique=True, index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    altitude = Column(Float)
    accuracy = Column(Float)
    heading = Column(Float)
    address = Column(String(500))
    region = Column(String(100))
    country = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    detection = relationship("Detection", back_populates="location")


class EnvironmentAnalysis(Base):
    __tablename__ = "environment_analysis"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    detection_id = Column(String(36), ForeignKey("detections.id"), nullable=False, unique=True, index=True)
    weather = Column(String(100))
    temperature = Column(Float)
    humidity = Column(Float)
    lighting = Column(String(100))
    vegetation_index = Column(Float)
    soil_quality = Column(String(100))
    water_quality = Column(String(100))
    air_quality = Column(String(100))
    wind_speed = Column(Float)
    precipitation = Column(Float)
    ecological_score = Column(Float)
    habitat_suitability = Column(String(100))
    environmental_notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'detection_id': self.detection_id,
            'weather': self.weather,
            'temperature': self.temperature,
            'humidity': self.humidity,
            'lighting': self.lighting,
            'vegetation_index': self.vegetation_index,
            'soil_quality': self.soil_quality,
            'water_quality': self.water_quality,
            'air_quality': self.air_quality,
            'wind_speed': self.wind_speed,
            'precipitation': self.precipitation,
            'ecological_score': self.ecological_score,
            'habitat_suitability': self.habitat_suitability,
            'environmental_notes': self.environmental_notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class StorageConfig(Base):
    __tablename__ = "storage_configs"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), index=True)
    provider = Column(Enum("s3", "gdrive", "azure", "gcs"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    config_encrypted = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    last_synced = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="storage_configs")
    batch_jobs = relationship("BatchJob", back_populates="storage_config")


class BatchJob(Base):
    __tablename__ = "batch_jobs"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    created_by = Column(String(36), nullable=False, index=True)
    mission_id = Column(String(36), ForeignKey("missions.id"), index=True)
    storage_config_id = Column(String(36), ForeignKey("storage_configs.id"), index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    status = Column(Enum("pending", "queued", "processing", "completed", "failed", "cancelled"),
                    default="pending", index=True)
    job_type = Column(Enum("analysis", "training", "backup"), 
                     default="analysis", index=True)
    source_type = Column(Enum("local", "local_upload", "s3", "s3_import", "gdrive", "azure", "gcs"), 
                          default="local", nullable=False)
    storage_path = Column(String(500))
    # Custom JSON type to handle non-string JSON values
    class CustomJSON(TypeDecorator):
        impl = Text

        def process_bind_param(self, value, dialect):
            if value is None:
                return None
            if isinstance(value, str):
                # If it's a string, try to parse it as JSON first to avoid double encoding
                try:
                    json.loads(value)  # Check if it's valid JSON
                    return value
                except json.JSONDecodeError:
                    return json.dumps(value)
            elif isinstance(value, (dict, list, int, float, bool)):
                return json.dumps(value)
            return None

        def process_result_value(self, value, dialect):
            if value is not None:
                try:
                    if isinstance(value, (str, bytes, bytearray)):
                        return json.loads(value)
                    return value
                except (json.JSONDecodeError, TypeError):
                    return value
            return value

    config_extensions = Column(CustomJSON)
    total_files = Column(Integer, default=0)
    image_count = Column(Integer, default=0)
    video_count = Column(Integer, default=0)
    total_items = Column(Integer, default=0)
    processed_files = Column(Integer, default=0)
    failed_files = Column(CustomJSON)
    error_count = Column(Integer, default=0)
    detection_count = Column(Integer, default=0)
    progress_percent = Column(Float, default=0.0)
    current_file = Column(String(500))
    video_frames_total = Column(Integer, default=0)
    video_frames_processed = Column(Integer, default=0)
    error_message = Column(Text)
    analysis_options = Column(CustomJSON)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    celery_task_id = Column(String(100), index=True)
    
    # Relationships
    storage_config = relationship("StorageConfig", back_populates="batch_jobs")
    detections = relationship("Detection", back_populates="batch_job")
    mission = relationship("Mission")


class BatchJobResult(Base):
    __tablename__ = "batch_job_results"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    batch_job_id = Column(String(36), ForeignKey("batch_jobs.id"), nullable=False, index=True)
    summary = Column(BatchJob.CustomJSON)
    statistics = Column(BatchJob.CustomJSON)
    categories_found = Column(BatchJob.CustomJSON)
    top_detections = Column(BatchJob.CustomJSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationship
    batch_job = relationship("BatchJob")


class MangroveDetection(Base):
    __tablename__ = "mangrove_detections"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(36), ForeignKey("missions.id"), nullable=False, index=True)
    batch_job_id = Column(String(36), ForeignKey("batch_jobs.id"), index=True)
    species = Column(String(100), nullable=False, index=True)
    count = Column(Integer, default=1)
    confidence = Column(Float, nullable=False, index=True)
    health_assessment = Column(String(100))
    canopy_coverage = Column(Float)
    density = Column(Float)
    age_category = Column(String(100))
    location = Column(JSON)
    environmental_conditions = Column(JSON)
    description = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    frame_number = Column(Integer)
    thumbnail_path = Column(String(500))
    source_file = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    mission = relationship("Mission", back_populates="mangrove_detections")
    batch_job = relationship("BatchJob")


class MediaAsset(Base):
    __tablename__ = "media_assets"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(36), ForeignKey("missions.id"), nullable=False, index=True)
    batch_job_id = Column(String(36), ForeignKey("batch_jobs.id"), index=True)
    file_path = Column(String(500), nullable=False)
    file_type = Column(Enum("image", "video"), nullable=False, index=True)
    file_size = Column(Integer)
    duration = Column(Float)  # For videos
    frame_count = Column(Integer)  # For videos
    thumbnail_path = Column(String(500))
    file_metadata = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    mission = relationship("Mission", back_populates="media_assets")
    batch_job = relationship("BatchJob")


class PlantationDetection(Base):
    __tablename__ = "plantation_detections"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(36), ForeignKey("missions.id"), nullable=False, index=True)
    batch_job_id = Column(String(36), ForeignKey("batch_jobs.id"), index=True)
    crop_type = Column(String(100), nullable=False, index=True)
    health_status = Column(String(100))
    density = Column(Float)
    yield_estimation = Column(Float)
    disease_identification = Column(String(255))
    growth_stage = Column(String(100))
    irrigation_status = Column(String(100))
    location = Column(JSON)
    environmental_conditions = Column(JSON)
    description = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    frame_number = Column(Integer)
    thumbnail_path = Column(String(500))
    source_file = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    mission = relationship("Mission")
    batch_job = relationship("BatchJob")


# =============================================================================
# ORGANIZATION MODELS
# =============================================================================

class Organization(Base):
    __tablename__ = "organizations"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False, index=True)
    slug = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text)
    tier = Column(String(50), default="free", index=True)
    monthly_image_limit = Column(Integer, default=1000)
    monthly_video_minutes_limit = Column(Integer, default=60)
    max_users = Column(Integer, default=5)
    max_storage_gb = Column(Integer, default=10)
    features = Column(JSON, default=lambda: [])
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    members = relationship("OrganizationMember", back_populates="organization")
    api_keys = relationship("APIKey", back_populates="organization")
    usage_records = relationship("UsageRecord", back_populates="organization")


class OrganizationMember(Base):
    __tablename__ = "organization_members"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String(36), ForeignKey("organizations.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String(50), default="member")  # owner, admin, member
    status = Column(String(50), default="active")  # active, invited, suspended
    joined_at = Column(DateTime, default=datetime.utcnow)
    invited_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    organization = relationship("Organization", back_populates="members")
    user = relationship("User")


class APIKey(Base):
    __tablename__ = "api_keys"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String(36), ForeignKey("organizations.id"), nullable=False, index=True)
    created_by = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    key_prefix = Column(String(16), nullable=False, unique=True, index=True)
    key_hash = Column(String(255), nullable=False)
    scopes = Column(JSON, default=lambda: ["read"])
    rate_limit_per_minute = Column(Integer, default=60)
    expires_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    organization = relationship("Organization", back_populates="api_keys")
    creator = relationship("User")


class UsageRecord(Base):
    __tablename__ = "usage_records"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id = Column(String(36), ForeignKey("organizations.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    api_key_id = Column(String(36), ForeignKey("api_keys.id"), nullable=True, index=True)
    endpoint = Column(String(255), nullable=False, index=True)
    method = Column(String(10), nullable=False)
    status_code = Column(Integer, nullable=False)
    request_size = Column(Integer, nullable=True)
    response_size = Column(Integer, nullable=True)
    processing_time = Column(Float, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    user_agent = Column(String(500), nullable=True)
    ip_address = Column(String(45), nullable=True)
    
    # Relationships
    organization = relationship("Organization", back_populates="usage_records")
    user = relationship("User")
    api_key = relationship("APIKey")


class EnvironmentComparison(Base):
    __tablename__ = "environment_comparisons"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(36), ForeignKey("missions.id"), index=True)
    analysis1_id = Column(String(36), ForeignKey("environment_analysis.id"), nullable=False)
    analysis2_id = Column(String(36), ForeignKey("environment_analysis.id"), nullable=False)
    label1 = Column(String(100), default="Before")
    label2 = Column(String(100), default="After")
    changes = Column(JSON)
    summary = Column(Text)
    overall_change_score = Column(Float)
    change_categories = Column(JSON)
    source_file1 = Column(String(255))
    source_file2 = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    mission = relationship("Mission")
    analysis1 = relationship("EnvironmentAnalysis", foreign_keys=[analysis1_id])
    analysis2 = relationship("EnvironmentAnalysis", foreign_keys=[analysis2_id])
    
    def to_dict(self):
        return {
            'id': self.id,
            'mission_id': self.mission_id,
            'analysis1_id': self.analysis1_id,
            'analysis2_id': self.analysis2_id,
            'label1': self.label1,
            'label2': self.label2,
            'changes': self.changes,
            'summary': self.summary,
            'overall_change_score': self.overall_change_score,
            'change_categories': self.change_categories,
            'source_file1': self.source_file1,
            'source_file2': self.source_file2,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


# Tier limits configuration
TIER_LIMITS = {
    "free": {
        "monthly_image_limit": 1000,
        "monthly_video_minutes_limit": 60,
        "max_users": 5,
        "max_storage_gb": 10,
        "max_api_keys": 1,
        "features": ["basic_analysis", "image_upload", "batch_processing"],
        "rate_limit_per_minute": 60
    },
    "pro": {
        "monthly_image_limit": 10000,
        "monthly_video_minutes_limit": 600,
        "max_users": 20,
        "max_storage_gb": 100,
        "max_api_keys": 5,
        "features": ["advanced_analysis", "image_upload", "batch_processing", "video_processing"],
        "rate_limit_per_minute": 300
    },
    "enterprise": {
        "monthly_image_limit": 100000,
        "monthly_video_minutes_limit": 6000,
        "max_users": 100,
        "max_storage_gb": 1000,
        "max_api_keys": 20,
        "features": ["advanced_analysis", "image_upload", "batch_processing", "video_processing", "custom_features"],
        "rate_limit_per_minute": 1000
    }
}