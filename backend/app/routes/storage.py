"""
Storage routes - manage media files from various storage services.
"""
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models import Mission, MediaAsset
from app.services.storage import StorageFactory, get_storage_service

storage_bp = Blueprint('storage', __name__)


@storage_bp.route('/providers', methods=['GET'])
@jwt_required()
def list_providers():
    """
    List supported storage providers.
    ---
    tags:
      - Storage
    security:
      - Bearer: []
    responses:
      200:
        description: List of supported storage providers
    """
    providers = [
        {
            'id': 's3',
            'name': 'Amazon S3',
            'description': 'AWS Simple Storage Service',
            'config_fields': ['bucket_name', 'region', 'access_key', 'secret_key']
        },
        {
            'id': 'gcs',
            'name': 'Google Cloud Storage',
            'description': 'Google Cloud Storage buckets',
            'config_fields': ['bucket_name', 'credentials_file']
        },
        {
            'id': 'google_drive',
            'name': 'Google Drive',
            'description': 'Google Drive folders',
            'config_fields': ['folder_id', 'credentials_file']
        },
        {
            'id': 'azure',
            'name': 'Azure Blob Storage',
            'description': 'Microsoft Azure Blob containers',
            'config_fields': ['container_name', 'connection_string']
        }
    ]
    
    return jsonify({'providers': providers}), 200


@storage_bp.route('/browse', methods=['POST'])
@jwt_required()
def browse_storage():
    """
    Browse files in a storage location.
    ---
    tags:
      - Storage
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - provider
            - path
          properties:
            provider:
              type: string
              enum: [s3, gcs, google_drive, azure]
            path:
              type: string
              description: Folder path or bucket prefix
            recursive:
              type: boolean
              default: false
            media_only:
              type: boolean
              default: true
              description: Filter to only images and videos
    responses:
      200:
        description: List of files
    """
    data = request.get_json()
    
    provider = data.get('provider')
    path = data.get('path', '')
    recursive = data.get('recursive', False)
    media_only = data.get('media_only', True)
    
    if not provider:
        return jsonify({'error': 'Provider is required'}), 400
    
    try:
        # Get storage service
        service = get_storage_service(provider)
        
        # Connect
        if not service.connect():
            return jsonify({'error': f'Failed to connect to {provider}'}), 500
        
        # List files
        extensions = None
        if media_only:
            extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', 
                         '.mp4', '.avi', '.mov', '.mkv', '.webm']
        
        files = service.list_files(path, extensions=extensions, recursive=recursive)
        
        return jsonify({
            'provider': provider,
            'path': path,
            'files': [f.to_dict() for f in files],
            'count': len(files)
        }), 200
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Storage error: {str(e)}'}), 500


@storage_bp.route('/import', methods=['POST'])
@jwt_required()
def import_files():
    """
    Import files from storage into a mission.
    ---
    tags:
      - Storage
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - mission_uuid
            - provider
            - files
          properties:
            mission_uuid:
              type: string
            provider:
              type: string
            files:
              type: array
              items:
                type: object
                properties:
                  path:
                    type: string
                  filename:
                    type: string
    responses:
      200:
        description: Files imported
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    mission_uuid = data.get('mission_uuid')
    provider = data.get('provider')
    files = data.get('files', [])
    
    # Validate mission
    mission = Mission.query.filter_by(uuid=mission_uuid, user_id=user_id).first()
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    if not files:
        return jsonify({'error': 'No files specified'}), 400
    
    try:
        service = get_storage_service(provider)
        if not service.connect():
            return jsonify({'error': f'Failed to connect to {provider}'}), 500
        
        imported = []
        errors = []
        
        for file_info in files:
            file_path = file_info.get('path')
            filename = file_info.get('filename', file_path.split('/')[-1])
            
            try:
                # Get file metadata
                metadata = service.get_file_metadata(file_path)
                
                if not metadata:
                    errors.append({'file': file_path, 'error': 'File not found'})
                    continue
                
                # Determine file type
                file_type = 'image' if service.is_image(filename) else 'video'
                
                # Create media asset record
                asset = MediaAsset(
                    uuid=str(uuid.uuid4()),
                    filename=filename,
                    original_filename=filename,
                    file_type=file_type,
                    mime_type=metadata.mime_type,
                    file_size=metadata.size,
                    storage_type=provider,
                    storage_path=file_path,
                    status='pending',
                    mission_id=mission.id
                )
                
                db.session.add(asset)
                imported.append({
                    'filename': filename,
                    'path': file_path,
                    'type': file_type,
                    'size': metadata.size
                })
                
            except Exception as e:
                errors.append({'file': file_path, 'error': str(e)})
        
        # Update mission media count
        mission.total_media_count += len(imported)
        mission.source_type = provider
        
        db.session.commit()
        
        return jsonify({
            'message': f'Imported {len(imported)} files',
            'imported': imported,
            'errors': errors if errors else None
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Import error: {str(e)}'}), 500


@storage_bp.route('/url', methods=['POST'])
@jwt_required()
def get_file_url():
    """
    Get a signed/accessible URL for a file.
    ---
    tags:
      - Storage
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - provider
            - path
          properties:
            provider:
              type: string
            path:
              type: string
            expiry_seconds:
              type: integer
              default: 3600
    responses:
      200:
        description: File URL
    """
    data = request.get_json()
    
    provider = data.get('provider')
    path = data.get('path')
    expiry = data.get('expiry_seconds', 3600)
    
    try:
        service = get_storage_service(provider)
        if not service.connect():
            return jsonify({'error': f'Failed to connect to {provider}'}), 500
        
        url = service.get_file_url(path, expiry)
        
        return jsonify({
            'url': url,
            'expires_in': expiry
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@storage_bp.route('/test-connection', methods=['POST'])
@jwt_required()
def test_connection():
    """
    Test connection to a storage provider.
    ---
    tags:
      - Storage
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - provider
          properties:
            provider:
              type: string
            config:
              type: object
              description: Provider-specific configuration
    responses:
      200:
        description: Connection test result
    """
    data = request.get_json()
    
    provider = data.get('provider')
    config = data.get('config', {})
    
    try:
        service = get_storage_service(provider, **config)
        connected = service.connect()
        
        return jsonify({
            'provider': provider,
            'connected': connected,
            'message': 'Connection successful' if connected else 'Connection failed'
        }), 200
        
    except Exception as e:
        return jsonify({
            'provider': provider,
            'connected': False,
            'message': str(e)
        }), 200

