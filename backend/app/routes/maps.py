"""
Maps routes - Google Maps integration for animal locations.
"""
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from app import db
from app.models import AnimalLocation, Detection, Mission

maps_bp = Blueprint('maps', __name__)


@maps_bp.route('/locations', methods=['GET'])
@jwt_required()
def get_locations():
    """
    Get animal locations for map display.
    ---
    tags:
      - Maps
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 7
      - name: species
        in: query
        type: string
      - name: mission_uuid
        in: query
        type: string
      - name: bounds
        in: query
        type: string
        description: "Bounding box: south,west,north,east"
    responses:
      200:
        description: List of animal locations
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 7, type=int)
    species = request.args.get('species')
    mission_uuid = request.args.get('mission_uuid')
    bounds = request.args.get('bounds')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Build query
    query = AnimalLocation.query.join(Mission).filter(
        Mission.user_id == user_id,
        AnimalLocation.observed_at >= start_date
    )
    
    if species:
        query = query.filter(AnimalLocation.species.ilike(f'%{species}%'))
    
    if mission_uuid:
        query = query.filter(Mission.uuid == mission_uuid)
    
    if bounds:
        try:
            south, west, north, east = map(float, bounds.split(','))
            query = query.filter(
                AnimalLocation.latitude >= south,
                AnimalLocation.latitude <= north,
                AnimalLocation.longitude >= west,
                AnimalLocation.longitude <= east
            )
        except ValueError:
            pass  # Invalid bounds, ignore filter
    
    locations = query.order_by(AnimalLocation.observed_at.desc()).limit(1000).all()
    
    return jsonify({
        'locations': [loc.to_dict() for loc in locations],
        'count': len(locations)
    }), 200


@maps_bp.route('/geojson', methods=['GET'])
@jwt_required()
def get_geojson():
    """
    Get animal locations as GeoJSON for map rendering.
    ---
    tags:
      - Maps
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 7
      - name: species
        in: query
        type: string
    responses:
      200:
        description: GeoJSON FeatureCollection
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 7, type=int)
    species = request.args.get('species')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    query = AnimalLocation.query.join(Mission).filter(
        Mission.user_id == user_id,
        AnimalLocation.observed_at >= start_date
    )
    
    if species:
        query = query.filter(AnimalLocation.species.ilike(f'%{species}%'))
    
    locations = query.limit(1000).all()
    
    geojson = AnimalLocation.to_geojson_collection(locations)
    
    return jsonify(geojson), 200


@maps_bp.route('/clusters', methods=['GET'])
@jwt_required()
def get_clusters():
    """
    Get clustered animal locations (aggregated by area).
    ---
    tags:
      - Maps
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 7
      - name: precision
        in: query
        type: integer
        default: 4
        description: Geohash precision (1-12, lower = larger clusters)
    responses:
      200:
        description: Clustered location data
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 7, type=int)
    precision = request.args.get('precision', 4, type=int)
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Get missions for user
    mission_ids = db.session.query(Mission.id).filter_by(user_id=user_id).subquery()
    
    # Aggregate by rounded coordinates (simple clustering)
    # In production, use proper geohash or H3 library
    lat_round = func.round(AnimalLocation.latitude, precision)
    lng_round = func.round(AnimalLocation.longitude, precision)
    
    results = db.session.query(
        lat_round.label('lat'),
        lng_round.label('lng'),
        func.count(AnimalLocation.id).label('count'),
        func.sum(AnimalLocation.count).label('total_animals'),
        func.group_concat(func.distinct(AnimalLocation.species)).label('species')
    ).filter(
        AnimalLocation.mission_id.in_(mission_ids),
        AnimalLocation.observed_at >= start_date
    ).group_by(lat_round, lng_round).all()
    
    clusters = []
    for row in results:
        clusters.append({
            'latitude': float(row.lat),
            'longitude': float(row.lng),
            'detection_count': row.count,
            'animal_count': row.total_animals,
            'species': row.species.split(',') if row.species else []
        })
    
    return jsonify({
        'clusters': clusters,
        'count': len(clusters)
    }), 200


@maps_bp.route('/species-distribution', methods=['GET'])
@jwt_required()
def get_species_distribution():
    """
    Get species distribution across locations.
    ---
    tags:
      - Maps
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
    responses:
      200:
        description: Species distribution by location
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    mission_ids = db.session.query(Mission.id).filter_by(user_id=user_id).subquery()
    
    results = db.session.query(
        AnimalLocation.species,
        func.avg(AnimalLocation.latitude).label('avg_lat'),
        func.avg(AnimalLocation.longitude).label('avg_lng'),
        func.count(AnimalLocation.id).label('sighting_count'),
        func.sum(AnimalLocation.count).label('total_count')
    ).filter(
        AnimalLocation.mission_id.in_(mission_ids),
        AnimalLocation.observed_at >= start_date
    ).group_by(AnimalLocation.species).all()
    
    distribution = []
    for row in results:
        if row.species:
            distribution.append({
                'species': row.species,
                'center': {
                    'latitude': float(row.avg_lat) if row.avg_lat else None,
                    'longitude': float(row.avg_lng) if row.avg_lng else None
                },
                'sighting_count': row.sighting_count,
                'total_count': row.total_count
            })
    
    return jsonify({
        'period_days': days,
        'distribution': distribution
    }), 200


@maps_bp.route('/track/<species>', methods=['GET'])
@jwt_required()
def get_species_track(species):
    """
    Get movement track for a specific species.
    ---
    tags:
      - Maps
    security:
      - Bearer: []
    parameters:
      - name: species
        in: path
        type: string
        required: true
      - name: days
        in: query
        type: integer
        default: 7
    responses:
      200:
        description: Species movement track as line coordinates
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 7, type=int)
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Get locations ordered by time
    locations = AnimalLocation.query.join(Mission).filter(
        Mission.user_id == user_id,
        AnimalLocation.species.ilike(f'%{species}%'),
        AnimalLocation.observed_at >= start_date
    ).order_by(AnimalLocation.observed_at.asc()).all()
    
    # Create track as list of coordinates with timestamps
    track = []
    for loc in locations:
        track.append({
            'latitude': loc.latitude,
            'longitude': loc.longitude,
            'observed_at': loc.observed_at.isoformat() if loc.observed_at else None,
            'count': loc.count,
            'behavior': loc.behavior
        })
    
    # Also create GeoJSON LineString for map rendering
    coordinates = [[loc.longitude, loc.latitude] for loc in locations]
    
    geojson_line = {
        'type': 'Feature',
        'geometry': {
            'type': 'LineString',
            'coordinates': coordinates
        },
        'properties': {
            'species': species,
            'point_count': len(locations)
        }
    }
    
    return jsonify({
        'species': species,
        'period_days': days,
        'track': track,
        'geojson': geojson_line,
        'point_count': len(track)
    }), 200

