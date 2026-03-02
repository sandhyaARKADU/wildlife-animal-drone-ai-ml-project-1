"""
Application Configuration for FastAPI
"""
import os
import sys
import secrets
from typing import List, Set, Union
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

load_dotenv()


# Security warning messages
_DEV_SECRET_WARNING = """
================================================================================
SECURITY WARNING: Using default development secrets.
Set SECRET_KEY and JWT_SECRET_KEY environment variables for production.
================================================================================
"""

_PROD_SECRET_ERROR = """
================================================================================
CRITICAL SECURITY ERROR: Production environment requires secure secrets!

You must set the following environment variables:
  - SECRET_KEY: A secure random string (min 32 characters)
  - JWT_SECRET_KEY: A secure random string (min 32 characters)

Generate secure secrets with:
  python -c "import secrets; print(secrets.token_urlsafe(64))"

Exiting to prevent insecure production deployment.
================================================================================
"""


class Settings(BaseSettings):
    """Application settings using Pydantic"""
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )
    
    # Application
    APP_NAME: str = "VisionAI Platform"
    VERSION: str = "4.1.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "development"
    
    # Security - MUST be overridden in production (empty = not configured)
    SECRET_KEY: str = ""
    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Password policy
    PASSWORD_MIN_LENGTH: int = 8
    PASSWORD_REQUIRE_UPPERCASE: bool = True
    PASSWORD_REQUIRE_LOWERCASE: bool = True
    PASSWORD_REQUIRE_DIGIT: bool = True
    PASSWORD_REQUIRE_SPECIAL: bool = False
    
    # Account security
    MAX_LOGIN_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    
    # Explicit opt-in for test user in development (never use DEBUG alone)
    ENABLE_TEST_USER: bool = False

    @model_validator(mode='after')
    def validate_production_secrets(self):
        """Ensure secrets are properly configured in production"""
        is_production = self.ENVIRONMENT.lower() == 'production'
        is_secret_empty = not (self.SECRET_KEY and self.SECRET_KEY.strip())
        is_jwt_empty = not (self.JWT_SECRET_KEY and self.JWT_SECRET_KEY.strip())

        if is_production:
            # In production, we MUST have secure secrets
            if is_secret_empty or is_jwt_empty:
                print(_PROD_SECRET_ERROR, file=sys.stderr)
                sys.exit(1)

            # Validate key length
            if len(self.SECRET_KEY) < 32:
                print("SECURITY ERROR: SECRET_KEY must be at least 32 characters", file=sys.stderr)
                sys.exit(1)

            if len(self.JWT_SECRET_KEY) < 32:
                print("SECURITY ERROR: JWT_SECRET_KEY must be at least 32 characters", file=sys.stderr)
                sys.exit(1)

            # Force DEBUG off in production
            if self.DEBUG:
                print("WARNING: DEBUG mode automatically disabled in production", file=sys.stderr)
                object.__setattr__(self, 'DEBUG', False)
        else:
            # In development, warn if secrets are empty or default
            if is_secret_empty or is_jwt_empty:
                print(_DEV_SECRET_WARNING, file=sys.stderr)

        return self
    
    # Database
    # Default uses Docker MySQL on port 3307 (docker-compose.local.yml)
    # For local MySQL on 3306, override via .env file
    DATABASE_URL: str = "mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db"
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 20
    DATABASE_POOL_RECYCLE: int = 300
    DATABASE_POOL_PRE_PING: bool = True
    
    # Async Database (for future use)
    ASYNC_DATABASE_URL: str = ""
    
    # Redis (for Celery background jobs)
    REDIS_URL: str = "redis://localhost:6379/0"
    
    @property
    def sync_database_url(self) -> str:
        """Get synchronous database URL"""
        return self.DATABASE_URL.replace('+aiomysql', '+pymysql')
    
    # AI Services - Primary (Gemini)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    # AI Services - Fallback Providers (Optional)
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_MODEL: str = "claude-3-5-sonnet-20241022"
    
    # LLM Fallback Configuration
    LLM_PRIMARY_PROVIDER: str = "gemini"
    LLM_ENABLE_FALLBACK: bool = True
    
    # Google Maps
    GOOGLE_MAPS_API_KEY: str = ""
    
    # AWS S3
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-1"
    S3_BUCKET: str = ""
    
    # Google Drive
    GOOGLE_DRIVE_CREDENTIALS_FILE: str = "credentials/google_drive_credentials.json"
    
    # Azure Blob
    AZURE_STORAGE_ACCOUNT: str = ""
    AZURE_STORAGE_KEY: str = ""
    AZURE_CONTAINER: str = ""
    
    # CORS - Can be string or list
    CORS_ORIGINS: Union[str, List[str]] = "http://localhost:5173,http://localhost:3000"
    CORS_ALLOW_CREDENTIALS: bool = True
    CORS_ALLOW_METHODS: List[str] = ["*"]
    CORS_ALLOW_HEADERS: List[str] = ["*"]
    
    # Trusted proxies (for getting real client IP)
    TRUSTED_PROXIES: List[str] = []
    
    # API Security
    API_KEY_HEADER: str = "X-API-Key"
    ENABLE_API_KEYS: bool = False
    
    @field_validator('CORS_ORIGINS', mode='before')
    @classmethod
    def parse_cors_origins(cls, v):
        """Parse CORS_ORIGINS from comma-separated string or list"""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(',') if origin.strip()]
        return v
    
    @field_validator('TRUSTED_PROXIES', mode='before')
    @classmethod
    def parse_trusted_proxies(cls, v):
        """Parse TRUSTED_PROXIES from comma-separated string or list"""
        if isinstance(v, str):
            return [proxy.strip() for proxy in v.split(',') if proxy.strip()]
        return v if v else []
    
    # Upload Configuration
    MAX_CONTENT_LENGTH: int = 100 * 1024 * 1024  # 100MB
    UPLOAD_FOLDER: str = "uploads"
    THUMBNAIL_FOLDER: str = "thumbnails"
    REPORTS_FOLDER: str = "reports"
    ALLOWED_EXTENSIONS: Set[str] = {'png', 'jpg', 'jpeg', 'gif', 'mp4', 'avi', 'mov', 'mkv'}
    
    # Batch Scheduler
    ENABLE_BATCH_SCHEDULER: bool = False
    BATCH_POLL_INTERVAL_SECONDS: int = 300
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 5000
    WORKERS: int = 4


class DevelopmentSettings(Settings):
    """Development configuration"""
    DEBUG: bool = True
    ENVIRONMENT: str = "development"


class ProductionSettings(Settings):
    """Production configuration with enhanced security defaults"""
    DEBUG: bool = False
    ENVIRONMENT: str = "production"
    
    # Stricter session handling in production
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # Shorter token lifetime
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 1  # Shorter refresh token
    
    # Stricter rate limits for production
    MAX_LOGIN_ATTEMPTS: int = 3
    LOGIN_LOCKOUT_MINUTES: int = 30
    
    # Stricter CORS in production - must be explicitly set
    CORS_ALLOW_METHODS: List[str] = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    CORS_ALLOW_HEADERS: List[str] = [
        "Authorization", 
        "Content-Type", 
        "Accept", 
        "Origin", 
        "X-Requested-With",
        "X-API-Key"
    ]


class TestingSettings(Settings):
    """Testing configuration"""
    ENVIRONMENT: str = "testing"
    DATABASE_URL: str = "sqlite:///:memory:"
    # Use test-safe secrets
    SECRET_KEY: str = "test-secret-key-for-testing-only-not-production"
    JWT_SECRET_KEY: str = "test-jwt-secret-for-testing-only-not-production"


def get_settings(env: str = None) -> Settings:
    """
    Get settings based on environment
    
    Args:
        env: Environment name ('development', 'production', 'testing')
    
    Returns:
        Settings instance
    """
    if env is None:
        env = os.getenv('ENVIRONMENT', 'development')
    
    settings_map = {
        'development': DevelopmentSettings,
        'production': ProductionSettings,
        'testing': TestingSettings,
    }
    
    settings_class = settings_map.get(env.lower(), DevelopmentSettings)
    return settings_class()


# Global settings instance
settings = get_settings()
