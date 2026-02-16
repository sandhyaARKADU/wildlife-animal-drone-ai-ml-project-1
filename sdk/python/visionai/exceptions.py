"""
VisionAI Platform - SDK Exceptions
"""


class VisionAIError(Exception):
    """Base exception for VisionAI SDK."""
    pass


class AuthenticationError(VisionAIError):
    """Raised when authentication fails."""
    pass


class ValidationError(VisionAIError):
    """Raised when request validation fails."""
    pass


class RateLimitError(VisionAIError):
    """Raised when rate limit is exceeded."""
    
    def __init__(self, message: str, retry_after: int = 60):
        super().__init__(message)
        self.retry_after = retry_after


class APIError(VisionAIError):
    """Raised when API returns an error."""
    
    def __init__(self, message: str, status_code: int = 500):
        super().__init__(message)
        self.status_code = status_code


class FileError(VisionAIError):
    """Raised when file operations fail."""
    pass
