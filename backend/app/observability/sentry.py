"""
Sentry Error Tracking Integration
Production-grade error tracking and performance monitoring
"""
import os
from typing import Optional, Dict, Any
from functools import wraps

from config import settings

# Sentry SDK availability flag
SENTRY_AVAILABLE = False
_sentry_initialized = False

try:
    import sentry_sdk
    from sentry_sdk.integrations.fastapi import FastApiIntegration
    from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
    from sentry_sdk.integrations.redis import RedisIntegration
    from sentry_sdk.integrations.logging import LoggingIntegration
    SENTRY_AVAILABLE = True
except ImportError:
    sentry_sdk = None


def setup_sentry(
    dsn: Optional[str] = None,
    environment: Optional[str] = None,
    release: Optional[str] = None,
    sample_rate: float = 1.0,
    traces_sample_rate: float = 0.1,
    profiles_sample_rate: float = 0.1,
) -> bool:
    """
    Initialize Sentry for error tracking and performance monitoring.
    
    Args:
        dsn: Sentry DSN (Data Source Name). If not provided, uses SENTRY_DSN env var.
        environment: Environment name (production, staging, development).
        release: Release version string.
        sample_rate: Error sample rate (0.0 to 1.0).
        traces_sample_rate: Transaction sample rate for performance monitoring.
        profiles_sample_rate: Profile sample rate for profiling.
    
    Returns:
        True if Sentry was initialized successfully, False otherwise.
    """
    global _sentry_initialized
    
    if not SENTRY_AVAILABLE:
        print("[INFO] Sentry SDK not installed. Error tracking disabled.")
        return False
    
    # Get DSN from environment if not provided
    sentry_dsn = dsn or os.getenv("SENTRY_DSN", "")
    
    if not sentry_dsn:
        print("[INFO] SENTRY_DSN not configured. Error tracking disabled.")
        return False
    
    # Determine environment
    env = environment or settings.ENVIRONMENT
    
    # Determine release
    version = release or settings.VERSION
    
    try:
        sentry_sdk.init(
            dsn=sentry_dsn,
            environment=env,
            release=f"visionai-platform@{version}",
            
            # Error sampling
            sample_rate=sample_rate,
            
            # Performance monitoring
            traces_sample_rate=traces_sample_rate if env == "production" else 0.5,
            
            # Profiling (requires sentry_sdk[profiling])
            profiles_sample_rate=profiles_sample_rate if env == "production" else 0.1,
            
            # Integrations
            integrations=[
                FastApiIntegration(transaction_style="endpoint"),
                SqlalchemyIntegration(),
                RedisIntegration(),
                LoggingIntegration(
                    level=None,  # Don't capture log breadcrumbs below this
                    event_level=None  # Don't send log messages as events
                ),
            ],
            
            # Data scrubbing
            send_default_pii=False,  # Don't send PII by default
            
            # Before send hook for filtering
            before_send=_before_send,
            before_send_transaction=_before_send_transaction,
            
            # Include request data
            max_request_body_size="small",  # Never/small/medium/always
            
            # Attach stacktrace to messages
            attach_stacktrace=True,
            
            # Debug mode (only in development)
            debug=env == "development",
        )
        
        # Set global tags
        sentry_sdk.set_tag("app", "visionai-platform")
        sentry_sdk.set_tag("component", "api")
        
        _sentry_initialized = True
        print(f"[OK] Sentry error tracking enabled (env={env})")
        return True
        
    except Exception as e:
        print(f"[ERROR] Failed to initialize Sentry: {e}")
        return False


def _before_send(event: Dict[str, Any], hint: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Filter events before sending to Sentry.
    Use this to scrub sensitive data or drop certain events.
    """
    # Drop events for expected errors
    if "exc_info" in hint:
        exc_type, exc_value, _ = hint["exc_info"]
        
        # Don't report 4xx errors (client errors)
        if hasattr(exc_value, "status_code"):
            if 400 <= exc_value.status_code < 500:
                return None
    
    # Scrub sensitive headers
    if "request" in event:
        request = event["request"]
        if "headers" in request:
            headers = request["headers"]
            sensitive_headers = ["authorization", "x-api-key", "cookie"]
            for header in sensitive_headers:
                if header in headers:
                    headers[header] = "[Filtered]"
    
    # Scrub sensitive form data
    if "request" in event and "data" in event["request"]:
        data = event["request"]["data"]
        if isinstance(data, dict):
            sensitive_fields = ["password", "secret", "token", "key", "credential"]
            for field in sensitive_fields:
                for key in list(data.keys()):
                    if field in key.lower():
                        data[key] = "[Filtered]"
    
    return event


def _before_send_transaction(
    event: Dict[str, Any],
    hint: Dict[str, Any]
) -> Optional[Dict[str, Any]]:
    """
    Filter transactions before sending to Sentry.
    Drop low-value transactions to reduce noise.
    """
    # Get transaction name
    transaction_name = event.get("transaction", "")
    
    # Drop health check and metrics transactions
    if any(path in transaction_name for path in ["/health", "/metrics", "/api/docs", "/api/redoc"]):
        return None
    
    return event


def capture_exception(
    error: Exception,
    extra: Optional[Dict[str, Any]] = None,
    tags: Optional[Dict[str, str]] = None,
    user: Optional[Dict[str, Any]] = None,
) -> Optional[str]:
    """
    Capture an exception and send to Sentry.
    
    Args:
        error: The exception to capture.
        extra: Additional context data.
        tags: Additional tags.
        user: User context (id, email, etc.).
    
    Returns:
        Event ID if captured, None otherwise.
    """
    if not _sentry_initialized or not SENTRY_AVAILABLE:
        return None
    
    with sentry_sdk.push_scope() as scope:
        if extra:
            for key, value in extra.items():
                scope.set_extra(key, value)
        
        if tags:
            for key, value in tags.items():
                scope.set_tag(key, value)
        
        if user:
            scope.set_user(user)
        
        return sentry_sdk.capture_exception(error)


def capture_message(
    message: str,
    level: str = "info",
    extra: Optional[Dict[str, Any]] = None,
    tags: Optional[Dict[str, str]] = None,
) -> Optional[str]:
    """
    Capture a message and send to Sentry.
    
    Args:
        message: The message to capture.
        level: Log level (debug, info, warning, error, fatal).
        extra: Additional context data.
        tags: Additional tags.
    
    Returns:
        Event ID if captured, None otherwise.
    """
    if not _sentry_initialized or not SENTRY_AVAILABLE:
        return None
    
    with sentry_sdk.push_scope() as scope:
        if extra:
            for key, value in extra.items():
                scope.set_extra(key, value)
        
        if tags:
            for key, value in tags.items():
                scope.set_tag(key, value)
        
        return sentry_sdk.capture_message(message, level=level)


def set_user_context(user_id: str, email: Optional[str] = None, username: Optional[str] = None):
    """
    Set user context for current request.
    
    Args:
        user_id: User ID.
        email: User email (will be anonymized in production).
        username: Username.
    """
    if not _sentry_initialized or not SENTRY_AVAILABLE:
        return
    
    user_data = {"id": user_id}
    
    # Only include email/username in non-production
    if settings.ENVIRONMENT != "production":
        if email:
            user_data["email"] = email
        if username:
            user_data["username"] = username
    
    sentry_sdk.set_user(user_data)


def clear_user_context():
    """Clear user context."""
    if _sentry_initialized and SENTRY_AVAILABLE:
        sentry_sdk.set_user(None)


def add_breadcrumb(
    message: str,
    category: str = "custom",
    level: str = "info",
    data: Optional[Dict[str, Any]] = None,
):
    """
    Add a breadcrumb for debugging.
    
    Args:
        message: Breadcrumb message.
        category: Category (e.g., 'http', 'query', 'custom').
        level: Level (debug, info, warning, error).
        data: Additional data.
    """
    if not _sentry_initialized or not SENTRY_AVAILABLE:
        return
    
    sentry_sdk.add_breadcrumb(
        message=message,
        category=category,
        level=level,
        data=data,
    )


def start_transaction(name: str, op: str = "task"):
    """
    Start a new transaction for performance monitoring.
    
    Args:
        name: Transaction name.
        op: Operation type (e.g., 'http.server', 'task', 'function').
    
    Returns:
        Transaction context manager, or None if Sentry not available.
    """
    if not _sentry_initialized or not SENTRY_AVAILABLE:
        return None
    
    return sentry_sdk.start_transaction(name=name, op=op)


def track_performance(op: str = "function"):
    """
    Decorator to track function performance.
    
    Usage:
        @track_performance("analysis")
        def analyze_image(image_data):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            if not _sentry_initialized or not SENTRY_AVAILABLE:
                return func(*args, **kwargs)
            
            with sentry_sdk.start_span(op=op, description=func.__name__):
                return func(*args, **kwargs)
        
        @wraps(func)
        async def async_wrapper(*args, **kwargs):
            if not _sentry_initialized or not SENTRY_AVAILABLE:
                return await func(*args, **kwargs)
            
            with sentry_sdk.start_span(op=op, description=func.__name__):
                return await func(*args, **kwargs)
        
        import asyncio
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        return wrapper
    
    return decorator


# Export commonly used functions
__all__ = [
    "setup_sentry",
    "capture_exception",
    "capture_message",
    "set_user_context",
    "clear_user_context",
    "add_breadcrumb",
    "start_transaction",
    "track_performance",
    "SENTRY_AVAILABLE",
]
