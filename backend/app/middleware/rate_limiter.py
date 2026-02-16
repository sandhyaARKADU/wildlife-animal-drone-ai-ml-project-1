"""
Rate Limiter Middleware - Protect API endpoints from abuse
Uses slowapi for Redis-backed or in-memory rate limiting
"""
import os
from typing import Optional, Callable

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse

try:
    from slowapi import Limiter, _rate_limit_exceeded_handler
    from slowapi.util import get_remote_address
    from slowapi.errors import RateLimitExceeded
    from slowapi.middleware import SlowAPIMiddleware
    SLOWAPI_AVAILABLE = True
except ImportError:
    SLOWAPI_AVAILABLE = False
    Limiter = None


def get_request_identifier(request: Request) -> str:
    """
    Get identifier for rate limiting.
    Uses user ID if authenticated, otherwise IP address.
    """
    # Try to get user from request state (set by auth middleware)
    user = getattr(request.state, 'user', None)
    if user and hasattr(user, 'id'):
        return f"user:{user.id}"
    
    # Fall back to IP address
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    
    return request.client.host if request.client else "unknown"


# Create limiter instance
if SLOWAPI_AVAILABLE:
    # Check if Redis is available for distributed rate limiting
    redis_url = os.getenv('REDIS_URL')
    
    if redis_url:
        # Use Redis storage for distributed rate limiting
        limiter = Limiter(
            key_func=get_request_identifier,
            storage_uri=redis_url,
            strategy="moving-window",  # More accurate than fixed window
        )
    else:
        # Use in-memory storage (single instance only)
        limiter = Limiter(
            key_func=get_request_identifier,
            strategy="fixed-window",
        )
else:
    limiter = None


def setup_rate_limiter(app: FastAPI) -> None:
    """
    Setup rate limiter middleware on FastAPI application.
    
    Args:
        app: FastAPI application instance
    """
    if not SLOWAPI_AVAILABLE or limiter is None:
        import logging
        logging.getLogger(__name__).warning("Rate limiting not available - slowapi not installed")
        return
    
    # Store limiter in app state
    app.state.limiter = limiter
    
    # Add exception handler for rate limit exceeded
    @app.exception_handler(RateLimitExceeded)
    async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
        return JSONResponse(
            status_code=429,
            content={
                "success": False,
                "error": "rate_limit_exceeded",
                "message": f"Rate limit exceeded. Try again in {exc.detail}",
                "retry_after": str(exc.detail)
            }
        )
    
    # Add middleware
    app.add_middleware(SlowAPIMiddleware)
    
    import logging
    logging.getLogger(__name__).info("Rate limiting enabled")


# Rate limit decorators for common use cases
def limit_analysis(limit: str = "10/minute"):
    """Rate limit for expensive analysis endpoints"""
    if limiter:
        return limiter.limit(limit)
    return lambda x: x


def limit_batch(limit: str = "5/minute"):
    """Rate limit for batch processing endpoints"""
    if limiter:
        return limiter.limit(limit)
    return lambda x: x


def limit_upload(limit: str = "20/minute"):
    """Rate limit for file upload endpoints"""
    if limiter:
        return limiter.limit(limit)
    return lambda x: x


def limit_export(limit: str = "10/minute"):
    """Rate limit for export/download endpoints"""
    if limiter:
        return limiter.limit(limit)
    return lambda x: x


def limit_auth(limit: str = "5/minute"):
    """Rate limit for authentication endpoints (stricter)"""
    if limiter:
        return limiter.limit(limit)
    return lambda x: x


# Default rate limits by endpoint type
DEFAULT_LIMITS = {
    # Analysis endpoints - computationally expensive
    "/api/v1/analyze/": "10/minute",
    "/api/v1/environment/compare": "5/minute",
    
    # Batch processing - very expensive
    "/api/v1/batch/": "5/minute",
    
    # Storage/upload - moderate
    "/api/v1/storage/": "20/minute",
    
    # Reports/export - moderate
    "/api/v1/reports/export": "10/minute",
    
    # Authentication - strict
    "/api/v1/auth/login": "5/minute",
    "/api/v1/auth/register": "3/minute",
    
    # ML models - moderate
    "/api/v1/ml/": "15/minute",
    
    # Default for all other endpoints
    "default": "60/minute"
}


def get_limit_for_endpoint(path: str) -> str:
    """Get rate limit for a specific endpoint path"""
    for prefix, limit in DEFAULT_LIMITS.items():
        if prefix != "default" and path.startswith(prefix):
            return limit
    return DEFAULT_LIMITS["default"]
