"""
Security Utilities
Rate limiting, input validation, and security middleware
"""
import os
import re
import time
import hashlib
from typing import Dict, Optional, List
from datetime import datetime, timedelta
from functools import wraps
from collections import defaultdict

from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse


# In-memory rate limiting store (use Redis in production)
rate_limit_store: Dict[str, List[float]] = defaultdict(list)


class RateLimiter:
    """Simple in-memory rate limiter"""
    
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.window = 60  # seconds
    
    def is_allowed(self, key: str) -> bool:
        """Check if request is allowed"""
        now = time.time()
        window_start = now - self.window
        
        # Clean old entries
        rate_limit_store[key] = [
            t for t in rate_limit_store[key] if t > window_start
        ]
        
        # Check if under limit
        if len(rate_limit_store[key]) < self.requests_per_minute:
            rate_limit_store[key].append(now)
            return True
        
        return False
    
    def get_remaining(self, key: str) -> int:
        """Get remaining requests in current window"""
        now = time.time()
        window_start = now - self.window
        
        # Clean old entries
        rate_limit_store[key] = [
            t for t in rate_limit_store[key] if t > window_start
        ]
        
        return max(0, self.requests_per_minute - len(rate_limit_store[key]))


# Default rate limiter
default_rate_limiter = RateLimiter(requests_per_minute=60)
upload_rate_limiter = RateLimiter(requests_per_minute=20)


def get_client_ip(request: Request) -> str:
    """Get client IP from request"""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def rate_limit_middleware(request: Request, call_next):
    """Rate limiting middleware"""
    # Skip for health checks
    if request.url.path in ["/health", "/", "/api/docs", "/api/redoc"]:
        return await call_next(request)
    
    client_ip = get_client_ip(request)
    
    # Use stricter limits for upload endpoints
    if "/upload" in request.url.path or "/analyze" in request.url.path:
        limiter = upload_rate_limiter
    else:
        limiter = default_rate_limiter
    
    if not limiter.is_allowed(client_ip):
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={
                "detail": "Too many requests. Please try again later.",
                "retry_after": 60
            },
            headers={"Retry-After": "60"}
        )
    
    response = await call_next(request)
    
    # Add rate limit headers
    remaining = limiter.get_remaining(client_ip)
    response.headers["X-RateLimit-Limit"] = str(limiter.requests_per_minute)
    response.headers["X-RateLimit-Remaining"] = str(remaining)
    
    return response


def add_security_headers(response):
    """Add security headers to response"""
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    return response


class InputValidator:
    """Input validation utilities"""
    
    # File extension whitelist
    ALLOWED_IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'}
    ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
    
    # Maximum file sizes (bytes)
    MAX_IMAGE_SIZE = 50 * 1024 * 1024  # 50MB
    MAX_VIDEO_SIZE = 500 * 1024 * 1024  # 500MB
    
    # Filename patterns
    SAFE_FILENAME_PATTERN = re.compile(r'^[\w\-. ]+$')
    
    @classmethod
    def validate_filename(cls, filename: str) -> str:
        """
        Validate and sanitize filename.
        
        Args:
            filename: Original filename
        
        Returns:
            Sanitized filename
        
        Raises:
            ValueError: If filename is invalid
        """
        if not filename:
            raise ValueError("Filename is required")
        
        # Remove path components
        filename = os.path.basename(filename)
        
        # Check length
        if len(filename) > 255:
            raise ValueError("Filename too long")
        
        # Check for suspicious patterns
        if '..' in filename or filename.startswith('.'):
            raise ValueError("Invalid filename pattern")
        
        # Sanitize: replace unsafe characters
        sanitized = re.sub(r'[^\w\-. ]', '_', filename)
        
        return sanitized
    
    @classmethod
    def validate_image_file(cls, filename: str, file_size: int) -> bool:
        """
        Validate image file.
        
        Args:
            filename: Filename with extension
            file_size: File size in bytes
        
        Returns:
            True if valid
        
        Raises:
            ValueError: If validation fails
        """
        # Check extension
        ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
        if ext not in cls.ALLOWED_IMAGE_EXTENSIONS:
            raise ValueError(f"Invalid image format. Allowed: {', '.join(cls.ALLOWED_IMAGE_EXTENSIONS)}")
        
        # Check size
        if file_size > cls.MAX_IMAGE_SIZE:
            raise ValueError(f"Image too large. Maximum: {cls.MAX_IMAGE_SIZE // (1024*1024)}MB")
        
        return True
    
    @classmethod
    def validate_video_file(cls, filename: str, file_size: int) -> bool:
        """
        Validate video file.
        
        Args:
            filename: Filename with extension
            file_size: File size in bytes
        
        Returns:
            True if valid
        
        Raises:
            ValueError: If validation fails
        """
        # Check extension
        ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
        if ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
            raise ValueError(f"Invalid video format. Allowed: {', '.join(cls.ALLOWED_VIDEO_EXTENSIONS)}")
        
        # Check size
        if file_size > cls.MAX_VIDEO_SIZE:
            raise ValueError(f"Video too large. Maximum: {cls.MAX_VIDEO_SIZE // (1024*1024)}MB")
        
        return True
    
    @classmethod
    def sanitize_string(cls, value: str, max_length: int = 1000) -> str:
        """
        Sanitize string input.
        
        Args:
            value: Input string
            max_length: Maximum allowed length
        
        Returns:
            Sanitized string
        """
        if not value:
            return ""
        
        # Truncate
        value = value[:max_length]
        
        # Remove null bytes
        value = value.replace('\x00', '')
        
        # Remove control characters (except newlines and tabs)
        value = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', value)
        
        return value.strip()
    
    @classmethod
    def validate_email(cls, email: str) -> bool:
        """Validate email format"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return bool(re.match(pattern, email))
    
    @classmethod
    def validate_uuid(cls, uuid_string: str) -> bool:
        """Validate UUID format"""
        pattern = r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        return bool(re.match(pattern, uuid_string.lower()))


def generate_secure_token(length: int = 32) -> str:
    """Generate a secure random token"""
    import secrets
    return secrets.token_urlsafe(length)


def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return pwd_context.verify(plain_password, hashed_password)
