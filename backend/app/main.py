"""
EcoScan Drone AI - FastAPI Application Main Entry Point
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from app.database import engine, Base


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
    print(f"✅ Environment: {settings.ENVIRONMENT}")
    print(f"✅ Debug mode: {settings.DEBUG}")
    
    yield
    
    # Shutdown
    print("👋 Shutting down EcoScan Drone AI Backend...")


# Create FastAPI application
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
from app.api import auth, missions, detections, storage, locations, analysis, mangrove, plantation, ml, environment

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(missions.router, prefix="/api/v1/missions", tags=["Missions"])
app.include_router(detections.router, prefix="/api/v1/detections", tags=["Detections"])
app.include_router(storage.router, prefix="/api/v1/storage", tags=["Storage"])
app.include_router(locations.router, prefix="/api/v1/locations", tags=["Locations"])
app.include_router(analysis.router)  # No prefix - routes define their own
app.include_router(mangrove.router)  # No prefix - routes define their own
app.include_router(plantation.router)  # No prefix - routes define their own
app.include_router(ml.router)  # ML models API - /api/v1/ml/*
app.include_router(environment.router)  # Environment analysis & comparison - /api/v1/environment/*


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


# Development server runner (optional - use uvicorn directly instead)
if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv('PORT', settings.PORT))
    host = os.getenv('HOST', settings.HOST)
    reload = settings.DEBUG
    
    print(f"""
╔══════════════════════════════════════════════════════════════╗
║          EcoScan Drone AI - Backend API Server               ║
║                    Powered by FastAPI                        ║
╠══════════════════════════════════════════════════════════════╣
║  Server running at: http://{host}:{port}                    ║
║  API Base URL: http://localhost:{port}/api/v1                  ║
║  API Docs: http://localhost:{port}/api/docs                    ║
║  Health Check: http://localhost:{port}/health                  ║
║  Environment: {settings.ENVIRONMENT.ljust(47)}║
║  Debug/Reload: {str(reload).ljust(46)}║
╚══════════════════════════════════════════════════════════════╝
    """)
    
    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        reload=reload,
        log_level="info" if settings.DEBUG else "warning",
        access_log=settings.DEBUG,
    )

