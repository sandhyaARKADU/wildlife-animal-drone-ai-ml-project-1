"""
Mission routes - create and manage detection missions.
"""
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models import Mission, User

missions_bp = Blueprint('missions', __name__)


@missions_bp.route('/', methods=['GET'])
@jwt_required()
def list_missions():
    """
    List all missions for current user.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - name: status
        in: query
        type: string
        description: Filter by status
      - name: page
        in: query
        type: integer
        default: 1
      - name: per_page
        in: query
        type: integer
        default: 20
    responses:
      200:
        description: List of missions
    """
    user_id = get_jwt_identity()
    
    # Query parameters
    status = request.args.get('status')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    # Build query
    query = Mission.query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    query = query.order_by(Mission.created_at.desc())
    
    # Paginate
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'missions': [m.to_dict() for m in pagination.items],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': pagination.total,
            'pages': pagination.pages
        }
    }), 200


@missions_bp.route('/', methods=['POST'])
@jwt_required()
def create_mission():
    """
    Create a new mission.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - name
          properties:
            name:
              type: string
            description:
              type: string
            location_name:
              type: string
            latitude:
              type: number
            longitude:
              type: number
            source_type:
              type: string
              enum: [s3, gcs, google_drive, azure, upload]
            source_path:
              type: string
            frame_interval:
              type: integer
            confidence_threshold:
              type: number
            target_species:
              type: array
              items:
                type: string
    responses:
      201:
        description: Mission created
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data.get('name'):
        return jsonify({'error': 'Mission name is required'}), 400
    
    mission = Mission(
        uuid=str(uuid.uuid4()),
        name=data['name'],
        description=data.get('description'),
        location_name=data.get('location_name'),
        latitude=data.get('latitude'),
        longitude=data.get('longitude'),
        area_km2=data.get('area_km2'),
        source_type=data.get('source_type'),
        source_path=data.get('source_path'),
        frame_interval=data.get('frame_interval', 5),
        confidence_threshold=data.get('confidence_threshold', 0.5),
        target_species=data.get('target_species'),
        user_id=user_id,
        status='pending'
    )
    
    db.session.add(mission)
    db.session.commit()
    
    return jsonify({
        'message': 'Mission created successfully',
        'mission': mission.to_dict()
    }), 201


@missions_bp.route('/<mission_uuid>', methods=['GET'])
@jwt_required()
def get_mission(mission_uuid):
    """
    Get mission details.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - name: mission_uuid
        in: path
        type: string
        required: true
    responses:
      200:
        description: Mission details
      404:
        description: Mission not found
    """
    user_id = get_jwt_identity()
    
    mission = Mission.query.filter_by(uuid=mission_uuid, user_id=user_id).first()
    
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    return jsonify({'mission': mission.to_dict()}), 200


@missions_bp.route('/<mission_uuid>', methods=['PUT'])
@jwt_required()
def update_mission(mission_uuid):
    """
    Update mission.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - name: mission_uuid
        in: path
        type: string
        required: true
      - in: body
        name: body
        schema:
          type: object
          properties:
            name:
              type: string
            description:
              type: string
            status:
              type: string
    responses:
      200:
        description: Mission updated
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    mission = Mission.query.filter_by(uuid=mission_uuid, user_id=user_id).first()
    
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    # Update fields
    if 'name' in data:
        mission.name = data['name']
    if 'description' in data:
        mission.description = data['description']
    if 'status' in data:
        mission.status = data['status']
    if 'location_name' in data:
        mission.location_name = data['location_name']
    if 'latitude' in data:
        mission.latitude = data['latitude']
    if 'longitude' in data:
        mission.longitude = data['longitude']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Mission updated',
        'mission': mission.to_dict()
    }), 200


@missions_bp.route('/<mission_uuid>', methods=['DELETE'])
@jwt_required()
def delete_mission(mission_uuid):
    """
    Delete mission.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - name: mission_uuid
        in: path
        type: string
        required: true
    responses:
      200:
        description: Mission deleted
    """
    user_id = get_jwt_identity()
    
    mission = Mission.query.filter_by(uuid=mission_uuid, user_id=user_id).first()
    
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    db.session.delete(mission)
    db.session.commit()
    
    return jsonify({'message': 'Mission deleted'}), 200


@missions_bp.route('/<mission_uuid>/start', methods=['POST'])
@jwt_required()
def start_mission(mission_uuid):
    """
    Start processing a mission.
    ---
    tags:
      - Missions
    security:
      - Bearer: []
    parameters:
      - name: mission_uuid
        in: path
        type: string
        required: true
    responses:
      200:
        description: Mission processing started
    """
    user_id = get_jwt_identity()
    
    mission = Mission.query.filter_by(uuid=mission_uuid, user_id=user_id).first()
    
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    if mission.status not in ['pending', 'failed']:
        return jsonify({'error': f'Cannot start mission in {mission.status} status'}), 400
    
    # Update status
    mission.status = 'processing'
    mission.started_at = datetime.utcnow()
    db.session.commit()
    
    # TODO: Queue background job for processing
    # from app.tasks import process_mission
    # process_mission.delay(mission.id)
    
    return jsonify({
        'message': 'Mission processing started',
        'mission': mission.to_dict()
    }), 200

