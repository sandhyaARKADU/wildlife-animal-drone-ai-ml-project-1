"""
Request Logging Middleware - Structured request/response logging
Provides tracing, timing, and error logging for all API requests
"""
import time
import uuid
import json
from typing import Callable, Optional
from datetime import datetime

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

try:
    import structlog
    STRUCTLOG_AVAILABLE = True
except ImportError:
    STRUCTLOG_AVAILABLE = False
    structlog = None


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware for structured request logging with timing and tracing.
    
    Features:
    - Unique request ID for tracing
    - Request timing
    - User identification (if authenticated)
    - Error logging
    - Configurable log levels
    """
    
    def __init__(
        self,
        app: ASGIApp,
        log_request_body: bool = False,
        log_response_body: bool = False,
        exclude_paths: Optional[list] = None,
        slow_request_threshold_ms: float = 1000.0,
    ):
        super().__init__(app)
        self.log_request_body = log_request_body
        self.log_response_body = log_response_body
        self.exclude_paths = exclude_paths or ["/health", "/api/docs", "/api/redoc", "/api/openapi.json"]
        self.slow_request_threshold_ms = slow_request_threshold_ms
        
        # Setup logger
        if STRUCTLOG_AVAILABLE:
            self.logger = structlog.get_logger("request")
        else:
            import logging
            self.logger = logging.getLogger("request")
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip logging for excluded paths
        if any(request.url.path.startswith(path) for path in self.exclude_paths):
            return await call_next(request)
        
        # Generate request ID
        request_id = str(uuid.uuid4())[:8]
        request.state.request_id = request_id
        
        # Extract request metadata
        start_time = time.perf_counter()
        timestamp = datetime.utcnow().isoformat()
        
        # Get client info
        client_ip = self._get_client_ip(request)
        user_agent = request.headers.get("User-Agent", "")[:100]
        
        # Get user info if available
        user_id = None
        try:
            user = getattr(request.state, 'user', None)
            if user and hasattr(user, 'id'):
                user_id = user.id
        except:
            pass
        
        # Log request start
        request_log = {
            "request_id": request_id,
            "timestamp": timestamp,
            "method": request.method,
            "path": request.url.path,
            "query": str(request.query_params) if request.query_params else None,
            "client_ip": client_ip,
            "user_agent": user_agent[:50],
            "user_id": user_id,
        }
        
        # Log request body for POST/PUT/PATCH (if enabled and not file upload)
        if self.log_request_body and request.method in ["POST", "PUT", "PATCH"]:
            content_type = request.headers.get("Content-Type", "")
            if "multipart/form-data" not in content_type:
                try:
                    body = await request.body()
                    if len(body) < 1000:  # Only log small bodies
                        request_log["body"] = body.decode()[:500]
                except:
                    pass
        
        self._log("info", "Request started", **request_log)
        
        # Process request
        response = None
        error = None
        
        try:
            response = await call_next(request)
        except Exception as e:
            error = str(e)
            raise
        finally:
            # Calculate timing
            duration_ms = (time.perf_counter() - start_time) * 1000
            
            # Build response log
            response_log = {
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code if response else 500,
                "duration_ms": round(duration_ms, 2),
                "user_id": user_id,
            }
            
            # Add error info if present
            if error:
                response_log["error_message"] = error[:200]
            
            # Check for slow requests
            if duration_ms > self.slow_request_threshold_ms:
                response_log["slow_request"] = True
                self._log("warning", "Slow request", **response_log)
            elif response and response.status_code >= 500:
                self._log("error", "Request failed", **response_log)
            elif response and response.status_code >= 400:
                self._log("warning", "Request error", **response_log)
            else:
                self._log("info", "Request completed", **response_log)
        
        # Add request ID to response headers
        if response:
            response.headers["X-Request-ID"] = request_id
        
        return response
    
    def _get_client_ip(self, request: Request) -> str:
        """Extract client IP, considering proxy headers"""
        # Check X-Forwarded-For header (proxy/load balancer)
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        
        # Check X-Real-IP header
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip
        
        # Fall back to direct client
        return request.client.host if request.client else "unknown"
    
    def _log(self, level: str, message: str, **kwargs):
        """Log with appropriate method based on available logger"""
        if STRUCTLOG_AVAILABLE:
            log_method = getattr(self.logger, level)
            log_method(message, **kwargs)
        else:
            # Fallback to standard logging
            # Handle the case where logger methods (like error() and warning()) don't accept keyword arguments
            log_entry = f"{message} - {json.dumps(kwargs)}"
            import logging
            if level == "error":
                self.logger.error(log_entry)
            elif level == "warning":
                self.logger.warning(log_entry)
            elif level == "debug":
                self.logger.debug(log_entry)
            elif level == "critical":
                self.logger.critical(log_entry)
            else:
                self.logger.info(log_entry)


class RequestContextMiddleware(BaseHTTPMiddleware):
    """
    Middleware to set up request context (user, tenant, etc.)
    This runs early to make context available to other middleware.
    """
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Generate request ID if not already set
        if not hasattr(request.state, 'request_id'):
            request.state.request_id = str(uuid.uuid4())[:8]
        
        # Extract auth token and set user context
        # (This is a lightweight check; full auth happens in route handlers)
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            request.state.has_auth = True
        else:
            request.state.has_auth = False
        
        return await call_next(request)


def setup_request_logging(
    app,
    log_bodies: bool = False,
    slow_threshold_ms: float = 1000.0
) -> None:
    """
    Setup request logging middleware on FastAPI application.
    
    Args:
        app: FastAPI application instance
        log_bodies: Whether to log request/response bodies
        slow_threshold_ms: Threshold for slow request warnings
    """
    # Add context middleware first
    app.add_middleware(RequestContextMiddleware)
    
    # Add logging middleware
    app.add_middleware(
        RequestLoggingMiddleware,
        log_request_body=log_bodies,
        log_response_body=log_bodies,
        slow_request_threshold_ms=slow_threshold_ms,
    )
    
    import logging
    logging.getLogger(__name__).info("Request logging middleware enabled")
