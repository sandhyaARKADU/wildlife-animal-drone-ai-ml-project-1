"""
Azure Blob Storage Service Implementation.
"""
import os
from typing import List, Optional, Dict
from datetime import datetime, timedelta

from azure.storage.blob import BlobServiceClient, generate_blob_sas, BlobSasPermissions
from azure.core.exceptions import ResourceNotFoundError

from app.services.storage.base import BaseStorageService, StorageFile
from app.utils.retry import call_with_retry


class AzureBlobStorageService(BaseStorageService):
    """
    Azure Blob Storage implementation.
    
    Supports:
    - Listing blobs in containers
    - Downloading images/videos for processing
    - Uploading processed results and thumbnails
    - Generating SAS URLs
    """
    
    def __init__(
        self,
        connection_string: Optional[str] = None,
        container_name: Optional[str] = None
    ):
        """
        Initialize Azure Blob service.
        
        Args:
            connection_string: Azure storage connection string
            container_name: Container name (or from config)
        """
        self.connection_string = connection_string or os.getenv('AZURE_STORAGE_CONNECTION_STRING')
        self.container_name = container_name or os.getenv('AZURE_CONTAINER_NAME')
        
        self.blob_service_client = BlobServiceClient.from_connection_string(
            self.connection_string
        )
        self.container_client = self.blob_service_client.get_container_client(
            self.container_name
        )
        self._connected = False
    
    def connect(self) -> bool:
        """Test connection to Azure Blob Storage."""
        try:
            call_with_retry(lambda: self.container_client.get_container_properties())
            self._connected = True
            return True
        except ResourceNotFoundError:
            try:
                call_with_retry(lambda: self.container_client.create_container())
                self._connected = True
                return True
            except Exception as e:
                print(f"Azure Blob container creation error: {str(e)}")
                return False
        except Exception as e:
            print(f"Azure Blob connection error: {str(e)}")
            return False
    
    def list_files(
        self,
        path: str,
        extensions: Optional[List[str]] = None,
        recursive: bool = False
    ) -> List[StorageFile]:
        """List blobs in Azure container path."""
        files = []
        prefix = path.strip('/')
        if prefix:
            prefix += '/'
        
        def _list():
            if recursive:
                return list(self.container_client.list_blobs(name_starts_with=prefix))
            return list(self.container_client.walk_blobs(name_starts_with=prefix))
        blobs = call_with_retry(_list)

        for blob in blobs:
            # Skip "folders" (blob prefixes)
            if hasattr(blob, 'prefix'):
                continue
            
            # Skip actual folder markers
            if blob.name.endswith('/'):
                continue
            
            # Filter by extension if specified
            if extensions:
                if not any(blob.name.lower().endswith(ext.lower()) for ext in extensions):
                    continue
            
            filename = os.path.basename(blob.name)
            
            files.append(StorageFile(
                name=filename,
                path=blob.name,
                size=blob.size or 0,
                mime_type=blob.content_settings.content_type if blob.content_settings else None,
                modified_at=blob.last_modified,
                metadata={'etag': blob.etag}
            ))
        
        return files
    
    def download_file(self, remote_path: str, local_path: str) -> bool:
        """Download blob from Azure to local path."""
        try:
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            
            blob_client = self.container_client.get_blob_client(remote_path)
            
            def _download():
                with open(local_path, 'wb') as f:
                    download_stream = blob_client.download_blob()
                    f.write(download_stream.readall())
            call_with_retry(_download)
            return True
        except Exception as e:
            print(f"Azure Blob download error: {str(e)}")
            return False

    def download_to_memory(self, remote_path: str) -> bytes:
        """Download blob to memory."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            return call_with_retry(
                lambda: blob_client.download_blob().readall()
            )
        except Exception as e:
            print(f"Azure Blob download to memory error: {str(e)}")
            raise
    
    def upload_file(
        self,
        local_path: str,
        remote_path: str,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload file to Azure Blob."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            
            # Detect content type
            import mimetypes
            content_type, _ = mimetypes.guess_type(local_path)
            
            def _upload():
                with open(local_path, 'rb') as f:
                    blob_client.upload_blob(
                        f,
                        overwrite=True,
                        content_settings={'content_type': content_type} if content_type else None,
                        metadata=metadata
                    )
            call_with_retry(_upload)
            return blob_client.url
        except Exception as e:
            print(f"Azure Blob upload error: {str(e)}")
            raise
    
    def upload_from_memory(
        self,
        data: bytes,
        remote_path: str,
        content_type: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload data from memory to Azure Blob."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            
            from azure.storage.blob import ContentSettings
            content_settings = ContentSettings(content_type=content_type) if content_type else None
            
            call_with_retry(
                lambda: blob_client.upload_blob(
                    data,
                    overwrite=True,
                    content_settings=content_settings,
                    metadata=metadata
                )
            )
            return blob_client.url
        except Exception as e:
            print(f"Azure Blob upload from memory error: {str(e)}")
            raise
    
    def delete_file(self, remote_path: str) -> bool:
        """Delete blob from Azure."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            blob_client.delete_blob()
            return True
        except ResourceNotFoundError:
            return True  # Already deleted
        except Exception as e:
            print(f"Azure Blob delete error: {str(e)}")
            return False
    
    def get_file_url(self, remote_path: str, expiry_seconds: int = 3600) -> str:
        """Generate SAS URL for blob."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            
            # Generate SAS token
            sas_token = generate_blob_sas(
                account_name=self.blob_service_client.account_name,
                container_name=self.container_name,
                blob_name=remote_path,
                account_key=self.blob_service_client.credential.account_key,
                permission=BlobSasPermissions(read=True),
                expiry=datetime.utcnow() + timedelta(seconds=expiry_seconds)
            )
            
            return f"{blob_client.url}?{sas_token}"
        except Exception as e:
            print(f"Azure Blob URL generation error: {str(e)}")
            raise
    
    def file_exists(self, remote_path: str) -> bool:
        """Check if blob exists in Azure."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            blob_client.get_blob_properties()
            return True
        except ResourceNotFoundError:
            return False
        except Exception:
            return False
    
    def get_file_metadata(self, remote_path: str) -> Optional[StorageFile]:
        """Get blob metadata from Azure."""
        try:
            blob_client = self.container_client.get_blob_client(remote_path)
            properties = blob_client.get_blob_properties()
            
            filename = os.path.basename(remote_path)
            
            return StorageFile(
                name=filename,
                path=remote_path,
                size=properties.size,
                mime_type=properties.content_settings.content_type,
                modified_at=properties.last_modified,
                metadata=properties.metadata or {}
            )
        except ResourceNotFoundError:
            return None
        except Exception as e:
            print(f"Azure Blob metadata error: {str(e)}")
            raise

