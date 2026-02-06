"""
Image/Video Analysis AI - FastAPI Application Main Entry Point
Enhanced with security middleware and rate limiting
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from config import settings
from app.database import engine, Base


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all responses"""
    
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Don't set strict CSP for API responses
        if not request.url.path.startswith("/api/docs") and not request.url.path.startswith("/api/redoc"):
            response.headers["Content-Security-Policy"] = "default-src 'self'"
        
        return response


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan context manager for startup and shutdown events
    """
    # Startup
    print("Starting Image/Video Analysis AI Backend...")
    
    # Ensure upload directories exist
    os.makedirs(settings.UPLOAD_FOLDER, exist_ok=True)
    os.makedirs(settings.THUMBNAIL_FOLDER, exist_ok=True)
    
    # Create database tables
    from app import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    
    # Log startup info
    try:
        db_info = settings.sync_database_url.split('@')[1] if '@' in settings.sync_database_url else 'local'
    except:
        db_info = 'configured'
    
    print(f"[OK] Database connected: {db_info}")
    print(f"[OK] Upload folders created: {settings.UPLOAD_FOLDER}, {settings.THUMBNAIL_FOLDER}")
    print(f"[OK] Environment: {settings.ENVIRONMENT}")
    print(f"[OK] Debug mode: {settings.DEBUG}")
    print(f"[OK] Security middleware: Enabled")
    print(f"[OK] Analysis Engine: Decision Engine + ML/LLM Orchestrator")
    print(f"[OK] Batch Processing: Available at /api/v1/batch")
    
    # Initialize batch scheduler (optional - can be started manually)
    # Uncomment the following to enable automatic storage polling:
    # from app.services.batch.scheduler import get_batch_scheduler
    # from app.database import SessionLocal
    # scheduler = get_batch_scheduler()
    # scheduler.add_polling_task("default-poll", "Default Storage Poll", interval_seconds=300)
    # scheduler.start(SessionLocal)
    # print("[OK] Batch Scheduler: Started")
    
    yield
    
    # Shutdown
    print("Shutting down Image/Video Analysis AI Backend...")
    
    # Stop batch scheduler if running
    try:
        from app.services.batch.scheduler import get_batch_scheduler
        scheduler = get_batch_scheduler()
        if scheduler.is_running():
            scheduler.stop()
            print("[OK] Batch Scheduler: Stopped")
    except Exception:
        pass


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

# Add security headers middleware
app.add_middleware(SecurityHeadersMiddleware)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
    allow_methods=settings.CORS_ALLOW_METHODS,
    allow_headers=settings.CORS_ALLOW_HEADERS,
)

# Setup rate limiting (optional - requires slowapi)
try:
    from app.middleware.rate_limiter import setup_rate_limiter
    setup_rate_limiter(app)
except ImportError:
    print("[INFO] Rate limiting disabled - slowapi not installed")

# Setup request logging middleware
try:
    from app.middleware.request_logger import setup_request_logging
    setup_request_logging(app, log_bodies=settings.DEBUG, slow_threshold_ms=2000.0)
except ImportError:
    print("[INFO] Request logging disabled - middleware not available")

# Register routers
from app.api import auth, missions, detections, storage, locations, analysis, ml, environment, reports, batch, privacy, organizations
from app.api import websocket as ws_api
from app.api import streaming as streaming_api

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(missions.router, prefix="/api/v1/missions", tags=["Missions"])
app.include_router(detections.router, prefix="/api/v1/detections", tags=["Detections"])
app.include_router(storage.router, prefix="/api/v1/storage", tags=["Storage"])
app.include_router(locations.router, prefix="/api/v1/locations", tags=["Locations"])
app.include_router(analysis.router)  # Unified analysis API - /api/v1/analyze/*
app.include_router(ml.router)  # ML models API - /api/v1/ml/*
app.include_router(environment.router)  # Environment analysis & comparison - /api/v1/environment/*
app.include_router(reports.router)  # Reports API - /api/v1/reports/*
app.include_router(batch.router, prefix="/api/v1/batch", tags=["Batch"])  # Batch processing API
app.include_router(privacy.router, prefix="/api/v1/privacy", tags=["Privacy"])  # Privacy & compliance API
app.include_router(organizations.router, prefix="/api/v1/organizations", tags=["Organizations"])  # Multi-tenancy API
app.include_router(ws_api.router, prefix="/api/v1", tags=["WebSocket"])  # WebSocket API
app.include_router(streaming_api.router)  # Streaming video analysis API - /api/v1/analyze/video/stream


# Setup structured logging
try:
    from app.observability.logging import setup_logging
    log_level = "DEBUG" if settings.DEBUG else "INFO"
    setup_logging(log_level=log_level, json_format=not settings.DEBUG)
    print(f"[OK] Structured logging enabled (level={log_level})")
except ImportError:
    print("[INFO] Structured logging disabled - structlog not installed")

# Setup Sentry error tracking (production)
try:
    from app.observability.sentry import setup_sentry
    if setup_sentry():
        print("[OK] Sentry error tracking enabled")
except ImportError:
    print("[INFO] Sentry not available - error tracking disabled")


# Health check endpoint
@app.get("/health", tags=["Health"])
async def health_check():
    """Basic health check endpoint"""
    return JSONResponse(
        content={
            "status": "healthy",
            "service": "visionai-platform",
            "version": settings.VERSION,
            "environment": settings.ENVIRONMENT
        }
    )


# Detailed health check endpoint
@app.get("/health/detailed", tags=["Health"])
async def detailed_health_check():
    """
    Detailed health check with component status.
    Use for monitoring and alerting systems.
    """
    from app.database import SessionLocal
    import time
    
    health_status = {
        "status": "healthy",
        "service": "visionai-platform",
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "components": {}
    }
    
    overall_healthy = True
    
    # Check database
    try:
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        health_status["components"]["database"] = {
            "status": "healthy",
            "type": "mysql"
        }
    except Exception as e:
        health_status["components"]["database"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        overall_healthy = False
    
    # Check ML model availability
    try:
        from app.services.ml_service import MLService
        ml_service = MLService()
        model_loaded = ml_service._object_detector is not None
        health_status["components"]["ml_models"] = {
            "status": "healthy" if model_loaded else "available",
            "model": "yolo11m",
            "loaded": model_loaded
        }
    except Exception as e:
        health_status["components"]["ml_models"] = {
            "status": "degraded",
            "error": str(e)
        }
    
    # Check LLM service (Gemini)
    try:
        gemini_configured = bool(settings.GEMINI_API_KEY)
        health_status["components"]["llm_service"] = {
            "status": "healthy" if gemini_configured else "not_configured",
            "provider": "gemini",
            "configured": gemini_configured
        }
    except Exception as e:
        health_status["components"]["llm_service"] = {
            "status": "unknown",
            "error": str(e)
        }
    
    # Check Redis (if configured)
    try:
        import redis
        r = redis.from_url(settings.REDIS_URL)
        r.ping()
        health_status["components"]["redis"] = {
            "status": "healthy"
        }
    except Exception:
        health_status["components"]["redis"] = {
            "status": "not_available"
        }
    
    # Check disk space
    try:
        import shutil
        total, used, free = shutil.disk_usage(settings.UPLOAD_FOLDER)
        free_gb = free / (1024 ** 3)
        health_status["components"]["storage"] = {
            "status": "healthy" if free_gb > 1 else "warning",
            "free_gb": round(free_gb, 2)
        }
        if free_gb < 1:
            overall_healthy = False
    except Exception:
        health_status["components"]["storage"] = {
            "status": "unknown"
        }
    
    health_status["status"] = "healthy" if overall_healthy else "degraded"
    
    status_code = 200 if overall_healthy else 503
    
    return JSONResponse(content=health_status, status_code=status_code)


# Prometheus metrics endpoint
@app.get("/metrics", tags=["Monitoring"])
async def prometheus_metrics():
    """Prometheus metrics endpoint for monitoring"""
    try:
        from app.observability.metrics import metrics_endpoint
        return metrics_endpoint()
    except ImportError:
        return JSONResponse(
            content={"error": "Prometheus metrics not available"},
            status_code=501
        )


# Root endpoint
@app.get("/", tags=["Root"])
async def root():
    """Root endpoint with API information"""
    return JSONResponse(
        content={
            "message": "Image/Video Analysis AI - Backend API",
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
║       Image/Video Analysis AI - Backend API Server           ║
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

