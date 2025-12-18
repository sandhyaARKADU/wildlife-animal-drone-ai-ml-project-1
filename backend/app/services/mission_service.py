"""
Mission Service - Business Logic for Mission Management
"""
import os
import uuid
from typing import List, Optional, Dict, Tuple
from datetime import datetime
from flask import current_app

from app import db
from app.models import Mission, Detection, BoundingBox, Location
from app.services.storage_service import StorageService, StorageFactory
from app.services.ai_service import AIService, AnalysisOptions
from app.services.geomap_service import GeoMapService


class MissionService:
    """Service for managing missions and orchestrating analysis workflow"""
    
    def __init__(self):
        self.ai_service = None
        self.geomap_service = None
    
    def _get_ai_service(self) -> AIService:
        """Lazy-load AI service"""
        if self.ai_service is None:
            self.ai_service = AIService()
        return self.ai_service
    
    def _get_geomap_service(self) -> GeoMapService:
        """Lazy-load GeoMap service"""
        if self.geomap_service is None:
            self.geomap_service = GeoMapService()
        return self.geomap_service
    
    def create_mission(
        self,
        user_id: str,
        name: str,
        description: str = None,
        source_type: str = 'upload',
        source_path: str = None
    ) -> Mission:
        """
        Create a new mission.
        
        Args:
            user_id: ID of the user creating the mission
            name: Mission name
            description: Optional description
            source_type: Source type ('upload', 's3', 'gdrive', 'azure', 'local')
            source_path: Path in source storage
        
        Returns:
            Created Mission object
        """
        mission = Mission(
            user_id=user_id,
            name=name,
            description=description,
            source_type=source_type,
            source_path=source_path,
            status='pending'
        )
        
        db.session.add(mission)
        db.session.commit()
        
        return mission
    
    def get_mission(self, mission_id: str) -> Optional[Mission]:
        """Get a mission by ID"""
        return Mission.query.get(mission_id)
    
    def list_missions(
        self,
        user_id: str = None,
        status: str = None,
        limit: int = 50,
        offset: int = 0
    ) -> Tuple[List[Mission], int]:
        """
        List missions with optional filters.
        
        Returns:
            Tuple of (missions list, total count)
        """
        query = Mission.query
        
        if user_id:
            query = query.filter(Mission.user_id == user_id)
        
        if status:
            query = query.filter(Mission.status == status)
        
        total = query.count()
        missions = query.order_by(Mission.created_at.desc()).offset(offset).limit(limit).all()
        
        return missions, total
    
    def update_mission(
        self,
        mission_id: str,
        **kwargs
    ) -> Optional[Mission]:
        """Update mission fields"""
        mission = Mission.query.get(mission_id)
        if not mission:
            return None
        
        allowed_fields = ['name', 'description', 'status']
        for field, value in kwargs.items():
            if field in allowed_fields and value is not None:
                setattr(mission, field, value)
        
        db.session.commit()
        return mission
    
    def delete_mission(self, mission_id: str) -> bool:
        """Delete a mission and all related data"""
        mission = Mission.query.get(mission_id)
        if not mission:
            return False
        
        db.session.delete(mission)
        db.session.commit()
        return True
    
    def process_uploaded_file(
        self,
        mission_id: str,
        file_data: bytes,
        filename: str,
        options: AnalysisOptions = None
    ) -> List[Detection]:
        """
        Process an uploaded file (image or video).
        
        Args:
            mission_id: ID of the mission
            file_data: Raw file bytes
            filename: Original filename
            options: Analysis options
        
        Returns:
            List of Detection objects created
        """
        mission = Mission.query.get(mission_id)
        if not mission:
            raise ValueError(f"Mission {mission_id} not found")
        
        options = options or AnalysisOptions()
        ai_service = self._get_ai_service()
        geomap_service = self._get_geomap_service()
        
        # Update mission status
        mission.status = 'processing'
        db.session.commit()
        
        try:
            ext = filename.split('.')[-1].lower()
            is_video = ext in ['mp4', 'avi', 'mov', 'mkv', 'webm']
            
            if is_video:
                # Analyze video
                results = ai_service.analyze_video(file_data, options)
                mission.total_frames = len(results)
            else:
                # Analyze single image
                result = ai_service.analyze_image(file_data, options)
                results = [result] if result.species != 'None' else []
                mission.total_frames = 1
            
            detections = []
            
            for i, result in enumerate(results):
                if result.species == 'None' or result.count == 0:
                    continue
                
                # Create thumbnail
                try:
                    if is_video:
                        # Use frame data (would need to store frames separately)
                        thumbnail_data = ai_service.create_thumbnail(file_data[:10000])  # Placeholder
                    else:
                        thumbnail_data = ai_service.create_thumbnail(file_data)
                    
                    thumbnail_path = self._save_thumbnail(mission_id, thumbnail_data, i)
                except Exception:
                    thumbnail_path = None
                
                # Create detection
                detection = Detection(
                    mission_id=mission_id,
                    species=result.species,
                    count=result.count,
                    confidence=result.confidence,
                    behavior=result.behavior,
                    description=result.description,
                    timestamp=result.timestamp or datetime.utcnow(),
                    frame_number=result.frame_number,
                    thumbnail_path=thumbnail_path,
                    source_file=filename
                )
                db.session.add(detection)
                db.session.flush()  # Get detection ID
                
                # Add bounding boxes
                for box in result.bounding_boxes:
                    bbox = BoundingBox(
                        detection_id=detection.id,
                        xmin=box.get('xmin', 0),
                        ymin=box.get('ymin', 0),
                        xmax=box.get('xmax', 0),
                        ymax=box.get('ymax', 0),
                        label=box.get('label'),
                        confidence=box.get('confidence')
                    )
                    db.session.add(bbox)
                
                # Extract and add GPS location
                if options.extract_gps:
                    gps_data = ai_service.extract_gps_from_image(file_data)
                    if gps_data:
                        geomap_service.add_location(
                            detection_id=detection.id,
                            latitude=gps_data['latitude'],
                            longitude=gps_data['longitude'],
                            altitude=gps_data.get('altitude'),
                            reverse_geocode=True
                        )
                
                mission.processed_frames += 1
                detections.append(detection)
            
            # Update mission status
            mission.status = 'completed'
            mission.completed_at = datetime.utcnow()
            db.session.commit()
            
            return detections
            
        except Exception as e:
            mission.status = 'failed'
            mission.error_message = str(e)
            db.session.commit()
            raise
    
    def import_from_storage(
        self,
        mission_id: str,
        storage_service: StorageService,
        file_ids: List[str],
        options: AnalysisOptions = None
    ) -> List[Detection]:
        """
        Import and process files from cloud storage.
        
        Args:
            mission_id: ID of the mission
            storage_service: Configured storage service
            file_ids: List of file IDs to import
            options: Analysis options
        
        Returns:
            List of all Detection objects created
        """
        mission = Mission.query.get(mission_id)
        if not mission:
            raise ValueError(f"Mission {mission_id} not found")
        
        mission.status = 'processing'
        mission.total_frames = len(file_ids)
        db.session.commit()
        
        all_detections = []
        
        for file_id in file_ids:
            try:
                # Download file from storage
                file_data = storage_service.download_file(file_id)
                filename = file_id.split('/')[-1]
                
                # Process the file
                detections = self.process_uploaded_file(
                    mission_id=mission_id,
                    file_data=file_data,
                    filename=filename,
                    options=options
                )
                all_detections.extend(detections)
                
            except Exception as e:
                # Log error but continue with other files
                print(f"Error processing {file_id}: {e}")
                continue
        
        # Final status update
        mission = Mission.query.get(mission_id)
        if mission.status == 'processing':
            mission.status = 'completed'
            mission.completed_at = datetime.utcnow()
            db.session.commit()
        
        return all_detections
    
    def get_mission_statistics(self, mission_id: str) -> Dict:
        """
        Get statistics for a mission.
        
        Returns:
            Dict with detection counts, species breakdown, etc.
        """
        mission = Mission.query.get(mission_id)
        if not mission:
            return {}
        
        detections = Detection.query.filter_by(mission_id=mission_id).all()
        
        species_counts = {}
        total_animals = 0
        total_confidence = 0
        
        for detection in detections:
            species = detection.species
            if species not in species_counts:
                species_counts[species] = 0
            species_counts[species] += detection.count
            total_animals += detection.count
            total_confidence += float(detection.confidence)
        
        avg_confidence = total_confidence / len(detections) if detections else 0
        
        return {
            'mission_id': mission_id,
            'mission_name': mission.name,
            'status': mission.status,
            'total_detections': len(detections),
            'total_animals': total_animals,
            'species_counts': species_counts,
            'unique_species': len(species_counts),
            'average_confidence': round(avg_confidence, 3),
            'progress': mission.progress,
            'created_at': mission.created_at.isoformat() if mission.created_at else None,
            'completed_at': mission.completed_at.isoformat() if mission.completed_at else None
        }
    
    def export_detections(
        self,
        mission_id: str = None,
        format: str = 'json',
        include_locations: bool = True
    ) -> Tuple[str, str]:
        """
        Export detections in specified format.
        
        Args:
            mission_id: Optional mission filter
            format: Export format ('json', 'csv', 'geojson')
            include_locations: Whether to include location data
        
        Returns:
            Tuple of (data, content_type)
        """
        import json
        import csv
        import io
        
        query = Detection.query
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        detections = query.all()
        
        if format == 'geojson':
            features = []
            for detection in detections:
                feature = detection.to_geojson_feature()
                if feature:
                    features.append(feature)
            
            data = json.dumps({
                'type': 'FeatureCollection',
                'features': features
            }, indent=2)
            return data, 'application/geo+json'
        
        elif format == 'csv':
            output = io.StringIO()
            writer = csv.writer(output)
            
            # Header
            headers = [
                'id', 'mission_id', 'species', 'count', 'confidence',
                'behavior', 'description', 'timestamp', 'source_file'
            ]
            if include_locations:
                headers.extend(['latitude', 'longitude', 'altitude', 'address'])
            
            writer.writerow(headers)
            
            # Data rows
            for detection in detections:
                row = [
                    detection.id,
                    detection.mission_id,
                    detection.species,
                    detection.count,
                    float(detection.confidence),
                    detection.behavior,
                    detection.description,
                    detection.timestamp.isoformat() if detection.timestamp else '',
                    detection.source_file
                ]
                
                if include_locations:
                    if detection.location:
                        row.extend([
                            float(detection.location.latitude),
                            float(detection.location.longitude),
                            float(detection.location.altitude) if detection.location.altitude else '',
                            detection.location.address or ''
                        ])
                    else:
                        row.extend(['', '', '', ''])
                
                writer.writerow(row)
            
            return output.getvalue(), 'text/csv'
        
        else:  # JSON
            data = [d.to_dict(include_location=include_locations) for d in detections]
            return json.dumps(data, indent=2), 'application/json'
    
    def _save_thumbnail(self, mission_id: str, data: bytes, index: int) -> str:
        """Save thumbnail and return path"""
        thumbnail_folder = current_app.config.get('THUMBNAIL_FOLDER', 'thumbnails')
        os.makedirs(thumbnail_folder, exist_ok=True)
        
        filename = f"{mission_id}_{index}.jpg"
        filepath = os.path.join(thumbnail_folder, filename)
        
        with open(filepath, 'wb') as f:
            f.write(data)
        
        return filepath

