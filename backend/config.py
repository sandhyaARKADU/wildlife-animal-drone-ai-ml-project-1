"""
Application Configuration for FastAPI
"""
import os
from typing import List, Set, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    """Application settings using Pydantic"""
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )
    
    # Application
    APP_NAME: str = "Image/Video Analysis AI"
    VERSION: str = "2.0.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "development"
    
    # Security
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    JWT_SECRET_KEY: str = "jwt-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Database
    # Default uses Docker MySQL on port 3307 (docker-compose.local.yml)
    # For local MySQL on 3306, override via .env file
    DATABASE_URL: str = "mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db"
    DATABASE_POOL_SIZE: int = 5
    DATABASE_MAX_OVERFLOW: int = 10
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
    
    # AI Services
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.0-flash-exp"
    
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
    
    @field_validator('CORS_ORIGINS', mode='before')
    @classmethod
    def parse_cors_origins(cls, v):
        """Parse CORS_ORIGINS from comma-separated string or list"""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(',') if origin.strip()]
        return v
    
    # Upload Configuration
    MAX_CONTENT_LENGTH: int = 100 * 1024 * 1024  # 100MB
    UPLOAD_FOLDER: str = "uploads"
    THUMBNAIL_FOLDER: str = "thumbnails"
    ALLOWED_EXTENSIONS: Set[str] = {'png', 'jpg', 'jpeg', 'gif', 'mp4', 'avi', 'mov', 'mkv'}
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 5000
    WORKERS: int = 4


class DevelopmentSettings(Settings):
    """Development configuration"""
    DEBUG: bool = True
    ENVIRONMENT: str = "development"


class ProductionSettings(Settings):
    """Production configuration"""
    DEBUG: bool = False
    ENVIRONMENT: str = "production"


class TestingSettings(Settings):
    """Testing configuration"""
    ENVIRONMENT: str = "testing"
    DATABASE_URL: str = "sqlite:///:memory:"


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
