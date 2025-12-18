"""
AI Analysis API Routes - FastAPI
TODO: Migrate from Flask to FastAPI (stub for now)
"""
from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth_utils import get_current_user
from app.models.user import User

router = APIRouter()


@router.post("/image")
async def analyze_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Analyze an image for wildlife detection"""
    # TODO: Implement image analysis
    return {"message": "Image analysis - to be implemented", "filename": file.filename}


@router.post("/video")
async def analyze_video(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Analyze a video for wildlife detection"""
    # TODO: Implement video analysis
    return {"message": "Video analysis - to be implemented", "filename": file.filename}
