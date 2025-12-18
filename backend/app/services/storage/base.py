"""
Base storage service interface.
"""
from abc import ABC, abstractmethod
from typing import List, Optional, BinaryIO, Dict, Any
from dataclasses import dataclass
from datetime import datetime


@dataclass
class StorageFile:
    """Represents a file in storage."""
    name: str
    path: str
    size: int
    mime_type: Optional[str] = None
    modified_at: Optional[datetime] = None
    metadata: Optional[Dict[str, Any]] = None
    
    def to_dict(self):
        return {
            'name': self.name,
            'path': self.path,
            'size': self.size,
            'mime_type': self.mime_type,
            'modified_at': self.modified_at.isoformat() if self.modified_at else None,
            'metadata': self.metadata
        }


class BaseStorageService(ABC):
    """
    Abstract base class for storage services.
    All storage providers (S3, GCS, Google Drive, Azure) implement this interface.
    """
    
    @abstractmethod
    def connect(self) -> bool:
        """
        Establish connection to storage service.
        Returns True if successful.
        """
        pass
    
    @abstractmethod
    def list_files(
        self, 
        path: str, 
        extensions: Optional[List[str]] = None,
        recursive: bool = False
    ) -> List[StorageFile]:
        """
        List files in a path/folder.
        
        Args:
            path: Folder path or prefix
            extensions: Optional list of file extensions to filter (e.g., ['.jpg', '.mp4'])
            recursive: Whether to list files recursively
            
        Returns:
            List of StorageFile objects
        """
        pass
    
    @abstractmethod
    def download_file(self, remote_path: str, local_path: str) -> bool:
        """
        Download a file from storage to local filesystem.
        
        Args:
            remote_path: Path in storage
            local_path: Local destination path
            
        Returns:
            True if successful
        """
        pass
    
    @abstractmethod
    def download_to_memory(self, remote_path: str) -> bytes:
        """
        Download a file to memory (bytes).
        
        Args:
            remote_path: Path in storage
            
        Returns:
            File contents as bytes
        """
        pass
    
    @abstractmethod
    def upload_file(
        self, 
        local_path: str, 
        remote_path: str,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """
        Upload a file to storage.
        
        Args:
            local_path: Local file path
            remote_path: Destination path in storage
            metadata: Optional metadata to attach
            
        Returns:
            URL or path of uploaded file
        """
        pass
    
    @abstractmethod
    def upload_from_memory(
        self,
        data: bytes,
        remote_path: str,
        content_type: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """
        Upload data from memory to storage.
        
        Args:
            data: File contents as bytes
            remote_path: Destination path in storage
            content_type: MIME type
            metadata: Optional metadata
            
        Returns:
            URL or path of uploaded file
        """
        pass
    
    @abstractmethod
    def delete_file(self, remote_path: str) -> bool:
        """
        Delete a file from storage.
        
        Args:
            remote_path: Path in storage
            
        Returns:
            True if successful
        """
        pass
    
    @abstractmethod
    def get_file_url(self, remote_path: str, expiry_seconds: int = 3600) -> str:
        """
        Get a signed/public URL for a file.
        
        Args:
            remote_path: Path in storage
            expiry_seconds: URL expiry time in seconds
            
        Returns:
            Accessible URL
        """
        pass
    
    @abstractmethod
    def file_exists(self, remote_path: str) -> bool:
        """
        Check if a file exists.
        
        Args:
            remote_path: Path in storage
            
        Returns:
            True if file exists
        """
        pass
    
    @abstractmethod
    def get_file_metadata(self, remote_path: str) -> Optional[StorageFile]:
        """
        Get metadata for a file.
        
        Args:
            remote_path: Path in storage
            
        Returns:
            StorageFile with metadata, or None if not found
        """
        pass
    
    def is_image(self, filename: str) -> bool:
        """Check if file is an image based on extension."""
        image_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'}
        return any(filename.lower().endswith(ext) for ext in image_extensions)
    
    def is_video(self, filename: str) -> bool:
        """Check if file is a video based on extension."""
        video_extensions = {'.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'}
        return any(filename.lower().endswith(ext) for ext in video_extensions)
    
    def is_media(self, filename: str) -> bool:
        """Check if file is image or video."""
        return self.is_image(filename) or self.is_video(filename)

