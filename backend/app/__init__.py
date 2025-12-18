"""
EcoScan Drone AI - FastAPI Application Factory
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.pool import QueuePool

from config import settings

# Database setup
Base = declarative_base()

# Create engine
engine = create_engine(
    settings.sync_database_url,
    poolclass=QueuePool,
    pool_size=settings.DATABASE_POOL_SIZE,
    max_overflow=settings.DATABASE_MAX_OVERFLOW,
    pool_recycle=settings.DATABASE_POOL_RECYCLE,
    pool_pre_ping=settings.DATABASE_POOL_PRE_PING,
    echo=settings.DEBUG,
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# Dependency to get DB session
def get_db():
    """
    Database session dependency
    
    Yields:
        Database session
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan context manager for startup and shutdown events
    """
    # Startup
    print("🚀 Starting EcoScan Drone AI Backend...")
    
    # Ensure upload directories exist
    os.makedirs(settings.UPLOAD_FOLDER, exist_ok=True)
    os.makedirs(settings.THUMBNAIL_FOLDER, exist_ok=True)
    
    # Create database tables
    from app import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    
    print(f"✅ Database connected: {settings.sync_database_url.split('@')[1]}")
    print(f"✅ Upload folders created: {settings.UPLOAD_FOLDER}, {settings.THUMBNAIL_FOLDER}")
    
    yield
    
    # Shutdown
    print("👋 Shutting down EcoScan Drone AI Backend...")


def create_app() -> FastAPI:
    """
    Application factory for creating FastAPI app instances.
    
    Returns:
        FastAPI application instance
    """
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.VERSION,
        description="AI-powered wildlife detection and tracking system for drone footage",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )
    
    # Configure CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
        allow_methods=settings.CORS_ALLOW_METHODS,
        allow_headers=settings.CORS_ALLOW_HEADERS,
    )
    
    # Register routers
    from app.api import auth, missions, detections, storage, locations, analysis
    
    app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
    app.include_router(missions.router, prefix="/api/v1/missions", tags=["Missions"])
    app.include_router(detections.router, prefix="/api/v1/detections", tags=["Detections"])
    app.include_router(storage.router, prefix="/api/v1/storage", tags=["Storage"])
    app.include_router(locations.router, prefix="/api/v1/locations", tags=["Locations"])
    app.include_router(analysis.router, prefix="/api/v1/analyze", tags=["AI Analysis"])
    
    # Health check endpoint
    @app.get("/health", tags=["Health"])
    async def health_check():
        """Health check endpoint"""
        return JSONResponse(
            content={
                "status": "healthy",
                "service": "ecoscan-api",
                "version": settings.VERSION,
                "environment": settings.ENVIRONMENT
            }
        )
    
    # Root endpoint
    @app.get("/", tags=["Root"])
    async def root():
        """Root endpoint with API information"""
        return JSONResponse(
            content={
                "message": "EcoScan Drone AI - Backend API",
                "version": settings.VERSION,
                "docs": "/api/docs",
                "health": "/health"
            }
        )
    
    return app
