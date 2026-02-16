"""
Google Drive Storage Service Implementation.
"""
import os
import io
from typing import List, Optional, Dict
from datetime import datetime

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload, MediaFileUpload, MediaIoBaseUpload

from app.services.storage.base import BaseStorageService, StorageFile
from app.utils.retry import call_with_retry


class GoogleDriveStorageService(BaseStorageService):
    """
    Google Drive storage implementation.
    
    Supports:
    - Listing files in Drive folders
    - Downloading images/videos for processing
    - Uploading processed results
    - Generating shareable URLs
    """
    
    # MIME type mappings
    FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder'
    
    def __init__(
        self,
        credentials_file: Optional[str] = None,
        folder_id: Optional[str] = None
    ):
        """
        Initialize Google Drive service.
        
        Args:
            credentials_file: Path to service account JSON
            folder_id: Root folder ID to use (or from config)
        """
        self.folder_id = folder_id or os.getenv('GOOGLE_DRIVE_FOLDER_ID')
        
        credentials_path = credentials_file or os.getenv('GOOGLE_DRIVE_CREDENTIALS_FILE')
        
        if credentials_path:
            credentials = service_account.Credentials.from_service_account_file(
                credentials_path,
                scopes=['https://www.googleapis.com/auth/drive']
            )
            self.service = build('drive', 'v3', credentials=credentials)
        else:
            raise ValueError("Google Drive credentials file is required")
        
        self._connected = False
    
    def connect(self) -> bool:
        """Test connection to Google Drive."""
        try:
            if self.folder_id:
                call_with_retry(
                    lambda: self.service.files().get(
                        fileId=self.folder_id, fields='id, name'
                    ).execute()
                )
            else:
                call_with_retry(
                    lambda: self.service.files().list(pageSize=1).execute()
                )
            self._connected = True
            return True
        except Exception as e:
            print(f"Google Drive connection error: {str(e)}")
            return False
    
    def list_files(
        self,
        path: str,
        extensions: Optional[List[str]] = None,
        recursive: bool = False
    ) -> List[StorageFile]:
        """
        List files in Google Drive folder.
        
        Note: 'path' is interpreted as folder ID or folder name.
        """
        files = []
        
        # Determine the folder ID to search in
        folder_id = path if path and len(path) > 20 else self.folder_id
        
        # Build query
        query_parts = []
        if folder_id:
            query_parts.append(f"'{folder_id}' in parents")
        query_parts.append("trashed = false")
        
        # Don't include folders unless recursive
        if not recursive:
            query_parts.append(f"mimeType != '{self.FOLDER_MIME_TYPE}'")
        
        query = " and ".join(query_parts)
        
        page_token = None
        while True:
            response = call_with_retry(
                lambda: self.service.files().list(
                    q=query,
                    spaces='drive',
                    fields='nextPageToken, files(id, name, mimeType, size, modifiedTime)',
                    pageToken=page_token
                ).execute()
            )
            
            for file in response.get('files', []):
                filename = file['name']
                mime_type = file.get('mimeType', '')
                
                # Skip folders
                if mime_type == self.FOLDER_MIME_TYPE:
                    if recursive:
                        # Recursively list files in subfolders
                        sub_files = self.list_files(file['id'], extensions, recursive)
                        files.extend(sub_files)
                    continue
                
                # Filter by extension if specified
                if extensions:
                    if not any(filename.lower().endswith(ext.lower()) for ext in extensions):
                        continue
                
                # Parse modified time
                modified_at = None
                if file.get('modifiedTime'):
                    modified_at = datetime.fromisoformat(
                        file['modifiedTime'].replace('Z', '+00:00')
                    )
                
                files.append(StorageFile(
                    name=filename,
                    path=file['id'],  # Use file ID as path
                    size=int(file.get('size', 0)),
                    mime_type=mime_type,
                    modified_at=modified_at,
                    metadata={'drive_id': file['id']}
                ))
            
            page_token = response.get('nextPageToken')
            if not page_token:
                break
        
        return files
    
    def download_file(self, remote_path: str, local_path: str) -> bool:
        """
        Download file from Google Drive.
        
        Args:
            remote_path: File ID in Google Drive
            local_path: Local destination path
        """
        try:
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            
            request = self.service.files().get_media(fileId=remote_path)
            
            with open(local_path, 'wb') as f:
                downloader = MediaIoBaseDownload(f, request)
                done = False
                while not done:
                    status, done = downloader.next_chunk()
            
            return True
        except Exception as e:
            print(f"Google Drive download error: {str(e)}")
            return False
    
    def download_to_memory(self, remote_path: str) -> bytes:
        """Download file to memory."""
        try:
            request = self.service.files().get_media(fileId=remote_path)
            
            file_buffer = io.BytesIO()
            downloader = MediaIoBaseDownload(file_buffer, request)
            done = False
            while not done:
                status, done = downloader.next_chunk()
            
            return file_buffer.getvalue()
        except Exception as e:
            print(f"Google Drive download to memory error: {str(e)}")
            raise
    
    def upload_file(
        self,
        local_path: str,
        remote_path: str,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """
        Upload file to Google Drive.
        
        Args:
            local_path: Local file path
            remote_path: Filename for uploaded file (or folder_id/filename)
        """
        try:
            # Parse remote_path for folder and filename
            if '/' in remote_path:
                parent_id, filename = remote_path.rsplit('/', 1)
            else:
                parent_id = self.folder_id
                filename = remote_path
            
            file_metadata = {
                'name': filename
            }
            if parent_id:
                file_metadata['parents'] = [parent_id]
            
            # Detect MIME type
            import mimetypes
            mime_type, _ = mimetypes.guess_type(local_path)
            
            media = MediaFileUpload(
                local_path,
                mimetype=mime_type,
                resumable=True
            )
            
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id, webViewLink'
            ).execute()
            
            return file.get('webViewLink', file['id'])
        except Exception as e:
            print(f"Google Drive upload error: {str(e)}")
            raise
    
    def upload_from_memory(
        self,
        data: bytes,
        remote_path: str,
        content_type: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload data from memory to Google Drive."""
        try:
            # Parse remote_path for folder and filename
            if '/' in remote_path:
                parent_id, filename = remote_path.rsplit('/', 1)
            else:
                parent_id = self.folder_id
                filename = remote_path
            
            file_metadata = {
                'name': filename
            }
            if parent_id:
                file_metadata['parents'] = [parent_id]
            
            media = MediaIoBaseUpload(
                io.BytesIO(data),
                mimetype=content_type or 'application/octet-stream',
                resumable=True
            )
            
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id, webViewLink'
            ).execute()
            
            return file.get('webViewLink', file['id'])
        except Exception as e:
            print(f"Google Drive upload from memory error: {str(e)}")
            raise
    
    def delete_file(self, remote_path: str) -> bool:
        """Delete file from Google Drive."""
        try:
            self.service.files().delete(fileId=remote_path).execute()
            return True
        except Exception as e:
            print(f"Google Drive delete error: {str(e)}")
            return False
    
    def get_file_url(self, remote_path: str, expiry_seconds: int = 3600) -> str:
        """
        Get shareable URL for file.
        
        Note: Google Drive URLs don't expire like S3 pre-signed URLs.
        This creates/returns the webViewLink.
        """
        try:
            file = self.service.files().get(
                fileId=remote_path,
                fields='webViewLink, webContentLink'
            ).execute()
            
            return file.get('webContentLink') or file.get('webViewLink')
        except Exception as e:
            print(f"Google Drive URL generation error: {str(e)}")
            raise
    
    def file_exists(self, remote_path: str) -> bool:
        """Check if file exists in Google Drive."""
        try:
            self.service.files().get(fileId=remote_path, fields='id').execute()
            return True
        except Exception:
            return False
    
    def get_file_metadata(self, remote_path: str) -> Optional[StorageFile]:
        """Get file metadata from Google Drive."""
        try:
            file = self.service.files().get(
                fileId=remote_path,
                fields='id, name, mimeType, size, modifiedTime'
            ).execute()
            
            modified_at = None
            if file.get('modifiedTime'):
                modified_at = datetime.fromisoformat(
                    file['modifiedTime'].replace('Z', '+00:00')
                )
            
            return StorageFile(
                name=file['name'],
                path=file['id'],
                size=int(file.get('size', 0)),
                mime_type=file.get('mimeType'),
                modified_at=modified_at,
                metadata={'drive_id': file['id']}
            )
        except Exception as e:
            print(f"Google Drive metadata error: {str(e)}")
            return None

