"""
VisionAI Platform - Python SDK
AI-powered image and video analysis
"""
from .client import VisionAIClient
from .models import (
    Detection,
    AnalysisResult,
    VideoAnalysisResult,
    BatchJob,
    Mission,
)
from .exceptions import (
    VisionAIError,
    AuthenticationError,
    ValidationError,
    RateLimitError,
    APIError,
)

__version__ = "1.0.0"
__all__ = [
    "VisionAIClient",
    "Detection",
    "AnalysisResult",
    "VideoAnalysisResult",
    "BatchJob",
    "Mission",
    "VisionAIError",
    "AuthenticationError",
    "ValidationError",
    "RateLimitError",
    "APIError",
]
