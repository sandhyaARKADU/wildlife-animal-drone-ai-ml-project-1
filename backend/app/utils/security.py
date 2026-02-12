"""
Security Utilities
Rate limiting, input validation, and security middleware
"""
import os
import re
import time
import hashlib
import struct
from typing import Dict, Optional, List, Tuple
from datetime import datetime, timedelta
from functools import wraps
from collections import defaultdict
from io import BytesIO

from fastapi import Request, HTTPException, status, UploadFile
from fastapi.responses import JSONResponse


# In-memory rate limiting store (use Redis in production)
rate_limit_store: Dict[str, List[float]] = defaultdict(list)


# Magic number signatures for file type validation
# Format: {extension: [(offset, magic_bytes), ...]}
FILE_SIGNATURES = {
    # Images
    'jpg': [(0, b'\xff\xd8\xff')],
    'jpeg': [(0, b'\xff\xd8\xff')],
    'png': [(0, b'\x89PNG\r\n\x1a\n')],
    'gif': [(0, b'GIF87a'), (0, b'GIF89a')],
    'webp': [(0, b'RIFF'), (8, b'WEBP')],
    'bmp': [(0, b'BM')],
    # Videos
    'mp4': [(4, b'ftyp')],  # Common MP4 signature
    'mov': [(4, b'ftyp'), (4, b'moov'), (4, b'mdat')],
    'avi': [(0, b'RIFF'), (8, b'AVI ')],
    'mkv': [(0, b'\x1a\x45\xdf\xa3')],  # EBML header
    'webm': [(0, b'\x1a\x45\xdf\xa3')],  # Same as MKV (WebM is MKV subset)
}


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


class FileValidationError(Exception):
    """Exception raised when file validation fails"""
    def __init__(self, message: str, error_code: str = "VALIDATION_ERROR"):
        self.message = message
        self.error_code = error_code
        super().__init__(self.message)


class InputValidator:
    """Input validation utilities for secure file handling"""
    
    # File extension whitelist
    ALLOWED_IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'}
    ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
    
    # Maximum file sizes (bytes)
    MAX_IMAGE_SIZE = 50 * 1024 * 1024  # 50MB
    MAX_VIDEO_SIZE = 500 * 1024 * 1024  # 500MB
    
    # Maximum image resolution (prevents OOM on huge images)
    MAX_IMAGE_PIXELS = 4096 * 4096  # ~16 megapixels
    MAX_IMAGE_DIMENSION = 8192  # Max width or height in pixels
    
    @classmethod
    def validate_image_resolution(cls, image_data: bytes) -> Tuple[int, int]:
        """
        Validate image resolution to prevent OOM from extremely large images.
        
        Args:
            image_data: Raw image bytes
            
        Returns:
            Tuple of (width, height)
            
        Raises:
            FileValidationError: If image is too large or invalid
        """
        try:
            from PIL import Image
            img = Image.open(BytesIO(image_data))
            width, height = img.size
            
            if width > cls.MAX_IMAGE_DIMENSION or height > cls.MAX_IMAGE_DIMENSION:
                raise FileValidationError(
                    f"Image dimension too large: {width}x{height}. "
                    f"Maximum dimension is {cls.MAX_IMAGE_DIMENSION}px.",
                    error_code="IMAGE_TOO_LARGE"
                )
            
            total_pixels = width * height
            if total_pixels > cls.MAX_IMAGE_PIXELS:
                raise FileValidationError(
                    f"Image resolution too high: {width}x{height} ({total_pixels:,} pixels). "
                    f"Maximum is {cls.MAX_IMAGE_PIXELS:,} pixels (~16MP).",
                    error_code="IMAGE_TOO_LARGE"
                )
            
            # Verify format is supported
            img_format = img.format
            if img_format and img_format.upper() not in {'JPEG', 'PNG', 'GIF', 'WEBP', 'BMP'}:
                raise FileValidationError(
                    f"Unsupported image format: {img_format}",
                    error_code="UNSUPPORTED_FORMAT"
                )
            
            return width, height
            
        except FileValidationError:
            raise
        except Exception as e:
            raise FileValidationError(
                f"Invalid or corrupt image file: {str(e)}",
                error_code="INVALID_IMAGE"
            )
    
    # Filename patterns
    SAFE_FILENAME_PATTERN = re.compile(r'^[\w\-. ]+$')
    
    @classmethod
    def verify_file_magic(cls, file_data: bytes, expected_extension: str) -> bool:
        """
        Verify file content matches its declared extension using magic numbers.
        
        Args:
            file_data: Raw file bytes (at least first 32 bytes needed)
            expected_extension: Expected file extension (without dot)
        
        Returns:
            True if magic number matches expected type
        """
        ext = expected_extension.lower().lstrip('.')
        
        if ext not in FILE_SIGNATURES:
            # Unknown extension - can't verify, assume ok
            return True
        
        signatures = FILE_SIGNATURES[ext]
        
        for offset, magic in signatures:
            if len(file_data) >= offset + len(magic):
                if file_data[offset:offset + len(magic)] == magic:
                    return True
        
        return False
    
    @classmethod
    def detect_file_type(cls, file_data: bytes) -> Optional[str]:
        """
        Detect actual file type from magic numbers.
        
        Args:
            file_data: Raw file bytes
        
        Returns:
            Detected extension or None if unknown
        """
        for ext, signatures in FILE_SIGNATURES.items():
            for offset, magic in signatures:
                if len(file_data) >= offset + len(magic):
                    if file_data[offset:offset + len(magic)] == magic:
                        return ext
        return None
    
    @classmethod
    async def validate_upload_file(
        cls, 
        file: UploadFile, 
        file_type: str = 'image',
        read_content: bool = True
    ) -> Tuple[bytes, str]:
        """
        Comprehensive validation of an uploaded file.
        
        Args:
            file: FastAPI UploadFile object
            file_type: 'image' or 'video'
            read_content: Whether to read and return file content
        
        Returns:
            Tuple of (file_content, sanitized_filename)
        
        Raises:
            FileValidationError: If validation fails
        """
        if not file or not file.filename:
            raise FileValidationError("No file provided", "NO_FILE")
        
        # Sanitize and validate filename
        try:
            safe_filename = cls.validate_filename(file.filename)
        except ValueError as e:
            raise FileValidationError(str(e), "INVALID_FILENAME")
        
        # Get extension
        ext = safe_filename.rsplit('.', 1)[-1].lower() if '.' in safe_filename else ''
        
        # Validate extension based on type
        if file_type == 'image':
            if ext not in cls.ALLOWED_IMAGE_EXTENSIONS:
                raise FileValidationError(
                    f"Invalid image format '{ext}'. Allowed: {', '.join(cls.ALLOWED_IMAGE_EXTENSIONS)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_IMAGE_SIZE
        elif file_type == 'video':
            if ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
                raise FileValidationError(
                    f"Invalid video format '{ext}'. Allowed: {', '.join(cls.ALLOWED_VIDEO_EXTENSIONS)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_VIDEO_SIZE
        else:
            # Allow both image and video
            if ext not in cls.ALLOWED_IMAGE_EXTENSIONS and ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
                all_allowed = cls.ALLOWED_IMAGE_EXTENSIONS | cls.ALLOWED_VIDEO_EXTENSIONS
                raise FileValidationError(
                    f"Invalid file format '{ext}'. Allowed: {', '.join(all_allowed)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_VIDEO_SIZE if ext in cls.ALLOWED_VIDEO_EXTENSIONS else cls.MAX_IMAGE_SIZE
        
        # Check file size before reading (if available from headers)
        if file.size and file.size > max_size:
            raise FileValidationError(
                f"File too large ({file.size // (1024*1024)}MB). Maximum: {max_size // (1024*1024)}MB",
                "FILE_TOO_LARGE"
            )
        
        if not read_content:
            return b'', safe_filename
        
        # Read content with size limit
        try:
            content = await file.read()
        except Exception as e:
            raise FileValidationError(f"Failed to read file: {str(e)}", "READ_ERROR")
        
        # Validate actual size
        if len(content) > max_size:
            raise FileValidationError(
                f"File too large ({len(content) // (1024*1024)}MB). Maximum: {max_size // (1024*1024)}MB",
                "FILE_TOO_LARGE"
            )
        
        if len(content) == 0:
            raise FileValidationError("File is empty", "EMPTY_FILE")
        
        # Verify magic number matches extension
        if not cls.verify_file_magic(content, ext):
            detected = cls.detect_file_type(content)
            if detected:
                raise FileValidationError(
                    f"File content doesn't match extension. File appears to be '{detected}' but has extension '{ext}'",
                    "MAGIC_MISMATCH"
                )
            else:
                raise FileValidationError(
                    f"Unable to verify file type. The file may be corrupted or not a valid {file_type}",
                    "UNKNOWN_TYPE"
                )
        
        # Check for embedded null bytes (potential attack vector)
        if b'\x00' in content[:1000] and ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
            # Videos can legitimately have null bytes, but images shouldn't have them early
            detected = cls.detect_file_type(content)
            if detected not in cls.ALLOWED_IMAGE_EXTENSIONS | cls.ALLOWED_VIDEO_EXTENSIONS:
                raise FileValidationError(
                    "File contains suspicious content",
                    "SUSPICIOUS_CONTENT"
                )
        
        return content, safe_filename
    
    @classmethod
    def validate_file_sync(
        cls, 
        filename: str, 
        content: bytes, 
        file_type: str = 'image'
    ) -> str:
        """
        Synchronous file validation (for when content is already read).
        
        Args:
            filename: Original filename
            content: File content bytes
            file_type: 'image', 'video', or 'any'
        
        Returns:
            Sanitized filename
        
        Raises:
            FileValidationError: If validation fails
        """
        # Sanitize and validate filename
        try:
            safe_filename = cls.validate_filename(filename)
        except ValueError as e:
            raise FileValidationError(str(e), "INVALID_FILENAME")
        
        # Get extension
        ext = safe_filename.rsplit('.', 1)[-1].lower() if '.' in safe_filename else ''
        
        # Validate extension based on type
        if file_type == 'image':
            if ext not in cls.ALLOWED_IMAGE_EXTENSIONS:
                raise FileValidationError(
                    f"Invalid image format '{ext}'. Allowed: {', '.join(cls.ALLOWED_IMAGE_EXTENSIONS)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_IMAGE_SIZE
        elif file_type == 'video':
            if ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
                raise FileValidationError(
                    f"Invalid video format '{ext}'. Allowed: {', '.join(cls.ALLOWED_VIDEO_EXTENSIONS)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_VIDEO_SIZE
        else:  # 'any'
            if ext not in cls.ALLOWED_IMAGE_EXTENSIONS and ext not in cls.ALLOWED_VIDEO_EXTENSIONS:
                all_allowed = cls.ALLOWED_IMAGE_EXTENSIONS | cls.ALLOWED_VIDEO_EXTENSIONS
                raise FileValidationError(
                    f"Invalid file format '{ext}'. Allowed: {', '.join(all_allowed)}",
                    "INVALID_EXTENSION"
                )
            max_size = cls.MAX_VIDEO_SIZE if ext in cls.ALLOWED_VIDEO_EXTENSIONS else cls.MAX_IMAGE_SIZE
        
        # Validate size
        if len(content) > max_size:
            raise FileValidationError(
                f"File too large ({len(content) // (1024*1024)}MB). Maximum: {max_size // (1024*1024)}MB",
                "FILE_TOO_LARGE"
            )
        
        if len(content) == 0:
            raise FileValidationError("File is empty", "EMPTY_FILE")
        
        # Verify magic number matches extension
        if not cls.verify_file_magic(content, ext):
            detected = cls.detect_file_type(content)
            if detected:
                raise FileValidationError(
                    f"File content doesn't match extension. File appears to be '{detected}' but has extension '{ext}'",
                    "MAGIC_MISMATCH"
                )
            else:
                raise FileValidationError(
                    f"Unable to verify file type. The file may be corrupted",
                    "UNKNOWN_TYPE"
                )
        
        return safe_filename
    
    @classmethod
    def get_file_type(cls, filename: str) -> str:
        """
        Determine if file is image or video based on extension.
        
        Args:
            filename: Filename with extension
        
        Returns:
            'image', 'video', or 'unknown'
        """
        ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
        if ext in cls.ALLOWED_IMAGE_EXTENSIONS:
            return 'image'
        elif ext in cls.ALLOWED_VIDEO_EXTENSIONS:
            return 'video'
        return 'unknown'
    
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
