"""
Detection routes - manage wildlife detections.
"""
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models import Detection, BoundingBox, Mission, AnimalLocation

detections_bp = Blueprint('detections', __name__)


@detections_bp.route('/', methods=['GET'])
@jwt_required()
def list_detections():
    """
    List detections with filters.
    ---
    tags:
      - Detections
    security:
      - Bearer: []
    parameters:
      - name: mission_id
        in: query
        type: string
        description: Filter by mission UUID
      - name: species
        in: query
        type: string
      - name: min_confidence
        in: query
        type: number
      - name: start_date
        in: query
        type: string
        format: date
      - name: end_date
        in: query
        type: string
        format: date
      - name: page
        in: query
        type: integer
        default: 1
      - name: per_page
        in: query
        type: integer
        default: 50
    responses:
      200:
        description: List of detections
    """
    user_id = get_jwt_identity()
    
    # Query parameters
    mission_uuid = request.args.get('mission_id')
    species = request.args.get('species')
    min_confidence = request.args.get('min_confidence', type=float)
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 50, type=int)
    
    # Build query - join with missions to filter by user
    query = Detection.query.join(Mission).filter(Mission.user_id == user_id)
    
    if mission_uuid:
        query = query.filter(Mission.uuid == mission_uuid)
    
    if species:
        query = query.filter(Detection.species.ilike(f'%{species}%'))
    
    if min_confidence:
        query = query.filter(Detection.confidence >= min_confidence)
    
    if start_date:
        query = query.filter(Detection.detection_time >= start_date)
    
    if end_date:
        query = query.filter(Detection.detection_time <= end_date)
    
    query = query.order_by(Detection.detection_time.desc())
    
    # Paginate
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'detections': [d.to_dict() for d in pagination.items],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': pagination.total,
            'pages': pagination.pages
        }
    }), 200


@detections_bp.route('/<detection_uuid>', methods=['GET'])
@jwt_required()
def get_detection(detection_uuid):
    """
    Get detection details.
    ---
    tags:
      - Detections
    security:
      - Bearer: []
    parameters:
      - name: detection_uuid
        in: path
        type: string
        required: true
    responses:
      200:
        description: Detection details
    """
    user_id = get_jwt_identity()
    
    detection = Detection.query.filter_by(uuid=detection_uuid).join(Mission).filter(
        Mission.user_id == user_id
    ).first()
    
    if not detection:
        return jsonify({'error': 'Detection not found'}), 404
    
    return jsonify({'detection': detection.to_dict()}), 200


@detections_bp.route('/', methods=['POST'])
@jwt_required()
def create_detection():
    """
    Create a detection (manual or from processing).
    ---
    tags:
      - Detections
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        schema:
          type: object
          required:
            - mission_uuid
            - species
            - confidence
          properties:
            mission_uuid:
              type: string
            species:
              type: string
            count:
              type: integer
            confidence:
              type: number
            behavior:
              type: string
            description:
              type: string
            latitude:
              type: number
            longitude:
              type: number
            bounding_boxes:
              type: array
              items:
                type: object
    responses:
      201:
        description: Detection created
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    # Validate mission
    mission = Mission.query.filter_by(uuid=data.get('mission_uuid'), user_id=user_id).first()
    if not mission:
        return jsonify({'error': 'Mission not found'}), 404
    
    # Create detection
    detection = Detection(
        uuid=str(uuid.uuid4()),
        mission_id=mission.id,
        species=data['species'],
        count=data.get('count', 1),
        confidence=data['confidence'],
        behavior=data.get('behavior'),
        description=data.get('description'),
        latitude=data.get('latitude'),
        longitude=data.get('longitude'),
        altitude=data.get('altitude'),
        detection_time=datetime.utcnow(),
        model_version=data.get('model_version', 'manual')
    )
    
    db.session.add(detection)
    db.session.flush()  # Get detection ID
    
    # Add bounding boxes
    if data.get('bounding_boxes'):
        for box_data in data['bounding_boxes']:
            box = BoundingBox(
                detection_id=detection.id,
                x_min=box_data.get('x_min', box_data.get('xmin')),
                y_min=box_data.get('y_min', box_data.get('ymin')),
                x_max=box_data.get('x_max', box_data.get('xmax')),
                y_max=box_data.get('y_max', box_data.get('ymax')),
                label=box_data.get('label'),
                confidence=box_data.get('confidence')
            )
            db.session.add(box)
    
    # Create animal location for maps if coordinates provided
    if data.get('latitude') and data.get('longitude'):
        location = AnimalLocation(
            latitude=data['latitude'],
            longitude=data['longitude'],
            species=data['species'],
            count=data.get('count', 1),
            confidence=data['confidence'],
            behavior=data.get('behavior'),
            observed_at=datetime.utcnow(),
            detection_id=detection.id,
            mission_id=mission.id,
            marker_color=_get_species_color(data['species'])
        )
        db.session.add(location)
    
    # Update mission stats
    mission.detection_count = Detection.query.filter_by(mission_id=mission.id).count() + 1
    
    db.session.commit()
    
    return jsonify({
        'message': 'Detection created',
        'detection': detection.to_dict()
    }), 201


@detections_bp.route('/<detection_uuid>/verify', methods=['POST'])
@jwt_required()
def verify_detection(detection_uuid):
    """
    Verify or reject a detection.
    ---
    tags:
      - Detections
    security:
      - Bearer: []
    parameters:
      - name: detection_uuid
        in: path
        type: string
        required: true
      - in: body
        name: body
        schema:
          type: object
          properties:
            is_verified:
              type: boolean
            is_false_positive:
              type: boolean
            notes:
              type: string
    responses:
      200:
        description: Detection verified
    """
    user_id = get_jwt_identity()
    data = request.get_json()
    
    detection = Detection.query.filter_by(uuid=detection_uuid).join(Mission).filter(
        Mission.user_id == user_id
    ).first()
    
    if not detection:
        return jsonify({'error': 'Detection not found'}), 404
    
    if 'is_verified' in data:
        detection.is_verified = data['is_verified']
    
    if 'is_false_positive' in data:
        detection.is_false_positive = data['is_false_positive']
    
    if 'notes' in data:
        detection.notes = data['notes']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Detection updated',
        'detection': detection.to_dict()
    }), 200


@detections_bp.route('/<detection_uuid>', methods=['DELETE'])
@jwt_required()
def delete_detection(detection_uuid):
    """
    Delete a detection.
    ---
    tags:
      - Detections
    security:
      - Bearer: []
    parameters:
      - name: detection_uuid
        in: path
        type: string
        required: true
    responses:
      200:
        description: Detection deleted
    """
    user_id = get_jwt_identity()
    
    detection = Detection.query.filter_by(uuid=detection_uuid).join(Mission).filter(
        Mission.user_id == user_id
    ).first()
    
    if not detection:
        return jsonify({'error': 'Detection not found'}), 404
    
    db.session.delete(detection)
    db.session.commit()
    
    return jsonify({'message': 'Detection deleted'}), 200


def _get_species_color(species: str) -> str:
    """Get a consistent color for a species."""
    colors = [
        '#10b981',  # Emerald
        '#3b82f6',  # Blue
        '#f59e0b',  # Amber
        '#ef4444',  # Red
        '#8b5cf6',  # Violet
        '#ec4899',  # Pink
        '#06b6d4',  # Cyan
        '#84cc16',  # Lime
    ]
    
    # Use hash of species name to get consistent color
    index = hash(species.lower()) % len(colors)
    return colors[index]

