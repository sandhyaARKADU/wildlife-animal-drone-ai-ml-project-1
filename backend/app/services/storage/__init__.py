"""
Storage service abstraction for multiple cloud providers.
"""
from app.services.storage.base import BaseStorageService
from app.services.storage.s3 import S3StorageService
from app.services.storage.gcs import GCSStorageService
from app.services.storage.google_drive import GoogleDriveStorageService
from app.services.storage.azure import AzureBlobStorageService
from app.services.storage.factory import StorageFactory

__all__ = [
    'BaseStorageService',
    'S3StorageService',
    'GCSStorageService',
    'GoogleDriveStorageService',
    'AzureBlobStorageService',
    'StorageFactory'
]


# Convenience function to get storage service
def get_storage_service(storage_type: str):
    """Get storage service by type."""
    return StorageFactory.get_service(storage_type)

