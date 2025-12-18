"""
API Routers Registration - FastAPI
"""
# Import all routers to ensure they're available for FastAPI
from app.api import auth, missions, detections, storage, locations, analysis

__all__ = ['auth', 'missions', 'detections', 'storage', 'locations', 'analysis']

