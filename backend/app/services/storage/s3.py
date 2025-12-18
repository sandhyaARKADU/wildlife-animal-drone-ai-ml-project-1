"""
AWS S3 Storage Service Implementation.
"""
import os
from typing import List, Optional, Dict, Any
from datetime import datetime
import boto3
from botocore.exceptions import ClientError

from app.services.storage.base import BaseStorageService, StorageFile
from flask import current_app


class S3StorageService(BaseStorageService):
    """
    AWS S3 storage implementation.
    
    Supports:
    - Listing files in S3 buckets
    - Downloading images/videos for processing
    - Uploading processed results and thumbnails
    - Generating pre-signed URLs
    """
    
    def __init__(
        self,
        bucket_name: Optional[str] = None,
        region: Optional[str] = None,
        access_key: Optional[str] = None,
        secret_key: Optional[str] = None
    ):
        """
        Initialize S3 service.
        
        Args:
            bucket_name: S3 bucket name (or from config)
            region: AWS region (or from config)
            access_key: AWS access key (or from config/env)
            secret_key: AWS secret key (or from config/env)
        """
        self.bucket_name = bucket_name or current_app.config.get('AWS_S3_BUCKET')
        self.region = region or current_app.config.get('AWS_S3_REGION', 'us-east-1')
        
        # Initialize boto3 client
        self.s3_client = boto3.client(
            's3',
            region_name=self.region,
            aws_access_key_id=access_key or current_app.config.get('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=secret_key or current_app.config.get('AWS_SECRET_ACCESS_KEY')
        )
        self._connected = False
    
    def connect(self) -> bool:
        """Test connection to S3."""
        try:
            self.s3_client.head_bucket(Bucket=self.bucket_name)
            self._connected = True
            return True
        except ClientError as e:
            error_code = e.response.get('Error', {}).get('Code')
            print(f"S3 connection error: {error_code} - {str(e)}")
            return False
    
    def list_files(
        self,
        path: str,
        extensions: Optional[List[str]] = None,
        recursive: bool = False
    ) -> List[StorageFile]:
        """List files in S3 bucket path."""
        files = []
        prefix = path.strip('/')
        if prefix:
            prefix += '/'
        
        paginator = self.s3_client.get_paginator('list_objects_v2')
        
        # Use delimiter if not recursive
        params = {'Bucket': self.bucket_name, 'Prefix': prefix}
        if not recursive:
            params['Delimiter'] = '/'
        
        for page in paginator.paginate(**params):
            for obj in page.get('Contents', []):
                key = obj['Key']
                
                # Skip if it's a "folder"
                if key.endswith('/'):
                    continue
                
                # Filter by extension if specified
                if extensions:
                    if not any(key.lower().endswith(ext.lower()) for ext in extensions):
                        continue
                
                # Extract filename
                filename = os.path.basename(key)
                
                files.append(StorageFile(
                    name=filename,
                    path=key,
                    size=obj['Size'],
                    modified_at=obj.get('LastModified'),
                    metadata={'etag': obj.get('ETag')}
                ))
        
        return files
    
    def download_file(self, remote_path: str, local_path: str) -> bool:
        """Download file from S3 to local path."""
        try:
            # Ensure local directory exists
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            
            self.s3_client.download_file(
                self.bucket_name,
                remote_path,
                local_path
            )
            return True
        except ClientError as e:
            print(f"S3 download error: {str(e)}")
            return False
    
    def download_to_memory(self, remote_path: str) -> bytes:
        """Download file to memory."""
        try:
            response = self.s3_client.get_object(
                Bucket=self.bucket_name,
                Key=remote_path
            )
            return response['Body'].read()
        except ClientError as e:
            print(f"S3 download to memory error: {str(e)}")
            raise
    
    def upload_file(
        self,
        local_path: str,
        remote_path: str,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload file to S3."""
        try:
            extra_args = {}
            if metadata:
                extra_args['Metadata'] = metadata
            
            # Detect content type
            import mimetypes
            content_type, _ = mimetypes.guess_type(local_path)
            if content_type:
                extra_args['ContentType'] = content_type
            
            self.s3_client.upload_file(
                local_path,
                self.bucket_name,
                remote_path,
                ExtraArgs=extra_args if extra_args else None
            )
            
            return f"s3://{self.bucket_name}/{remote_path}"
        except ClientError as e:
            print(f"S3 upload error: {str(e)}")
            raise
    
    def upload_from_memory(
        self,
        data: bytes,
        remote_path: str,
        content_type: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> str:
        """Upload data from memory to S3."""
        try:
            extra_args = {}
            if content_type:
                extra_args['ContentType'] = content_type
            if metadata:
                extra_args['Metadata'] = metadata
            
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=remote_path,
                Body=data,
                **extra_args
            )
            
            return f"s3://{self.bucket_name}/{remote_path}"
        except ClientError as e:
            print(f"S3 upload from memory error: {str(e)}")
            raise
    
    def delete_file(self, remote_path: str) -> bool:
        """Delete file from S3."""
        try:
            self.s3_client.delete_object(
                Bucket=self.bucket_name,
                Key=remote_path
            )
            return True
        except ClientError as e:
            print(f"S3 delete error: {str(e)}")
            return False
    
    def get_file_url(self, remote_path: str, expiry_seconds: int = 3600) -> str:
        """Generate pre-signed URL for file."""
        try:
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': self.bucket_name,
                    'Key': remote_path
                },
                ExpiresIn=expiry_seconds
            )
            return url
        except ClientError as e:
            print(f"S3 URL generation error: {str(e)}")
            raise
    
    def file_exists(self, remote_path: str) -> bool:
        """Check if file exists in S3."""
        try:
            self.s3_client.head_object(
                Bucket=self.bucket_name,
                Key=remote_path
            )
            return True
        except ClientError as e:
            if e.response.get('Error', {}).get('Code') == '404':
                return False
            raise
    
    def get_file_metadata(self, remote_path: str) -> Optional[StorageFile]:
        """Get file metadata from S3."""
        try:
            response = self.s3_client.head_object(
                Bucket=self.bucket_name,
                Key=remote_path
            )
            
            filename = os.path.basename(remote_path)
            
            return StorageFile(
                name=filename,
                path=remote_path,
                size=response['ContentLength'],
                mime_type=response.get('ContentType'),
                modified_at=response.get('LastModified'),
                metadata=response.get('Metadata', {})
            )
        except ClientError as e:
            if e.response.get('Error', {}).get('Code') == '404':
                return None
            raise

