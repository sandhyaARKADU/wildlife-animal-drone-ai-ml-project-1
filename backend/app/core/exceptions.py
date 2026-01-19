"""
Core Exceptions for the Analysis Engine
"""


class AnalysisError(Exception):
    """Base exception for analysis errors"""
    
    def __init__(self, message: str, details: dict = None):
        self.message = message
        self.details = details or {}
        super().__init__(self.message)


class DecisionEngineError(AnalysisError):
    """Exception raised when decision engine fails"""
    pass


class ImageProcessingError(AnalysisError):
    """Exception raised when image processing fails"""
    pass


class ServiceUnavailableError(AnalysisError):
    """Exception raised when a required service is unavailable"""
    
    def __init__(self, service_name: str, message: str = None):
        self.service_name = service_name
        super().__init__(
            message or f"Service '{service_name}' is unavailable",
            {'service': service_name}
        )


class BatchProcessingError(AnalysisError):
    """Exception raised during batch processing"""
    
    def __init__(self, message: str, job_id: str = None, details: dict = None):
        self.job_id = job_id
        super().__init__(message, details)


class StorageError(AnalysisError):
    """Exception raised for storage-related errors"""
    
    def __init__(self, provider: str, message: str, details: dict = None):
        self.provider = provider
        super().__init__(f"[{provider}] {message}", details)
