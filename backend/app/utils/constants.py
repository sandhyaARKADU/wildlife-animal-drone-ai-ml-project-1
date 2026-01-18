"""
Application Constants
Shared constants used throughout the application
"""

# Analysis Modes
ANALYSIS_MODE_LLM = 'llm'
ANALYSIS_MODE_ML = 'ml'

# Sensitivity Levels
SENSITIVITY_LOW = 'low'
SENSITIVITY_MEDIUM = 'medium'
SENSITIVITY_HIGH = 'high'

# Storage Providers
STORAGE_PROVIDER_S3 = 's3'
STORAGE_PROVIDER_GDRIVE = 'gdrive'
STORAGE_PROVIDER_AZURE = 'azure'
STORAGE_PROVIDER_LOCAL = 'local'
STORAGE_PROVIDER_GCS = 'gcs'

# Mission Status
MISSION_STATUS_PENDING = 'pending'
MISSION_STATUS_PROCESSING = 'processing'
MISSION_STATUS_COMPLETED = 'completed'
MISSION_STATUS_FAILED = 'failed'

# Mission Source Types
SOURCE_TYPE_UPLOAD = 'upload'
SOURCE_TYPE_S3 = 's3'
SOURCE_TYPE_GDRIVE = 'gdrive'
SOURCE_TYPE_AZURE = 'azure'
SOURCE_TYPE_LOCAL = 'local'

# User Roles
USER_ROLE_ADMIN = 'admin'
USER_ROLE_ANALYST = 'analyst'
USER_ROLE_VIEWER = 'viewer'

# Health Status
HEALTH_STATUS_HEALTHY = 'healthy'
HEALTH_STATUS_STRESSED = 'stressed'
HEALTH_STATUS_DECLINING = 'declining'
HEALTH_STATUS_DEAD = 'dead'

# Change Types
CHANGE_TYPE_ADDED = 'added'
CHANGE_TYPE_REMOVED = 'removed'
CHANGE_TYPE_MODIFIED = 'modified'
CHANGE_TYPE_UNCHANGED = 'unchanged'

# Change Severity
SEVERITY_MINOR = 'minor'
SEVERITY_MODERATE = 'moderate'
SEVERITY_MAJOR = 'major'
SEVERITY_CRITICAL = 'critical'

# File Extensions
IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff']
VIDEO_EXTENSIONS = ['mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv']
MEDIA_EXTENSIONS = IMAGE_EXTENSIONS + VIDEO_EXTENSIONS

# Default Values
DEFAULT_MIN_CONFIDENCE = 0.3
DEFAULT_SENSITIVITY = SENSITIVITY_MEDIUM
DEFAULT_FRAME_INTERVAL = 2.0
DEFAULT_MAX_IMAGE_SIZE = (1920, 1920)

# API Limits
MAX_FILE_SIZE_MB = 100
MAX_BATCH_SIZE = 50
MAX_PAGINATION_LIMIT = 1000

# Cache TTL (seconds)
CACHE_TTL_SHORT = 300  # 5 minutes
CACHE_TTL_MEDIUM = 3600  # 1 hour
CACHE_TTL_LONG = 86400  # 24 hours
