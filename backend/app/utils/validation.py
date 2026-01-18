"""
Validation Utilities
Helper functions for data validation
"""
from typing import Any, List, Optional
import re


def validate_email(email: str) -> bool:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def validate_uuid(uuid_str: str) -> bool:
    """Validate UUID format"""
    pattern = r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    return bool(re.match(pattern, uuid_str, re.IGNORECASE))


def validate_confidence(confidence: float) -> bool:
    """Validate confidence score is between 0 and 1"""
    return 0.0 <= confidence <= 1.0


def validate_coordinates(latitude: float, longitude: float) -> bool:
    """Validate GPS coordinates"""
    return -90.0 <= latitude <= 90.0 and -180.0 <= longitude <= 180.0


def validate_file_extension(filename: str, allowed_extensions: List[str]) -> bool:
    """Validate file extension"""
    if not filename:
        return False
    ext = filename.split('.')[-1].lower() if '.' in filename else ''
    return ext in [e.lower().lstrip('.') for e in allowed_extensions]


def validate_storage_provider(provider: str) -> bool:
    """Validate storage provider name"""
    valid_providers = ['s3', 'gdrive', 'azure', 'local', 'gcs', 'google_drive']
    return provider.lower() in valid_providers


def sanitize_filename(filename: str) -> str:
    """Sanitize filename to remove dangerous characters"""
    # Remove path components and dangerous characters
    filename = filename.split('/')[-1].split('\\')[-1]
    filename = re.sub(r'[^\w\s.-]', '', filename)
    return filename[:255]  # Limit length


def validate_json_structure(data: Any, required_keys: List[str]) -> bool:
    """Validate that data (dict) contains all required keys"""
    if not isinstance(data, dict):
        return False
    return all(key in data for key in required_keys)
