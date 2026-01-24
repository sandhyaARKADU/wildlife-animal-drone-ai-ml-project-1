"""
VisionAI Platform - Python SDK Client
"""
import os
import time
from typing import Optional, Union, List, Dict, Any, BinaryIO
from pathlib import Path

import requests

from .models import (
    Detection,
    AnalysisResult,
    VideoAnalysisResult,
    BatchJob,
    Mission,
    BoundingBox,
)
from .exceptions import (
    VisionAIError,
    AuthenticationError,
    ValidationError,
    RateLimitError,
    APIError,
)


class VisionAIClient:
    """
    VisionAI Platform API Client.
    
    Usage:
        ```python
        from visionai import VisionAIClient
        
        # Using API key
        client = VisionAIClient(api_key="your-api-key")
        
        # Using email/password
        client = VisionAIClient()
        client.login("user@example.com", "password")
        
        # Analyze an image
        result = client.analyze_image("path/to/image.jpg")
        print(result.detection.species)
        ```
    """
    
    DEFAULT_BASE_URL = "https://api.visionai-platform.com/api/v1"
    
    def __init__(
        self,
        api_key: Optional[str] = None,
        access_token: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: int = 60,
    ):
        """
        Initialize the VisionAI client.
        
        Args:
            api_key: API key for authentication (recommended for production).
            access_token: JWT access token (from login).
            base_url: API base URL. Defaults to production URL.
            timeout: Request timeout in seconds.
        """
        self.api_key = api_key or os.getenv("VISIONAI_API_KEY")
        self.access_token = access_token
        self.refresh_token = None
        self.base_url = (base_url or os.getenv("VISIONAI_BASE_URL") or self.DEFAULT_BASE_URL).rstrip("/")
        self.timeout = timeout
        self._session = requests.Session()
    
    # =========================================================================
    # Authentication
    # =========================================================================
    
    def login(self, email: str, password: str) -> Dict[str, Any]:
        """
        Login with email and password.
        
        Args:
            email: User email.
            password: User password.
        
        Returns:
            Token response with access_token and refresh_token.
        """
        response = self._request(
            "POST",
            "/auth/login",
            json={"email": email, "password": password},
            auth_required=False,
        )
        
        self.access_token = response["access_token"]
        self.refresh_token = response.get("refresh_token")
        
        return response
    
    def refresh_access_token(self) -> Dict[str, Any]:
        """Refresh the access token using the refresh token."""
        if not self.refresh_token:
            raise AuthenticationError("No refresh token available. Please login again.")
        
        response = self._request(
            "POST",
            "/auth/refresh",
            json={"refresh_token": self.refresh_token},
            auth_required=False,
        )
        
        self.access_token = response["access_token"]
        return response
    
    # =========================================================================
    # Image Analysis
    # =========================================================================
    
    def analyze_image(
        self,
        file: Union[str, Path, BinaryIO],
        mission_id: Optional[str] = None,
        sensitivity: str = "medium",
        prefer_speed: bool = False,
        prefer_detail: bool = False,
    ) -> AnalysisResult:
        """
        Analyze a single image.
        
        Args:
            file: Path to image file or file-like object.
            mission_id: Mission ID (auto-generated if not provided).
            sensitivity: Detection sensitivity (low, medium, high).
            prefer_speed: Prefer faster ML-only analysis.
            prefer_detail: Prefer detailed LLM analysis.
        
        Returns:
            AnalysisResult with detection data.
        """
        if mission_id is None:
            mission_id = f"sdk-{int(time.time())}"
        
        files = self._prepare_file(file)
        data = {
            "mission_id": mission_id,
            "sensitivity": sensitivity,
            "prefer_speed": str(prefer_speed).lower(),
            "prefer_detail": str(prefer_detail).lower(),
        }
        
        response = self._request("POST", "/analyze/image", files=files, data=data)
        
        return AnalysisResult.from_dict(response)
    
    # =========================================================================
    # Video Analysis
    # =========================================================================
    
    def analyze_video(
        self,
        file: Union[str, Path, BinaryIO],
        mission_id: Optional[str] = None,
        frame_interval: float = 0.5,
        max_frames: int = 30,
        sensitivity: str = "medium",
        analysis_quality: str = "balanced",
    ) -> VideoAnalysisResult:
        """
        Analyze a video.
        
        Args:
            file: Path to video file or file-like object.
            mission_id: Mission ID (auto-generated if not provided).
            frame_interval: Seconds between frame extractions.
            max_frames: Maximum frames to analyze.
            sensitivity: Detection sensitivity (low, medium, high).
            analysis_quality: Quality mode (fast, balanced, detailed).
        
        Returns:
            VideoAnalysisResult with frame-by-frame analysis.
        """
        if mission_id is None:
            mission_id = f"sdk-video-{int(time.time())}"
        
        files = self._prepare_file(file)
        data = {
            "mission_id": mission_id,
            "frame_interval": str(frame_interval),
            "max_frames": str(max_frames),
            "sensitivity": sensitivity,
            "analysis_quality": analysis_quality,
        }
        
        response = self._request(
            "POST", "/analyze/video", files=files, data=data, timeout=300
        )
        
        return VideoAnalysisResult.from_dict(response)
    
    # =========================================================================
    # Batch Processing
    # =========================================================================
    
    def submit_batch(
        self,
        files: List[Union[str, Path]],
        mission_id: Optional[str] = None,
        sensitivity: str = "medium",
    ) -> BatchJob:
        """
        Submit multiple files for batch processing.
        
        Args:
            files: List of file paths.
            mission_id: Mission ID (auto-generated if not provided).
            sensitivity: Detection sensitivity.
        
        Returns:
            BatchJob with job_id for tracking.
        """
        if mission_id is None:
            mission_id = f"sdk-batch-{int(time.time())}"
        
        prepared_files = []
        for f in files:
            path = Path(f)
            prepared_files.append(
                ("files", (path.name, open(path, "rb"), self._get_content_type(path)))
            )
        
        data = {
            "mission_id": mission_id,
            "sensitivity": sensitivity,
        }
        
        try:
            response = self._request("POST", "/batch/upload", files=prepared_files, data=data)
            return BatchJob.from_dict(response)
        finally:
            for _, (_, file_obj, _) in prepared_files:
                file_obj.close()
    
    def get_batch_status(self, job_id: str) -> BatchJob:
        """
        Get batch job status.
        
        Args:
            job_id: Batch job ID.
        
        Returns:
            BatchJob with current status.
        """
        response = self._request("GET", f"/batch/jobs/{job_id}")
        return BatchJob.from_dict(response)
    
    def wait_for_batch(
        self,
        job_id: str,
        poll_interval: int = 5,
        timeout: int = 3600,
        callback: Optional[callable] = None,
    ) -> BatchJob:
        """
        Wait for batch job to complete.
        
        Args:
            job_id: Batch job ID.
            poll_interval: Seconds between status checks.
            timeout: Maximum seconds to wait.
            callback: Optional callback(BatchJob) for progress updates.
        
        Returns:
            Completed BatchJob.
        """
        start = time.time()
        while True:
            job = self.get_batch_status(job_id)
            
            if callback:
                callback(job)
            
            if job.status in ("completed", "failed", "cancelled"):
                return job
            
            if time.time() - start > timeout:
                raise VisionAIError(f"Batch job {job_id} timed out after {timeout}s")
            
            time.sleep(poll_interval)
    
    def get_batch_results(self, job_id: str, include_detections: bool = True) -> Dict[str, Any]:
        """Get full batch job results."""
        params = {"include_detections": str(include_detections).lower()}
        return self._request("GET", f"/batch/jobs/{job_id}/results", params=params)
    
    # =========================================================================
    # Reports
    # =========================================================================
    
    def get_dashboard(self, days: int = 30) -> Dict[str, Any]:
        """Get dashboard statistics."""
        return self._request("GET", "/reports/dashboard", params={"days": days})
    
    def get_detections(
        self,
        limit: int = 50,
        offset: int = 0,
        mission_id: Optional[str] = None,
    ) -> List[Detection]:
        """Get detection history."""
        params = {"limit": limit, "offset": offset}
        if mission_id:
            params["mission_id"] = mission_id
        
        response = self._request("GET", "/reports/detections", params=params)
        return [Detection.from_dict(d) for d in response.get("detections", [])]
    
    # =========================================================================
    # Missions
    # =========================================================================
    
    def list_missions(self, limit: int = 50, offset: int = 0) -> List[Mission]:
        """List all missions."""
        response = self._request(
            "GET", "/missions", params={"limit": limit, "offset": offset}
        )
        return [Mission.from_dict(m) for m in response.get("missions", [])]
    
    def get_mission(self, mission_id: str) -> Mission:
        """Get a specific mission."""
        response = self._request("GET", f"/missions/{mission_id}")
        return Mission.from_dict(response.get("mission", response))
    
    # =========================================================================
    # Privacy
    # =========================================================================
    
    def export_data(self, format: str = "json") -> Dict[str, Any]:
        """Export all user data (GDPR compliance)."""
        return self._request("GET", "/privacy/data/export", params={"format": format})
    
    def delete_data(self, confirm: bool = False, reason: Optional[str] = None) -> Dict[str, Any]:
        """Delete all user data (GDPR compliance)."""
        if not confirm:
            raise ValueError("You must confirm deletion by setting confirm=True")
        
        return self._request(
            "DELETE",
            "/privacy/data",
            json={"confirm_deletion": True, "reason": reason},
        )
    
    # =========================================================================
    # Internal Methods
    # =========================================================================
    
    def _get_headers(self) -> Dict[str, str]:
        """Get request headers with authentication."""
        headers = {
            "User-Agent": f"VisionAI-Python-SDK/1.0.0",
        }
        
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        elif self.access_token:
            headers["Authorization"] = f"Bearer {self.access_token}"
        
        return headers
    
    def _prepare_file(self, file: Union[str, Path, BinaryIO]) -> List[tuple]:
        """Prepare file for upload."""
        if isinstance(file, (str, Path)):
            path = Path(file)
            return [("file", (path.name, open(path, "rb"), self._get_content_type(path)))]
        else:
            return [("file", ("upload", file, "application/octet-stream"))]
    
    def _get_content_type(self, path: Path) -> str:
        """Get content type from file extension."""
        ext = path.suffix.lower()
        content_types = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".gif": "image/gif",
            ".webp": "image/webp",
            ".mp4": "video/mp4",
            ".avi": "video/x-msvideo",
            ".mov": "video/quicktime",
            ".mkv": "video/x-matroska",
            ".webm": "video/webm",
        }
        return content_types.get(ext, "application/octet-stream")
    
    def _request(
        self,
        method: str,
        endpoint: str,
        json: Optional[Dict] = None,
        data: Optional[Dict] = None,
        files: Optional[List] = None,
        params: Optional[Dict] = None,
        auth_required: bool = True,
        timeout: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Make an API request."""
        url = f"{self.base_url}{endpoint}"
        headers = self._get_headers()
        
        if auth_required and not self.api_key and not self.access_token:
            raise AuthenticationError("Authentication required. Set api_key or call login().")
        
        try:
            response = self._session.request(
                method=method,
                url=url,
                headers=headers,
                json=json,
                data=data,
                files=files,
                params=params,
                timeout=timeout or self.timeout,
            )
            
            # Handle rate limiting
            if response.status_code == 429:
                retry_after = int(response.headers.get("Retry-After", 60))
                raise RateLimitError(f"Rate limited. Retry after {retry_after} seconds.", retry_after)
            
            # Handle authentication errors
            if response.status_code == 401:
                raise AuthenticationError("Authentication failed. Check your credentials.")
            
            if response.status_code == 403:
                raise AuthenticationError("Access forbidden. Insufficient permissions.")
            
            # Parse response
            try:
                result = response.json()
            except ValueError:
                raise APIError(f"Invalid JSON response: {response.text[:200]}", response.status_code)
            
            # Handle API errors
            if not response.ok:
                error_detail = result.get("detail", result.get("error", "Unknown error"))
                if response.status_code == 400:
                    raise ValidationError(error_detail)
                raise APIError(error_detail, response.status_code)
            
            return result
            
        except requests.exceptions.Timeout:
            raise VisionAIError(f"Request timed out after {timeout or self.timeout}s")
        except requests.exceptions.ConnectionError as e:
            raise VisionAIError(f"Connection error: {e}")
