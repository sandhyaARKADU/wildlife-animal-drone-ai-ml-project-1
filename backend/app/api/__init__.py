"""
API Routers Registration - FastAPI
All API router imports for the application
"""
# Note: These imports make the modules available via `from app.api import X`
# Individual modules handle their own dependencies

from app.api import auth
from app.api import missions  
from app.api import detections
from app.api import storage
from app.api import locations
from app.api import analysis
from app.api import mangrove
from app.api import plantation
from app.api import ml
from app.api import environment

__all__ = [
    'auth', 
    'missions', 
    'detections', 
    'storage', 
    'locations', 
    'analysis',
    'mangrove',
    'plantation',
    'ml',
    'environment'
]
