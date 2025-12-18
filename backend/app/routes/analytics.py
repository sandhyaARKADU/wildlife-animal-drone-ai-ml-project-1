"""
Analytics routes - aggregated data and statistics.
"""
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from app import db
from app.models import Detection, Mission

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/summary', methods=['GET'])
@jwt_required()
def get_summary():
    """
    Get overall analytics summary.
    ---
    tags:
      - Analytics
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
        description: Number of days to include
    responses:
      200:
        description: Analytics summary
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Get user's missions
    mission_ids = db.session.query(Mission.id).filter_by(user_id=user_id).subquery()
    
    # Base query for detections
    base_query = Detection.query.filter(
        Detection.mission_id.in_(mission_ids),
        Detection.detection_time >= start_date
    )
    
    # Total detections
    total_detections = base_query.count()
    
    # Unique species
    unique_species = db.session.query(
        func.count(func.distinct(Detection.species))
    ).filter(
        Detection.mission_id.in_(mission_ids),
        Detection.detection_time >= start_date
    ).scalar()
    
    # Average confidence
    avg_confidence = db.session.query(
        func.avg(Detection.confidence)
    ).filter(
        Detection.mission_id.in_(mission_ids),
        Detection.detection_time >= start_date
    ).scalar() or 0
    
    # Total missions
    total_missions = Mission.query.filter_by(user_id=user_id).count()
    completed_missions = Mission.query.filter_by(user_id=user_id, status='completed').count()
    
    return jsonify({
        'period_days': days,
        'total_detections': total_detections,
        'unique_species': unique_species,
        'average_confidence': round(avg_confidence, 3),
        'total_missions': total_missions,
        'completed_missions': completed_missions
    }), 200


@analytics_bp.route('/species', methods=['GET'])
@jwt_required()
def get_species_breakdown():
    """
    Get species breakdown statistics.
    ---
    tags:
      - Analytics
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
      - name: mission_uuid
        in: query
        type: string
        description: Filter by specific mission
    responses:
      200:
        description: Species breakdown
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    mission_uuid = request.args.get('mission_uuid')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Build query
    query = db.session.query(
        Detection.species,
        func.count(Detection.id).label('detection_count'),
        func.sum(Detection.count).label('total_count'),
        func.avg(Detection.confidence).label('avg_confidence')
    ).join(Mission).filter(
        Mission.user_id == user_id,
        Detection.detection_time >= start_date
    )
    
    if mission_uuid:
        query = query.filter(Mission.uuid == mission_uuid)
    
    results = query.group_by(Detection.species).order_by(
        func.count(Detection.id).desc()
    ).all()
    
    species_data = []
    for row in results:
        if row.species and row.species != 'None':
            species_data.append({
                'species': row.species,
                'detection_count': row.detection_count,
                'total_count': row.total_count or row.detection_count,
                'avg_confidence': round(row.avg_confidence, 3) if row.avg_confidence else 0
            })
    
    return jsonify({
        'period_days': days,
        'species': species_data
    }), 200


@analytics_bp.route('/timeline', methods=['GET'])
@jwt_required()
def get_timeline():
    """
    Get detections over time.
    ---
    tags:
      - Analytics
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
      - name: interval
        in: query
        type: string
        enum: [hour, day, week]
        default: day
    responses:
      200:
        description: Timeline data
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    interval = request.args.get('interval', 'day')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    mission_ids = db.session.query(Mission.id).filter_by(user_id=user_id).subquery()
    
    # Build date truncation based on interval
    if interval == 'hour':
        date_trunc = func.date_format(Detection.detection_time, '%Y-%m-%d %H:00:00')
    elif interval == 'week':
        date_trunc = func.date_format(Detection.detection_time, '%Y-%u')
    else:  # day
        date_trunc = func.date_format(Detection.detection_time, '%Y-%m-%d')
    
    results = db.session.query(
        date_trunc.label('period'),
        func.count(Detection.id).label('count')
    ).filter(
        Detection.mission_id.in_(mission_ids),
        Detection.detection_time >= start_date
    ).group_by(date_trunc).order_by(date_trunc).all()
    
    timeline = [{'period': str(row.period), 'count': row.count} for row in results]
    
    return jsonify({
        'period_days': days,
        'interval': interval,
        'timeline': timeline
    }), 200


@analytics_bp.route('/heatmap', methods=['GET'])
@jwt_required()
def get_heatmap_data():
    """
    Get location heatmap data for map visualization.
    ---
    tags:
      - Analytics
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
      - name: species
        in: query
        type: string
    responses:
      200:
        description: Heatmap data points
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    species = request.args.get('species')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Query detections with location data
    query = Detection.query.join(Mission).filter(
        Mission.user_id == user_id,
        Detection.detection_time >= start_date,
        Detection.latitude.isnot(None),
        Detection.longitude.isnot(None)
    )
    
    if species:
        query = query.filter(Detection.species.ilike(f'%{species}%'))
    
    detections = query.all()
    
    # Format for heatmap
    points = []
    for d in detections:
        points.append({
            'lat': d.latitude,
            'lng': d.longitude,
            'weight': d.count,
            'species': d.species,
            'confidence': d.confidence
        })
    
    return jsonify({
        'period_days': days,
        'points': points,
        'count': len(points)
    }), 200


@analytics_bp.route('/export', methods=['GET'])
@jwt_required()
def export_data():
    """
    Export analytics data as CSV.
    ---
    tags:
      - Analytics
    security:
      - Bearer: []
    parameters:
      - name: days
        in: query
        type: integer
        default: 30
      - name: format
        in: query
        type: string
        enum: [csv, json]
        default: json
    responses:
      200:
        description: Exported data
    """
    user_id = get_jwt_identity()
    days = request.args.get('days', 30, type=int)
    format_type = request.args.get('format', 'json')
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Get detections
    detections = Detection.query.join(Mission).filter(
        Mission.user_id == user_id,
        Detection.detection_time >= start_date
    ).order_by(Detection.detection_time.desc()).all()
    
    if format_type == 'csv':
        import csv
        import io
        
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            'ID', 'Species', 'Count', 'Confidence', 'Behavior',
            'Latitude', 'Longitude', 'Detection Time', 'Mission'
        ])
        
        for d in detections:
            writer.writerow([
                d.uuid,
                d.species,
                d.count,
                d.confidence,
                d.behavior,
                d.latitude,
                d.longitude,
                d.detection_time.isoformat() if d.detection_time else '',
                d.mission.name if d.mission else ''
            ])
        
        from flask import Response
        return Response(
            output.getvalue(),
            mimetype='text/csv',
            headers={'Content-Disposition': 'attachment; filename=detections_export.csv'}
        )
    
    else:
        return jsonify({
            'period_days': days,
            'export_time': datetime.utcnow().isoformat(),
            'detections': [d.to_dict(include_boxes=False) for d in detections]
        }), 200

