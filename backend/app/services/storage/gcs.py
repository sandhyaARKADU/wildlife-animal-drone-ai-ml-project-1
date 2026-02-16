"""
Google Cloud Storage Service Implementation.
"""
import os
from typing import List, Optional, Dict
from datetime import datetime, timedelta

from google.cloud import storage
from google.cloud.exceptions import NotFound

from app.services.storage.base import BaseStorageService, StorageFile
from app.utils.retry import call_with_retry


class GCSStorageService(BaseStorageService):
    """
    Google Cloud Storage implementation.
    
    Supports:
    - Listing files in GCS buckets
    - Downloading images/videos for processing
    - Uploading processed results and thumbnails
    - Generating signed URLs
    """
    
    def __init__(
        self,
        bucket_name: Optional[str] = None,
        credentials_file: Optional[str] = None
    ):
        """
        Initialize GCS service.
        
        Args:
            bucket_name: GCS bucket name (or from config)
            credentials_file: Path to service account JSON (or from config/env)
        """
        self.bucket_name = bucket_name or os.getenv('GCS_BUCKET')
        
        # Initialize client
        credentials_path = credentials_file or os.getenv('GCS_CREDENTIALS_FILE')
        
        if credentials_path:
            self.client = storage.Client.from_service_account_json(credentials_path)
        else:
            # Use default credentials (from GOOGLE_APPLICATION_CREDENTIALS env)
            self.client = storage.Client()
        
        self.bucket = None
        self._connected = False
    
    def connect(self) -> bool:
        """Test connection to GCS."""
        try:
            self.bucket = self.client.bucket(self.bucket_name)
            call_with_retry(lambda: self.bucket.reload())
            self._connected = True
            return True
        except Exception as e:
            print(f"GCS connection error: {str(e)}")
            return False
    
    def list_files(
        self,
        path: str,
        extensions: Optional[List[str]] = None,
        recursive: bool = False
    ) -> List[StorageFile]:
        """List files in GCS bucket path."""
        files = []
        prefix = path.strip('/')
        if prefix:
            prefix += '/'
        
        # Use delimiter if not recursive
        delimiter = None if recursive else '/'
        
        def _list():
            return list(self.client.list_blobs(
                self.bucket_name, prefix=prefix, delimiter=delimiter
            ))
        blobs = call_with_retry(_list)

        for blob in blobs:
            # Skip "folders"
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
                mime_type=blob.content_type,
                modified_at=blob.updated,
                metadata={'generation': blob.generation}
            ))
        
        return files
    
    def download_file(self, remote_path: str, local_path: str) -> bool:
        """Download file from GCS to local path."""
        try:
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            blob = self.bucket.blob(remote_path)
            call_with_retry(lambda: blob.download_to_filename(local_path))
            return True
        except Exception as e:
            print(f"GCS download error: {str(e)}")
            return False
    
    def download_to_memory(self, remote_path: str) -> bytes:
        """Download file to memory."""
        try:
            blob = self.bucket.blob(remote_path)
            return call_with_retry(lambda: blob.download_as_bytes())
        except Exception as e:
            print(f"GCS download to memory error: {str(e)}")
            raise
    
    def upload_file(
        self,
        local_path: str,
        remote_path: str,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload file to GCS."""
        try:
            blob = self.bucket.blob(remote_path)
            
            if metadata:
                blob.metadata = metadata
            
            call_with_retry(lambda: blob.upload_from_filename(local_path))
            return f"gs://{self.bucket_name}/{remote_path}"
        except Exception as e:
            print(f"GCS upload error: {str(e)}")
            raise
    
    def upload_from_memory(
        self,
        data: bytes,
        remote_path: str,
        content_type: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload data from memory to GCS."""
        try:
            blob = self.bucket.blob(remote_path)
            
            if metadata:
                blob.metadata = metadata
            
            call_with_retry(
                lambda: blob.upload_from_string(data, content_type=content_type)
            )
            return f"gs://{self.bucket_name}/{remote_path}"
        except Exception as e:
            print(f"GCS upload from memory error: {str(e)}")
            raise
    
    def delete_file(self, remote_path: str) -> bool:
        """Delete file from GCS."""
        try:
            blob = self.bucket.blob(remote_path)
            blob.delete()
            return True
        except NotFound:
            return True  # Already deleted
        except Exception as e:
            print(f"GCS delete error: {str(e)}")
            return False
    
    def get_file_url(self, remote_path: str, expiry_seconds: int = 3600) -> str:
        """Generate signed URL for file."""
        try:
            blob = self.bucket.blob(remote_path)
            url = blob.generate_signed_url(
                expiration=timedelta(seconds=expiry_seconds),
                method='GET'
            )
            return url
        except Exception as e:
            print(f"GCS URL generation error: {str(e)}")
            raise
    
    def file_exists(self, remote_path: str) -> bool:
        """Check if file exists in GCS."""
        try:
            blob = self.bucket.blob(remote_path)
            return blob.exists()
        except Exception:
            return False
    
    def get_file_metadata(self, remote_path: str) -> Optional[StorageFile]:
        """Get file metadata from GCS."""
        try:
            blob = self.bucket.blob(remote_path)
            blob.reload()  # Fetch metadata
            
            filename = os.path.basename(remote_path)
            
            return StorageFile(
                name=filename,
                path=remote_path,
                size=blob.size or 0,
                mime_type=blob.content_type,
                modified_at=blob.updated,
                metadata=blob.metadata or {}
            )
        except NotFound:
            return None
        except Exception as e:
            print(f"GCS metadata error: {str(e)}")
            raise

