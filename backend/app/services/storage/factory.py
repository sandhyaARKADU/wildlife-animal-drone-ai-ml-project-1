"""
Storage Service Factory - creates appropriate storage service based on type.
"""
from typing import Optional
from app.services.storage.base import BaseStorageService
from app.services.storage.s3 import S3StorageService
from app.services.storage.gcs import GCSStorageService
from app.services.storage.google_drive import GoogleDriveStorageService
from app.services.storage.azure import AzureBlobStorageService


class StorageFactory:
    """
    Factory for creating storage service instances.
    
    Supported types:
    - s3: AWS S3
    - gcs: Google Cloud Storage
    - google_drive: Google Drive
    - azure: Azure Blob Storage
    """
    
    # Registry of storage service classes
    _services = {
        's3': S3StorageService,
        'aws': S3StorageService,
        'gcs': GCSStorageService,
        'google_cloud': GCSStorageService,
        'google_drive': GoogleDriveStorageService,
        'gdrive': GoogleDriveStorageService,
        'azure': AzureBlobStorageService,
        'azure_blob': AzureBlobStorageService
    }
    
    @classmethod
    def get_service(
        cls,
        storage_type: str,
        **kwargs
    ) -> BaseStorageService:
        """
        Get a storage service instance.
        
        Args:
            storage_type: Type of storage ('s3', 'gcs', 'google_drive', 'azure')
            **kwargs: Additional arguments passed to service constructor
            
        Returns:
            Storage service instance
            
        Raises:
            ValueError: If storage_type is not supported
        """
        storage_type = storage_type.lower().strip()
        
        if storage_type not in cls._services:
            supported = list(set(cls._services.keys()))
            raise ValueError(
                f"Unsupported storage type: {storage_type}. "
                f"Supported types: {supported}"
            )
        
        service_class = cls._services[storage_type]
        return service_class(**kwargs)
    
    @classmethod
    def register_service(
        cls,
        name: str,
        service_class: type
    ):
        """
        Register a custom storage service.
        
        Args:
            name: Name to register the service under
            service_class: Service class (must inherit BaseStorageService)
        """
        if not issubclass(service_class, BaseStorageService):
            raise TypeError(
                f"Service class must inherit from BaseStorageService"
            )
        cls._services[name.lower()] = service_class
    
    @classmethod
    def get_supported_types(cls) -> list:
        """Get list of supported storage types."""
        return list(set(cls._services.keys()))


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

