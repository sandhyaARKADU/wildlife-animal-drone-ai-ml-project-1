"""
GeoMap Service - Google Maps Integration for Animal Location Tracking
"""
import os
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime

from flask import current_app
from app import db
from app.models import Detection, Location


@dataclass
class HeatmapPoint:
    """Point for heatmap visualization"""
    lat: float
    lng: float
    weight: float


@dataclass
class TrackingPath:
    """Path for species tracking"""
    species: str
    points: List[Dict]
    start_time: datetime
    end_time: datetime
    total_count: int


@dataclass
class ClusterInfo:
    """Cluster information for map markers"""
    center_lat: float
    center_lng: float
    count: int
    species: List[str]
    detections: List[str]  # detection IDs


class GeoMapService:
    """Service for Google Maps integration and location management"""
    
    def __init__(self, api_key: str = None):
        self.api_key = api_key or current_app.config.get('GOOGLE_MAPS_API_KEY')
        self._maps_client = None
    
    @property
    def maps_client(self):
        """Lazy-load Google Maps client"""
        if self._maps_client is None and self.api_key:
            import googlemaps
            self._maps_client = googlemaps.Client(key=self.api_key)
        return self._maps_client
    
    def add_location(
        self,
        detection_id: str,
        latitude: float,
        longitude: float,
        altitude: float = None,
        accuracy: float = None,
        reverse_geocode: bool = True
    ) -> Location:
        """
        Add a location for a detection.
        
        Args:
            detection_id: ID of the detection
            latitude: Latitude coordinate
            longitude: Longitude coordinate
            altitude: Altitude in meters (optional)
            accuracy: Accuracy in meters (optional)
            reverse_geocode: Whether to lookup address from coordinates
        
        Returns:
            Created Location object
        """
        # Check if location already exists
        existing = Location.query.filter_by(detection_id=detection_id).first()
        if existing:
            # Update existing location
            existing.latitude = latitude
            existing.longitude = longitude
            existing.altitude = altitude
            existing.accuracy = accuracy
            
            if reverse_geocode:
                address_info = self.reverse_geocode(latitude, longitude)
                if address_info:
                    existing.address = address_info.get('formatted_address')
                    existing.region = address_info.get('region')
                    existing.country = address_info.get('country')
            
            db.session.commit()
            return existing
        
        # Create new location
        location = Location(
            detection_id=detection_id,
            latitude=latitude,
            longitude=longitude,
            altitude=altitude,
            accuracy=accuracy
        )
        
        # Reverse geocode if enabled
        if reverse_geocode:
            address_info = self.reverse_geocode(latitude, longitude)
            if address_info:
                location.address = address_info.get('formatted_address')
                location.region = address_info.get('region')
                location.country = address_info.get('country')
        
        db.session.add(location)
        db.session.commit()
        
        return location
    
    def get_locations(
        self,
        mission_id: str = None,
        species: str = None,
        start_time: datetime = None,
        end_time: datetime = None,
        bounds: Dict = None  # {north, south, east, west}
    ) -> List[Location]:
        """
        Get locations with optional filters.
        
        Args:
            mission_id: Filter by mission
            species: Filter by species
            start_time: Filter by start time
            end_time: Filter by end time
            bounds: Geographic bounding box
        
        Returns:
            List of Location objects
        """
        query = db.session.query(Location).join(Detection)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        if species:
            query = query.filter(Detection.species == species)
        
        if start_time:
            query = query.filter(Detection.timestamp >= start_time)
        
        if end_time:
            query = query.filter(Detection.timestamp <= end_time)
        
        if bounds:
            query = query.filter(
                Location.latitude >= bounds.get('south', -90),
                Location.latitude <= bounds.get('north', 90),
                Location.longitude >= bounds.get('west', -180),
                Location.longitude <= bounds.get('east', 180)
            )
        
        return query.all()
    
    def get_locations_geojson(
        self,
        mission_id: str = None,
        species: str = None,
        start_time: datetime = None,
        end_time: datetime = None
    ) -> Dict:
        """
        Get locations as GeoJSON FeatureCollection.
        
        Returns:
            GeoJSON FeatureCollection
        """
        query = db.session.query(Detection).join(Location)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        if species:
            query = query.filter(Detection.species == species)
        
        if start_time:
            query = query.filter(Detection.timestamp >= start_time)
        
        if end_time:
            query = query.filter(Detection.timestamp <= end_time)
        
        detections = query.all()
        
        features = []
        for detection in detections:
            feature = detection.to_geojson_feature()
            if feature:
                features.append(feature)
        
        return {
            'type': 'FeatureCollection',
            'features': features
        }
    
    def get_heatmap_data(
        self,
        mission_id: str = None,
        species: str = None,
        start_time: datetime = None,
        end_time: datetime = None
    ) -> List[HeatmapPoint]:
        """
        Get data formatted for Google Maps heatmap layer.
        
        Returns:
            List of HeatmapPoint objects
        """
        query = db.session.query(
            Location.latitude,
            Location.longitude,
            Detection.count,
            Detection.confidence
        ).join(Detection)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        if species:
            query = query.filter(Detection.species == species)
        
        if start_time:
            query = query.filter(Detection.timestamp >= start_time)
        
        if end_time:
            query = query.filter(Detection.timestamp <= end_time)
        
        results = query.all()
        
        return [
            HeatmapPoint(
                lat=float(row.latitude),
                lng=float(row.longitude),
                weight=row.count * float(row.confidence)
            )
            for row in results
        ]
    
    def get_tracking_path(
        self,
        species: str,
        start_time: datetime = None,
        end_time: datetime = None,
        mission_id: str = None
    ) -> Optional[TrackingPath]:
        """
        Get tracking path for a species over time.
        
        Args:
            species: Species to track
            start_time: Start of time range
            end_time: End of time range
            mission_id: Optional mission filter
        
        Returns:
            TrackingPath object or None
        """
        query = db.session.query(Detection).join(Location).filter(
            Detection.species == species
        ).order_by(Detection.timestamp)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        if start_time:
            query = query.filter(Detection.timestamp >= start_time)
        
        if end_time:
            query = query.filter(Detection.timestamp <= end_time)
        
        detections = query.all()
        
        if not detections:
            return None
        
        points = []
        total_count = 0
        
        for detection in detections:
            if detection.location:
                points.append({
                    'lat': float(detection.location.latitude),
                    'lng': float(detection.location.longitude),
                    'timestamp': detection.timestamp.isoformat(),
                    'count': detection.count,
                    'confidence': float(detection.confidence)
                })
                total_count += detection.count
        
        if not points:
            return None
        
        return TrackingPath(
            species=species,
            points=points,
            start_time=detections[0].timestamp,
            end_time=detections[-1].timestamp,
            total_count=total_count
        )
    
    def get_species_distribution(
        self,
        mission_id: str = None,
        start_time: datetime = None,
        end_time: datetime = None
    ) -> Dict[str, List[Dict]]:
        """
        Get distribution of species across locations.
        
        Returns:
            Dict mapping species to list of location points
        """
        query = db.session.query(Detection).join(Location)
        
        if mission_id:
            query = query.filter(Detection.mission_id == mission_id)
        
        if start_time:
            query = query.filter(Detection.timestamp >= start_time)
        
        if end_time:
            query = query.filter(Detection.timestamp <= end_time)
        
        detections = query.all()
        
        distribution = {}
        for detection in detections:
            if not detection.location:
                continue
            
            species = detection.species
            if species not in distribution:
                distribution[species] = []
            
            distribution[species].append({
                'lat': float(detection.location.latitude),
                'lng': float(detection.location.longitude),
                'count': detection.count,
                'timestamp': detection.timestamp.isoformat()
            })
        
        return distribution
    
    def cluster_locations(
        self,
        locations: List[Location],
        cluster_radius_km: float = 1.0
    ) -> List[ClusterInfo]:
        """
        Cluster nearby locations for map visualization.
        
        Args:
            locations: List of Location objects
            cluster_radius_km: Radius for clustering in kilometers
        
        Returns:
            List of ClusterInfo objects
        """
        if not locations:
            return []
        
        # Simple clustering algorithm (for production, use DBSCAN or similar)
        clusters = []
        processed = set()
        
        for i, loc in enumerate(locations):
            if i in processed:
                continue
            
            cluster_locs = [loc]
            cluster_detections = [loc.detection_id]
            processed.add(i)
            
            # Find nearby locations
            for j, other in enumerate(locations):
                if j in processed:
                    continue
                
                distance = self._haversine_distance(
                    float(loc.latitude), float(loc.longitude),
                    float(other.latitude), float(other.longitude)
                )
                
                if distance <= cluster_radius_km:
                    cluster_locs.append(other)
                    cluster_detections.append(other.detection_id)
                    processed.add(j)
            
            # Calculate cluster center
            center_lat = sum(float(l.latitude) for l in cluster_locs) / len(cluster_locs)
            center_lng = sum(float(l.longitude) for l in cluster_locs) / len(cluster_locs)
            
            # Get species in cluster
            species = set()
            for loc in cluster_locs:
                detection = Detection.query.get(loc.detection_id)
                if detection:
                    species.add(detection.species)
            
            clusters.append(ClusterInfo(
                center_lat=center_lat,
                center_lng=center_lng,
                count=len(cluster_locs),
                species=list(species),
                detections=cluster_detections
            ))
        
        return clusters
    
    def reverse_geocode(
        self, 
        latitude: float, 
        longitude: float
    ) -> Optional[Dict]:
        """
        Get address information from coordinates using Google Maps API.
        
        Args:
            latitude: Latitude coordinate
            longitude: Longitude coordinate
        
        Returns:
            Dict with address, region, country or None
        """
        if not self.maps_client:
            return None
        
        try:
            results = self.maps_client.reverse_geocode((latitude, longitude))
            
            if not results:
                return None
            
            result = results[0]
            
            # Extract address components
            region = None
            country = None
            
            for component in result.get('address_components', []):
                types = component.get('types', [])
                if 'administrative_area_level_1' in types:
                    region = component.get('long_name')
                elif 'country' in types:
                    country = component.get('long_name')
            
            return {
                'formatted_address': result.get('formatted_address'),
                'region': region,
                'country': country
            }
            
        except Exception as e:
            print(f"Reverse geocoding error: {e}")
            return None
    
    def get_map_config(self) -> Dict:
        """
        Get configuration for frontend Google Maps initialization.
        
        Returns:
            Dict with map configuration
        """
        return {
            'api_key': self.api_key,
            'default_center': {'lat': 0, 'lng': 0},
            'default_zoom': 3,
            'map_styles': self._get_map_styles(),
            'marker_icons': {
                'default': '/static/icons/marker-default.png',
                'elephant': '/static/icons/marker-elephant.png',
                'lion': '/static/icons/marker-lion.png',
                'zebra': '/static/icons/marker-zebra.png',
                'cluster': '/static/icons/marker-cluster.png'
            }
        }
    
    @staticmethod
    def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """
        Calculate distance between two points in kilometers using Haversine formula.
        """
        from math import radians, sin, cos, sqrt, atan2
        
        R = 6371  # Earth's radius in kilometers
        
        lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        
        return R * c
    
    @staticmethod
    def _get_map_styles() -> List[Dict]:
        """Get custom map styles for wildlife tracking"""
        return [
            {
                "featureType": "water",
                "elementType": "geometry",
                "stylers": [{"color": "#193341"}]
            },
            {
                "featureType": "landscape",
                "elementType": "geometry",
                "stylers": [{"color": "#2c5a71"}]
            },
            {
                "featureType": "road",
                "elementType": "geometry",
                "stylers": [{"visibility": "simplified"}]
            },
            {
                "featureType": "poi",
                "stylers": [{"visibility": "off"}]
            }
        ]

