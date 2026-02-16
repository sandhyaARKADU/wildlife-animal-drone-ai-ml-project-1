"""
Streaming Video Analysis API - Server-Sent Events (SSE) for real-time video analysis
Allows users to see frame analysis results as they complete, rather than waiting for all frames.
"""
import json
import uuid
import asyncio
import tempfile
import os
from datetime import datetime
from typing import Optional, AsyncGenerator

from fastapi import APIRouter, File, UploadFile, HTTPException, Form, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth_utils import get_optional_user, get_guest_user_id
from app.observability.logging import get_logger

logger = get_logger(__name__)
from app.models.user import User
from app.models.mission import Mission
from app.models.detection import Detection, BoundingBox
from app.core.analysis_orchestrator import AnalysisOrchestrator, get_orchestrator
from app.utils.security import InputValidator, FileValidationError
from app.utils.video_utils import (
    get_key_frame_indices,
    get_frame_analysis_options,
    generate_video_summary,
)

router = APIRouter(prefix="/api/v1/analyze", tags=["streaming"])


async def stream_video_analysis(
    video_data: bytes,
    filename: str,
    mission_id: str,
    frame_interval: float,
    max_frames: int,
    sensitivity: str,
    analysis_quality: str,
    analysis_mode: str,
    enable_anomaly_detection: bool,
    db: Session
) -> AsyncGenerator[str, None]:
    """
    Generator that yields SSE events for each analyzed frame.
    
    Event types:
    - metadata: Video metadata (duration, fps, resolution)
    - frame: Individual frame analysis result
    - summary: Final video summary
    - error: Error during processing
    - complete: Processing complete signal
    """
    from app.services.processing import ProcessingService
    
    processing_service = ProcessingService()
    orchestrator = get_orchestrator()
    
    try:
        # Get video metadata first
        video_metadata = processing_service.get_video_metadata(video_data)
        
        # Send metadata event
        metadata_event = {
            "type": "metadata",
            "video_metadata": {
                "filename": filename,
                "duration_seconds": video_metadata.get('duration', 0),
                "fps": video_metadata.get('fps', 0),
                "resolution": f"{video_metadata.get('width', 0)}x{video_metadata.get('height', 0)}",
                "total_frames": video_metadata.get('total_frames', 0),
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        yield f"data: {json.dumps(metadata_event)}\n\n"
        
        # Extract frames
        frames_to_analyze = list(processing_service.extract_frames_from_video(
            video_data,
            frame_interval,
            max_frames,
            enable_dedup=True,
            similarity_threshold=0.92
        ))
        
        total_frames = len(frames_to_analyze)
        skipped_similar_frames = frames_to_analyze[-1].get('skipped_similar', 0) if frames_to_analyze else 0
        
        # Send frame count info
        frame_count_event = {
            "type": "frame_count",
            "total_frames": total_frames,
            "skipped_similar": skipped_similar_frames,
            "timestamp": datetime.utcnow().isoformat()
        }
        yield f"data: {json.dumps(frame_count_event)}\n\n"
        
        # Determine key frames
        key_frame_indices = get_key_frame_indices(total_frames, analysis_quality)
        
        # Track aggregated data
        all_objects = {}
        all_categories = set()
        total_object_count = 0
        frame_results = []
        analysis_methods_used = []
        
        # Process frames one by one and stream results
        for frame_info in frames_to_analyze:
            frame_data = frame_info['frame_data']
            frame_number = frame_info['frame_number']
            timestamp = frame_info.get('timestamp', 0)
            timestamp_formatted = frame_info.get('timestamp_formatted', f"{timestamp:.2f}s")
            extraction_index = frame_info.get('extraction_index', 0)
            
            # Determine if this is a key frame
            is_key_frame = extraction_index in key_frame_indices
            
            # Get analysis options
            options = get_frame_analysis_options(
                sensitivity=sensitivity,
                analysis_quality=analysis_quality,
                is_key_frame=is_key_frame,
                analysis_mode=analysis_mode,
                enable_anomaly_detection=enable_anomaly_detection
            )
            
            try:
                # Analyze frame
                result = orchestrator.analyze(frame_data, options)
                
                # Track analysis method
                analysis_methods_used.append(result.analysis_method.value)
                
                # Generate annotated frame image
                annotated_frame_base64 = None
                original_frame_base64 = None
                thumbnail_base64 = None
                
                try:
                    original_frame_base64 = processing_service.image_to_base64(frame_data)
                    
                    if result.bounding_boxes:
                        annotated_frame_base64 = processing_service.annotate_image_with_detections(
                            frame_data,
                            result.bounding_boxes,
                            return_base64=True
                        )
                    
                    thumbnail_base64 = processing_service.create_thumbnail_base64(
                        frame_data,
                        size=(160, 120)
                    )
                except Exception as img_err:
                    logger.warning("frame_image_processing_error", error=str(img_err))
                
                # Build frame result
                frame_result = {
                    "scene_summary": result.scene_summary,
                    "scene_brief": result.scene_brief,
                    "scene_classification": result.scene_classification,
                    "scene_overview": result.scene_overview,
                    "time_of_day": result.time_of_day,
                    "lighting_conditions": result.lighting_conditions,
                    "scene_explanation": result.scene_explanation,
                    "detected_objects": result.detected_objects,
                    "anomalies_detected": result.anomalies_detected,
                    "primary_objects": result.primary_objects,
                    "environment": result.environment,
                    "notable_features": result.notable_features,
                    "high_confidence_counts": result.high_confidence_counts,
                    "confidence": result.confidence,
                    "objects_count": result.objects_count,
                    "detected_categories": result.detected_categories,
                    "bounding_boxes": result.bounding_boxes,
                    "frame_timestamp": timestamp,
                    "frame_timestamp_formatted": timestamp_formatted,
                    "frame_number": frame_number,
                    "extraction_index": extraction_index,
                    "analysis_method": result.analysis_method.value,
                    "is_key_frame": is_key_frame,
                    "images": {
                        "original": original_frame_base64,
                        "annotated": annotated_frame_base64,
                        "thumbnail": thumbnail_base64,
                    }
                }
                
                frame_results.append(frame_result)
                
                # Aggregate objects
                if result.primary_objects:
                    for category, items in result.primary_objects.items():
                        if isinstance(items, list):
                            if category not in all_objects:
                                all_objects[category] = []
                            all_objects[category].extend(items)
                        elif isinstance(items, dict) and 'total_count' in items:
                            if category not in all_objects:
                                all_objects[category] = items
                            else:
                                all_objects[category]['total_count'] = max(
                                    all_objects[category].get('total_count', 0),
                                    items.get('total_count', 0)
                                )
                
                if result.detected_categories:
                    all_categories.update(result.detected_categories)
                
                total_object_count += result.objects_count or 0
                
                # Send frame result event
                frame_event = {
                    "type": "frame",
                    "frame_index": extraction_index,
                    "total_frames": total_frames,
                    "progress_percent": round(((extraction_index + 1) / total_frames) * 100, 1),
                    "frame_result": frame_result,
                    "timestamp": datetime.utcnow().isoformat()
                }
                yield f"data: {json.dumps(frame_event)}\n\n"
                
                # Small delay to prevent overwhelming the client
                await asyncio.sleep(0.01)
                
            except Exception as e:
                logger.warning("error_analyzing_frame", frame_number=frame_number, error=str(e))
                error_event = {
                    "type": "frame_error",
                    "frame_index": extraction_index,
                    "frame_number": frame_number,
                    "error": str(e),
                    "timestamp": datetime.utcnow().isoformat()
                }
                yield f"data: {json.dumps(error_event)}\n\n"
        
        primary_method = max(set(analysis_methods_used), key=analysis_methods_used.count) if analysis_methods_used else 'hybrid'
        key_frames_analyzed = sum(1 for f in frame_results if f.get('is_key_frame', False))

        video_summary = generate_video_summary(
            frame_results,
            video_metadata,
            all_objects=all_objects,
            all_categories=all_categories,
        )
        
        # Collect all anomalies
        all_anomalies = []
        for fr in frame_results:
            frame_anomalies = fr.get('anomalies_detected', [])
            if frame_anomalies:
                for anomaly in frame_anomalies:
                    if isinstance(anomaly, dict):
                        anomaly['frame_index'] = fr.get('extraction_index', 0)
                        anomaly['frame_timestamp'] = fr.get('frame_timestamp', 0)
                        all_anomalies.append(anomaly)
        
        # Send summary event
        summary_event = {
            "type": "summary",
            "analysis_summary": {
                "frames_analyzed": total_frames,
                "unique_frames": total_frames,
                "similar_frames_skipped": skipped_similar_frames,
                "key_frames_analyzed": key_frames_analyzed,
                "frame_interval_seconds": frame_interval,
                "total_objects_detected": total_object_count,
                "unique_categories": list(all_categories),
                "primary_analysis_method": primary_method,
                "analysis_quality": analysis_quality,
                "analysis_mode": analysis_mode,
                "anomaly_detection_enabled": enable_anomaly_detection,
                "total_anomalies_detected": len(all_anomalies),
                "deduplication_enabled": True,
            },
            "video_summary": video_summary,
            "anomalies": all_anomalies if all_anomalies else None,
            "timestamp": datetime.utcnow().isoformat()
        }
        yield f"data: {json.dumps(summary_event)}\n\n"
        
        # Send complete event
        complete_event = {
            "type": "complete",
            "success": True,
            "message": f"Analyzed {total_frames} frames ({skipped_similar_frames} similar skipped, {key_frames_analyzed} with detailed AI analysis)",
            "timestamp": datetime.utcnow().isoformat()
        }
        yield f"data: {json.dumps(complete_event)}\n\n"
        
    except Exception as e:
        logger.exception("streaming_video_analysis_error", error=str(e))
        import traceback
        traceback.print_exc()
        error_event = {
            "type": "error",
            "error": str(e),
            "timestamp": datetime.utcnow().isoformat()
        }
        yield f"data: {json.dumps(error_event)}\n\n"


@router.post("/video/stream")
async def analyze_video_stream(
    file: UploadFile = File(...),
    mission_id: str = Form(...),
    frame_interval: float = Form(0.5),
    max_frames: int = Form(30),
    sensitivity: str = Form('medium'),
    analysis_quality: str = Form('balanced'),
    analysis_mode: str = Form('general'),
    enable_anomaly_detection: bool = Form(False),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Stream video analysis results using Server-Sent Events (SSE).
    
    Each frame result is streamed as it completes, allowing the client
    to display results progressively rather than waiting for all frames.
    
    Event types sent:
    - metadata: Video metadata (duration, fps, resolution)
    - frame_count: Total frames to be analyzed
    - frame: Individual frame analysis result with images
    - summary: Final video summary and aggregated statistics
    - complete: Processing complete signal
    - error: Error during processing
    
    Args:
        file: Video file
        mission_id: Mission ID
        frame_interval: Seconds between frame extractions (default 0.5 = 2 frames/sec)
        max_frames: Maximum frames to analyze (default 30)
        sensitivity: Detection sensitivity (low, medium, high)
        analysis_quality: Quality mode - 'fast', 'balanced', 'detailed'
        analysis_mode: Analysis mode - 'general', 'survey', 'cctv', 'environmental'
        enable_anomaly_detection: Whether to detect anomalies
    
    Returns:
        StreamingResponse with SSE events
    """
    try:
        # Validate and read the uploaded video file
        try:
            video_data, safe_filename = await InputValidator.validate_upload_file(
                file, file_type='video'
            )
        except FileValidationError as e:
            raise HTTPException(status_code=400, detail=f"File validation failed: {e.message}")
        
        user_id = current_user.id if current_user else get_guest_user_id()
        
        # Get or create mission
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if not mission:
            mission = Mission(
                id=mission_id,
                user_id=user_id,
                name=f"Video Analysis {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
                source_type='upload',
                status='processing'
            )
            db.add(mission)
            db.commit()
        
        # Return streaming response
        return StreamingResponse(
            stream_video_analysis(
                video_data=video_data,
                filename=safe_filename,
                mission_id=mission_id,
                frame_interval=frame_interval,
                max_frames=max_frames,
                sensitivity=sensitivity,
                analysis_quality=analysis_quality,
                analysis_mode=analysis_mode,
                enable_anomaly_detection=enable_anomaly_detection,
                db=db
            ),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",  # Disable nginx buffering
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/video/stream/status")
async def get_streaming_status():
    """
    Get streaming endpoint status and capabilities.
    """
    return {
        "success": True,
        "streaming_enabled": True,
        "supported_events": [
            "metadata",
            "frame_count", 
            "frame",
            "frame_error",
            "summary",
            "complete",
            "error"
        ],
        "supported_analysis_modes": ["general", "survey", "cctv", "environmental"],
        "supported_quality_modes": ["fast", "balanced", "detailed"],
        "default_settings": {
            "frame_interval": 0.5,
            "max_frames": 30,
            "sensitivity": "medium",
            "analysis_quality": "balanced"
        }
    }
