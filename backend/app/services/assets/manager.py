"""
Asset Manager - Manages media assets (images, videos) and their metadata
"""
import os
import uuid
import hashlib
from datetime import datetime
from typing import Optional, List, Dict, Tuple
from dataclasses import dataclass

from sqlalchemy.orm import Session


@dataclass
class AssetInfo:
    """Information about a media asset"""
    id: str
    filename: str
    file_type: str  # 'image' or 'video'
    mime_type: str
    file_size: int
    file_hash: str
    storage_path: str
    storage_provider: str  # 'local', 's3', 'azure', 'gcs'
    thumbnail_path: Optional[str]
    width: Optional[int]
    height: Optional[int]
    duration: Optional[float]  # For videos
    created_at: datetime
    metadata: Dict


class AssetManager:
    """
    Manages media assets including storage, retrieval, and metadata.
    Supports local and cloud storage backends.
    """
    
    # Supported file types
    IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff'}
    VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv'}
    
    MIME_TYPES = {
        'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
        'png': 'image/png', 'gif': 'image/gif',
        'webp': 'image/webp', 'bmp': 'image/bmp',
        'tiff': 'image/tiff',
        'mp4': 'video/mp4', 'avi': 'video/x-msvideo',
        'mov': 'video/quicktime', 'mkv': 'video/x-matroska',
        'webm': 'video/webm', 'flv': 'video/x-flv'
    }
    
    def __init__(self, base_path: str = None):
        """
        Initialize asset manager.
        
        Args:
            base_path: Base path for local storage (default: uploads/)
        """
        self.base_path = base_path or os.path.join(
            os.path.dirname(__file__), '..', '..', '..', 'uploads'
        )
        self.base_path = os.path.abspath(self.base_path)
        os.makedirs(self.base_path, exist_ok=True)
        
        # Thumbnail directory
        self.thumbnail_path = os.path.join(self.base_path, 'thumbnails')
        os.makedirs(self.thumbnail_path, exist_ok=True)
    
    def save_asset(
        self,
        db: Session,
        file_data: bytes,
        filename: str,
        mission_id: Optional[str] = None,
        storage_provider: str = 'local',
        storage_config: Optional[Dict] = None
    ) -> AssetInfo:
        """
        Save a media asset.
        
        Args:
            db: Database session
            file_data: Raw file bytes
            filename: Original filename
            mission_id: Optional mission ID to associate with
            storage_provider: Storage provider ('local', 's3', 'azure', 'gcs')
            storage_config: Storage configuration for cloud providers
            
        Returns:
            AssetInfo with saved asset details
        """
        from app.models.media_asset import MediaAsset
        
        # Generate asset ID
        asset_id = str(uuid.uuid4())
        
        # Determine file type
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        if ext in self.IMAGE_EXTENSIONS:
            file_type = 'image'
        elif ext in self.VIDEO_EXTENSIONS:
            file_type = 'video'
        else:
            file_type = 'unknown'
        
        mime_type = self.MIME_TYPES.get(ext, 'application/octet-stream')
        
        # Calculate hash
        file_hash = hashlib.sha256(file_data).hexdigest()
        
        # Get dimensions
        width, height, duration = self._get_media_dimensions(file_data, file_type)
        
        # Save to storage
        if storage_provider == 'local':
            storage_path = self._save_local(asset_id, filename, file_data)
        else:
            storage_path = self._save_cloud(
                asset_id, filename, file_data, 
                storage_provider, storage_config
            )
        
        # Generate thumbnail for images
        thumbnail_path = None
        if file_type == 'image':
            thumbnail_path = self._generate_thumbnail(asset_id, file_data)
        
        # Save to database
        asset = MediaAsset(
            id=asset_id,
            mission_id=mission_id,
            filename=filename,
            file_type=file_type,
            mime_type=mime_type,
            file_size=len(file_data),
            file_hash=file_hash,
            storage_path=storage_path,
            storage_provider=storage_provider,
            thumbnail_path=thumbnail_path,
            width=width,
            height=height,
            duration=duration,
            created_at=datetime.utcnow()
        )
        db.add(asset)
        db.commit()
        
        return AssetInfo(
            id=asset_id,
            filename=filename,
            file_type=file_type,
            mime_type=mime_type,
            file_size=len(file_data),
            file_hash=file_hash,
            storage_path=storage_path,
            storage_provider=storage_provider,
            thumbnail_path=thumbnail_path,
            width=width,
            height=height,
            duration=duration,
            created_at=datetime.utcnow(),
            metadata={}
        )
    
    def get_asset(self, db: Session, asset_id: str) -> Optional[AssetInfo]:
        """
        Get asset information by ID.
        
        Args:
            db: Database session
            asset_id: Asset ID
            
        Returns:
            AssetInfo or None if not found
        """
        from app.models.media_asset import MediaAsset
        
        asset = db.query(MediaAsset).filter(MediaAsset.id == asset_id).first()
        if not asset:
            return None
        
        return AssetInfo(
            id=asset.id,
            filename=asset.filename,
            file_type=asset.file_type,
            mime_type=asset.mime_type,
            file_size=asset.file_size,
            file_hash=asset.file_hash,
            storage_path=asset.storage_path,
            storage_provider=asset.storage_provider,
            thumbnail_path=asset.thumbnail_path,
            width=asset.width,
            height=asset.height,
            duration=asset.duration,
            created_at=asset.created_at,
            metadata=asset.metadata or {}
        )
    
    def get_asset_data(self, db: Session, asset_id: str) -> Optional[bytes]:
        """
        Get the raw file data for an asset.
        
        Args:
            db: Database session
            asset_id: Asset ID
            
        Returns:
            File bytes or None if not found
        """
        asset = self.get_asset(db, asset_id)
        if not asset:
            return None
        
        if asset.storage_provider == 'local':
            return self._load_local(asset.storage_path)
        else:
            return self._load_cloud(
                asset.storage_path,
                asset.storage_provider
            )
    
    def delete_asset(self, db: Session, asset_id: str) -> bool:
        """
        Delete an asset.
        
        Args:
            db: Database session
            asset_id: Asset ID
            
        Returns:
            True if deleted, False if not found
        """
        from app.models.media_asset import MediaAsset
        
        asset = db.query(MediaAsset).filter(MediaAsset.id == asset_id).first()
        if not asset:
            return False
        
        # Delete file from storage
        if asset.storage_provider == 'local':
            self._delete_local(asset.storage_path)
            if asset.thumbnail_path:
                self._delete_local(asset.thumbnail_path)
        
        # Delete from database
        db.delete(asset)
        db.commit()
        
        return True
    
    def list_assets(
        self,
        db: Session,
        mission_id: Optional[str] = None,
        file_type: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[AssetInfo]:
        """
        List assets with optional filtering.
        
        Args:
            db: Database session
            mission_id: Filter by mission ID
            file_type: Filter by file type ('image' or 'video')
            limit: Maximum results
            offset: Pagination offset
            
        Returns:
            List of AssetInfo objects
        """
        from app.models.media_asset import MediaAsset
        
        query = db.query(MediaAsset)
        
        if mission_id:
            query = query.filter(MediaAsset.mission_id == mission_id)
        if file_type:
            query = query.filter(MediaAsset.file_type == file_type)
        
        assets = query.order_by(MediaAsset.created_at.desc()).limit(limit).offset(offset).all()
        
        return [
            AssetInfo(
                id=a.id,
                filename=a.filename,
                file_type=a.file_type,
                mime_type=a.mime_type,
                file_size=a.file_size,
                file_hash=a.file_hash,
                storage_path=a.storage_path,
                storage_provider=a.storage_provider,
                thumbnail_path=a.thumbnail_path,
                width=a.width,
                height=a.height,
                duration=a.duration,
                created_at=a.created_at,
                metadata=a.metadata or {}
            )
            for a in assets
        ]
    
    def _save_local(self, asset_id: str, filename: str, file_data: bytes) -> str:
        """Save file to local storage"""
        # Create subdirectory based on date
        date_dir = datetime.utcnow().strftime('%Y/%m/%d')
        full_dir = os.path.join(self.base_path, date_dir)
        os.makedirs(full_dir, exist_ok=True)
        
        # Generate unique filename
        ext = filename.split('.')[-1] if '.' in filename else ''
        new_filename = f"{asset_id}.{ext}" if ext else asset_id
        
        file_path = os.path.join(full_dir, new_filename)
        
        with open(file_path, 'wb') as f:
            f.write(file_data)
        
        return file_path
    
    def _save_cloud(
        self, 
        asset_id: str, 
        filename: str, 
        file_data: bytes,
        provider: str,
        config: Dict
    ) -> str:
        """Save file to cloud storage"""
        from app.services.storage_service import StorageFactory
        
        storage = StorageFactory.create(provider, config)
        
        # Generate path
        date_path = datetime.utcnow().strftime('%Y/%m/%d')
        ext = filename.split('.')[-1] if '.' in filename else ''
        new_filename = f"{asset_id}.{ext}" if ext else asset_id
        
        return storage.upload_file(file_data, date_path, new_filename)
    
    def _load_local(self, path: str) -> Optional[bytes]:
        """Load file from local storage"""
        try:
            with open(path, 'rb') as f:
                return f.read()
        except FileNotFoundError:
            return None
    
    def _load_cloud(self, path: str, provider: str) -> Optional[bytes]:
        """Load file from cloud storage"""
        # Would need storage config - simplified for now
        return None
    
    def _delete_local(self, path: str):
        """Delete file from local storage"""
        try:
            os.remove(path)
        except FileNotFoundError:
            pass
    
    def _get_media_dimensions(
        self, 
        file_data: bytes, 
        file_type: str
    ) -> Tuple[Optional[int], Optional[int], Optional[float]]:
        """Get dimensions and duration of media file"""
        width, height, duration = None, None, None
        
        try:
            if file_type == 'image':
                from PIL import Image
                import io
                
                img = Image.open(io.BytesIO(file_data))
                width, height = img.size
                
            elif file_type == 'video':
                # Would need cv2 or similar for video dimensions
                pass
                
        except Exception:
            pass
        
        return width, height, duration
    
    def _generate_thumbnail(self, asset_id: str, file_data: bytes) -> Optional[str]:
        """Generate thumbnail for image"""
        try:
            from PIL import Image
            import io
            
            img = Image.open(io.BytesIO(file_data))
            img.thumbnail((300, 300))
            
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            thumb_path = os.path.join(self.thumbnail_path, f"{asset_id}_thumb.jpg")
            img.save(thumb_path, 'JPEG', quality=85)
            
            return thumb_path
            
        except Exception:
            return None


# Singleton instance
_manager: Optional[AssetManager] = None


def get_asset_manager() -> AssetManager:
    """Get singleton AssetManager instance"""
    global _manager
    if _manager is None:
        _manager = AssetManager()
    return _manager
