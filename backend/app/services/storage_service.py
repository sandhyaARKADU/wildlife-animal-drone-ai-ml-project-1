"""
Storage Service - Multi-provider storage abstraction
Supports: AWS S3, Google Drive, Azure Blob, Local filesystem
"""
import os
import io
from abc import ABC, abstractmethod
from typing import List, Optional, BinaryIO
from dataclasses import dataclass
from datetime import datetime

import boto3
from botocore.exceptions import ClientError


@dataclass
class FileInfo:
    """File information from storage provider"""
    id: str
    name: str
    path: str
    size: int
    mime_type: str
    modified_at: datetime
    provider: str
    is_folder: bool = False
    thumbnail_url: Optional[str] = None


class StorageService(ABC):
    """Abstract base class for storage providers"""
    
    @abstractmethod
    def list_files(self, path: str = '', extensions: List[str] = None) -> List[FileInfo]:
        """List files in the given path"""
        pass
    
    @abstractmethod
    def download_file(self, file_id: str) -> bytes:
        """Download file content"""
        pass
    
    @abstractmethod
    def upload_file(self, data: bytes, path: str, filename: str) -> str:
        """Upload file and return file ID"""
        pass
    
    @abstractmethod
    def delete_file(self, file_id: str) -> bool:
        """Delete a file"""
        pass
    
    @abstractmethod
    def get_file_url(self, file_id: str, expires_in: int = 3600) -> str:
        """Get a temporary URL for the file"""
        pass
    
    @abstractmethod
    def file_exists(self, file_id: str) -> bool:
        """Check if file exists"""
        pass


class S3StorageService(StorageService):
    """AWS S3 storage provider"""
    
    def __init__(self, config: dict):
        self.bucket = config.get('bucket')
        self.region = config.get('region', 'us-east-1')
        self.prefix = config.get('prefix', '')
        
        self.client = boto3.client(
            's3',
            aws_access_key_id=config.get('access_key_id'),
            aws_secret_access_key=config.get('secret_access_key'),
            region_name=self.region
        )
    
    def list_files(self, path: str = '', extensions: List[str] = None) -> List[FileInfo]:
        """List files in S3 bucket/prefix"""
        files = []
        prefix = os.path.join(self.prefix, path).strip('/')
        if prefix:
            prefix += '/'
        
        try:
            paginator = self.client.get_paginator('list_objects_v2')
            for page in paginator.paginate(Bucket=self.bucket, Prefix=prefix, Delimiter='/'):
                # Process folders
                for prefix_obj in page.get('CommonPrefixes', []):
                    folder_name = prefix_obj['Prefix'].rstrip('/').split('/')[-1]
                    files.append(FileInfo(
                        id=prefix_obj['Prefix'],
                        name=folder_name,
                        path=prefix_obj['Prefix'],
                        size=0,
                        mime_type='folder',
                        modified_at=datetime.utcnow(),
                        provider='s3',
                        is_folder=True
                    ))
                
                # Process files
                for obj in page.get('Contents', []):
                    key = obj['Key']
                    if key.endswith('/'):
                        continue
                    
                    filename = key.split('/')[-1]
                    ext = filename.split('.')[-1].lower() if '.' in filename else ''
                    
                    # Filter by extension if specified
                    if extensions and ext not in extensions:
                        continue
                    
                    # Determine MIME type
                    mime_type = self._get_mime_type(filename)
                    
                    files.append(FileInfo(
                        id=key,
                        name=filename,
                        path=key,
                        size=obj['Size'],
                        mime_type=mime_type,
                        modified_at=obj['LastModified'],
                        provider='s3'
                    ))
        except ClientError as e:
            raise Exception(f"S3 list error: {e}")
        
        return files
    
    def download_file(self, file_id: str) -> bytes:
        """Download file from S3"""
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=file_id)
            return response['Body'].read()
        except ClientError as e:
            raise Exception(f"S3 download error: {e}")
    
    def upload_file(self, data: bytes, path: str, filename: str) -> str:
        """Upload file to S3"""
        key = os.path.join(self.prefix, path, filename).strip('/')
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=key,
                Body=data,
                ContentType=self._get_mime_type(filename)
            )
            return key
        except ClientError as e:
            raise Exception(f"S3 upload error: {e}")
    
    def delete_file(self, file_id: str) -> bool:
        """Delete file from S3"""
        try:
            self.client.delete_object(Bucket=self.bucket, Key=file_id)
            return True
        except ClientError:
            return False
    
    def get_file_url(self, file_id: str, expires_in: int = 3600) -> str:
        """Get presigned URL for file"""
        try:
            url = self.client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket, 'Key': file_id},
                ExpiresIn=expires_in
            )
            return url
        except ClientError as e:
            raise Exception(f"S3 URL generation error: {e}")
    
    def file_exists(self, file_id: str) -> bool:
        """Check if file exists in S3"""
        try:
            self.client.head_object(Bucket=self.bucket, Key=file_id)
            return True
        except ClientError:
            return False
    
    @staticmethod
    def _get_mime_type(filename: str) -> str:
        """Get MIME type from filename"""
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        mime_types = {
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'png': 'image/png', 'gif': 'image/gif',
            'mp4': 'video/mp4', 'avi': 'video/x-msvideo',
            'mov': 'video/quicktime', 'mkv': 'video/x-matroska',
            'webm': 'video/webm'
        }
        return mime_types.get(ext, 'application/octet-stream')


class GoogleDriveStorageService(StorageService):
    """Google Drive storage provider"""
    
    def __init__(self, config: dict):
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        
        self.folder_id = config.get('folder_id')
        
        # Build credentials from config
        creds = Credentials(
            token=config.get('access_token'),
            refresh_token=config.get('refresh_token'),
            token_uri='https://oauth2.googleapis.com/token',
            client_id=config.get('client_id'),
            client_secret=config.get('client_secret')
        )
        
        self.service = build('drive', 'v3', credentials=creds)
    
    def list_files(self, path: str = '', extensions: List[str] = None) -> List[FileInfo]:
        """List files in Google Drive folder"""
        files = []
        folder_id = path if path else self.folder_id
        
        try:
            query = f"'{folder_id}' in parents and trashed = false"
            
            # Filter by mime types if extensions provided
            if extensions:
                mime_queries = []
                for ext in extensions:
                    mime = self._ext_to_mime(ext)
                    if mime:
                        mime_queries.append(f"mimeType = '{mime}'")
                if mime_queries:
                    query += f" and ({' or '.join(mime_queries)})"
            
            results = self.service.files().list(
                q=query,
                fields="files(id, name, mimeType, size, modifiedTime, thumbnailLink)",
                pageSize=1000
            ).execute()
            
            for item in results.get('files', []):
                is_folder = item['mimeType'] == 'application/vnd.google-apps.folder'
                files.append(FileInfo(
                    id=item['id'],
                    name=item['name'],
                    path=item['id'],
                    size=int(item.get('size', 0)),
                    mime_type=item['mimeType'],
                    modified_at=datetime.fromisoformat(item['modifiedTime'].replace('Z', '+00:00')),
                    provider='gdrive',
                    is_folder=is_folder,
                    thumbnail_url=item.get('thumbnailLink')
                ))
        except Exception as e:
            raise Exception(f"Google Drive list error: {e}")
        
        return files
    
    def download_file(self, file_id: str) -> bytes:
        """Download file from Google Drive"""
        from googleapiclient.http import MediaIoBaseDownload
        
        try:
            request = self.service.files().get_media(fileId=file_id)
            buffer = io.BytesIO()
            downloader = MediaIoBaseDownload(buffer, request)
            
            done = False
            while not done:
                _, done = downloader.next_chunk()
            
            buffer.seek(0)
            return buffer.read()
        except Exception as e:
            raise Exception(f"Google Drive download error: {e}")
    
    def upload_file(self, data: bytes, path: str, filename: str) -> str:
        """Upload file to Google Drive"""
        from googleapiclient.http import MediaIoBaseUpload
        
        try:
            folder_id = path if path else self.folder_id
            
            file_metadata = {
                'name': filename,
                'parents': [folder_id]
            }
            
            media = MediaIoBaseUpload(
                io.BytesIO(data),
                mimetype=self._get_mime_type(filename),
                resumable=True
            )
            
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id'
            ).execute()
            
            return file['id']
        except Exception as e:
            raise Exception(f"Google Drive upload error: {e}")
    
    def delete_file(self, file_id: str) -> bool:
        """Delete file from Google Drive"""
        try:
            self.service.files().delete(fileId=file_id).execute()
            return True
        except Exception:
            return False
    
    def get_file_url(self, file_id: str, expires_in: int = 3600) -> str:
        """Get web content link for file"""
        try:
            file = self.service.files().get(
                fileId=file_id,
                fields='webContentLink'
            ).execute()
            return file.get('webContentLink', '')
        except Exception as e:
            raise Exception(f"Google Drive URL error: {e}")
    
    def file_exists(self, file_id: str) -> bool:
        """Check if file exists"""
        try:
            self.service.files().get(fileId=file_id, fields='id').execute()
            return True
        except Exception:
            return False
    
    @staticmethod
    def _ext_to_mime(ext: str) -> Optional[str]:
        """Convert extension to MIME type"""
        mime_types = {
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'png': 'image/png', 'gif': 'image/gif',
            'mp4': 'video/mp4', 'avi': 'video/x-msvideo',
            'mov': 'video/quicktime', 'mkv': 'video/x-matroska'
        }
        return mime_types.get(ext.lower())
    
    @staticmethod
    def _get_mime_type(filename: str) -> str:
        """Get MIME type from filename"""
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        return GoogleDriveStorageService._ext_to_mime(ext) or 'application/octet-stream'


class AzureBlobStorageService(StorageService):
    """Azure Blob storage provider"""
    
    def __init__(self, config: dict):
        from azure.storage.blob import BlobServiceClient
        
        self.container_name = config.get('container')
        self.prefix = config.get('prefix', '')
        
        # Connect using connection string or account key
        if 'connection_string' in config:
            self.blob_service = BlobServiceClient.from_connection_string(
                config['connection_string']
            )
        else:
            account_url = f"https://{config['account_name']}.blob.core.windows.net"
            self.blob_service = BlobServiceClient(
                account_url=account_url,
                credential=config.get('account_key')
            )
        
        self.container_client = self.blob_service.get_container_client(self.container_name)
    
    def list_files(self, path: str = '', extensions: List[str] = None) -> List[FileInfo]:
        """List files in Azure Blob container"""
        files = []
        prefix = os.path.join(self.prefix, path).strip('/')
        if prefix:
            prefix += '/'
        
        try:
            blobs = self.container_client.list_blobs(name_starts_with=prefix)
            
            for blob in blobs:
                filename = blob.name.split('/')[-1]
                ext = filename.split('.')[-1].lower() if '.' in filename else ''
                
                # Filter by extension
                if extensions and ext not in extensions:
                    continue
                
                files.append(FileInfo(
                    id=blob.name,
                    name=filename,
                    path=blob.name,
                    size=blob.size,
                    mime_type=blob.content_settings.content_type or 'application/octet-stream',
                    modified_at=blob.last_modified,
                    provider='azure'
                ))
        except Exception as e:
            raise Exception(f"Azure list error: {e}")
        
        return files
    
    def download_file(self, file_id: str) -> bytes:
        """Download file from Azure Blob"""
        try:
            blob_client = self.container_client.get_blob_client(file_id)
            return blob_client.download_blob().readall()
        except Exception as e:
            raise Exception(f"Azure download error: {e}")
    
    def upload_file(self, data: bytes, path: str, filename: str) -> str:
        """Upload file to Azure Blob"""
        try:
            blob_name = os.path.join(self.prefix, path, filename).strip('/')
            blob_client = self.container_client.get_blob_client(blob_name)
            blob_client.upload_blob(data, overwrite=True)
            return blob_name
        except Exception as e:
            raise Exception(f"Azure upload error: {e}")
    
    def delete_file(self, file_id: str) -> bool:
        """Delete file from Azure Blob"""
        try:
            blob_client = self.container_client.get_blob_client(file_id)
            blob_client.delete_blob()
            return True
        except Exception:
            return False
    
    def get_file_url(self, file_id: str, expires_in: int = 3600) -> str:
        """Get SAS URL for file"""
        from azure.storage.blob import generate_blob_sas, BlobSasPermissions
        from datetime import timedelta
        
        try:
            sas_token = generate_blob_sas(
                account_name=self.blob_service.account_name,
                container_name=self.container_name,
                blob_name=file_id,
                account_key=self.blob_service.credential.account_key,
                permission=BlobSasPermissions(read=True),
                expiry=datetime.utcnow() + timedelta(seconds=expires_in)
            )
            blob_client = self.container_client.get_blob_client(file_id)
            return f"{blob_client.url}?{sas_token}"
        except Exception as e:
            raise Exception(f"Azure URL error: {e}")
    
    def file_exists(self, file_id: str) -> bool:
        """Check if blob exists"""
        try:
            blob_client = self.container_client.get_blob_client(file_id)
            return blob_client.exists()
        except Exception:
            return False


class LocalStorageService(StorageService):
    """Local filesystem storage provider"""
    
    def __init__(self, config: dict):
        self.base_path = config.get('base_path', 'uploads')
        os.makedirs(self.base_path, exist_ok=True)
    
    def list_files(self, path: str = '', extensions: List[str] = None) -> List[FileInfo]:
        """List files in local directory"""
        files = []
        full_path = os.path.join(self.base_path, path)
        
        if not os.path.exists(full_path):
            return files
        
        for item in os.listdir(full_path):
            item_path = os.path.join(full_path, item)
            rel_path = os.path.join(path, item) if path else item
            
            is_folder = os.path.isdir(item_path)
            
            if not is_folder:
                ext = item.split('.')[-1].lower() if '.' in item else ''
                if extensions and ext not in extensions:
                    continue
            
            stat = os.stat(item_path)
            
            files.append(FileInfo(
                id=rel_path,
                name=item,
                path=rel_path,
                size=stat.st_size if not is_folder else 0,
                mime_type='folder' if is_folder else self._get_mime_type(item),
                modified_at=datetime.fromtimestamp(stat.st_mtime),
                provider='local',
                is_folder=is_folder
            ))
        
        return files
    
    def download_file(self, file_id: str) -> bytes:
        """Read file from local filesystem"""
        full_path = os.path.join(self.base_path, file_id)
        with open(full_path, 'rb') as f:
            return f.read()
    
    def upload_file(self, data: bytes, path: str, filename: str) -> str:
        """Write file to local filesystem"""
        dir_path = os.path.join(self.base_path, path)
        os.makedirs(dir_path, exist_ok=True)
        
        file_path = os.path.join(dir_path, filename)
        rel_path = os.path.join(path, filename) if path else filename
        
        with open(file_path, 'wb') as f:
            f.write(data)
        
        return rel_path
    
    def delete_file(self, file_id: str) -> bool:
        """Delete file from local filesystem"""
        try:
            full_path = os.path.join(self.base_path, file_id)
            os.remove(full_path)
            return True
        except Exception:
            return False
    
    def get_file_url(self, file_id: str, expires_in: int = 3600) -> str:
        """Return local file path (no URL for local storage)"""
        return os.path.join(self.base_path, file_id)
    
    def file_exists(self, file_id: str) -> bool:
        """Check if file exists"""
        full_path = os.path.join(self.base_path, file_id)
        return os.path.exists(full_path)
    
    @staticmethod
    def _get_mime_type(filename: str) -> str:
        """Get MIME type from filename"""
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        mime_types = {
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'png': 'image/png', 'gif': 'image/gif',
            'mp4': 'video/mp4', 'avi': 'video/x-msvideo',
            'mov': 'video/quicktime', 'mkv': 'video/x-matroska'
        }
        return mime_types.get(ext, 'application/octet-stream')


class StorageFactory:
    """Factory for creating storage service instances"""
    
    _providers = {
        's3': S3StorageService,
        'gdrive': GoogleDriveStorageService,
        'azure': AzureBlobStorageService,
        'local': LocalStorageService
    }
    
    @classmethod
    def create(cls, provider: str, config: dict) -> StorageService:
        """
        Create a storage service instance.
        
        Args:
            provider: Storage provider name ('s3', 'gdrive', 'azure', 'local')
            config: Provider-specific configuration
        
        Returns:
            StorageService instance
        
        Raises:
            ValueError: If provider is not supported
        """
        if provider not in cls._providers:
            raise ValueError(f"Unsupported storage provider: {provider}")
        
        return cls._providers[provider](config)
    
    @classmethod
    def get_supported_providers(cls) -> List[str]:
        """Get list of supported storage providers"""
        return list(cls._providers.keys())

