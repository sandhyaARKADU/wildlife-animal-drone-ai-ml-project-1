"""
Storage service abstraction for multiple cloud providers.

Cloud SDK imports are lazy to avoid requiring all SDKs to be installed.
"""
from app.services.storage.base import BaseStorageService, StorageFile

# Lazy imports - only import when actually needed
_storage_classes = {}


def _get_s3_service():
    """Lazy import for S3 service."""
    if 's3' not in _storage_classes:
        try:
            from app.services.storage.s3 import S3StorageService
            _storage_classes['s3'] = S3StorageService
        except ImportError as e:
            raise ImportError(f"boto3 is required for S3 storage: {e}")
    return _storage_classes['s3']


def _get_gcs_service():
    """Lazy import for GCS service."""
    if 'gcs' not in _storage_classes:
        try:
            from app.services.storage.gcs import GCSStorageService
            _storage_classes['gcs'] = GCSStorageService
        except ImportError as e:
            raise ImportError(f"google-cloud-storage is required for GCS: {e}")
    return _storage_classes['gcs']


def _get_google_drive_service():
    """Lazy import for Google Drive service."""
    if 'google_drive' not in _storage_classes:
        try:
            from app.services.storage.google_drive import GoogleDriveStorageService
            _storage_classes['google_drive'] = GoogleDriveStorageService
        except ImportError as e:
            raise ImportError(f"google-api-python-client is required for Google Drive: {e}")
    return _storage_classes['google_drive']


def _get_azure_service():
    """Lazy import for Azure Blob service."""
    if 'azure' not in _storage_classes:
        try:
            from app.services.storage.azure import AzureBlobStorageService
            _storage_classes['azure'] = AzureBlobStorageService
        except ImportError as e:
            raise ImportError(f"azure-storage-blob is required for Azure: {e}")
    return _storage_classes['azure']


class StorageFactory:
    """
    Factory for creating storage service instances.
    
    Supported types:
    - s3: AWS S3
    - gcs: Google Cloud Storage
    - google_drive: Google Drive
    - azure: Azure Blob Storage
    """
    
    # Registry of storage service getters (lazy)
    _service_getters = {
        's3': _get_s3_service,
        'aws': _get_s3_service,
        'gcs': _get_gcs_service,
        'google_cloud': _get_gcs_service,
        'google_drive': _get_google_drive_service,
        'gdrive': _get_google_drive_service,
        'azure': _get_azure_service,
        'azure_blob': _get_azure_service
    }
    
    @classmethod
    def get_service(cls, storage_type: str, **kwargs) -> BaseStorageService:
        """
        Get a storage service instance.
        
        Args:
            storage_type: Type of storage ('s3', 'gcs', 'google_drive', 'azure')
            **kwargs: Additional arguments passed to service constructor
            
        Returns:
            Storage service instance
            
        Raises:
            ValueError: If storage_type is not supported
            ImportError: If required SDK is not installed
        """
        storage_type = storage_type.lower().strip()
        
        if storage_type not in cls._service_getters:
            supported = list(set(cls._service_getters.keys()))
            raise ValueError(
                f"Unsupported storage type: {storage_type}. "
                f"Supported types: {supported}"
            )
        
        # Get the service class (lazy import)
        service_class = cls._service_getters[storage_type]()
        return service_class(**kwargs)
    
    @classmethod
    def get_supported_types(cls) -> list:
        """Get list of supported storage types."""
        return list(set(cls._service_getters.keys()))
    
    @classmethod
    def is_available(cls, storage_type: str) -> bool:
        """Check if a storage type is available (SDK installed)."""
        storage_type = storage_type.lower().strip()
        if storage_type not in cls._service_getters:
            return False
        try:
            cls._service_getters[storage_type]()
            return True
        except ImportError:
            return False


def get_storage_service(storage_type: str, **kwargs) -> BaseStorageService:
    """
    Convenience function to get storage service.
    
    Args:
        storage_type: Type of storage
        **kwargs: Arguments for the service
        
    Returns:
        Storage service instance
    """
    return StorageFactory.get_service(storage_type, **kwargs)


__all__ = [
    'BaseStorageService',
    'StorageFile',
    'StorageFactory',
    'get_storage_service'
]
