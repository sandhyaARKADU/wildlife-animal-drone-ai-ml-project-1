"""
Storage API Routes - FastAPI
TODO: Migrate from Flask to FastAPI (stub for now)
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth_utils import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("/configs")
async def list_storage_configs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List storage configurations"""
    # TODO: Implement storage config listing
    return {"message": "Storage configs endpoint - to be implemented", "configs": []}


@router.post("/configs")
async def create_storage_config(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create storage configuration"""
    # TODO: Implement storage config creation
    return {"message": "Storage config creation - to be implemented"}
