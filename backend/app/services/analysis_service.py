"""
Analysis service – business logic for image and video analysis.
Used by the analysis and streaming API routes to keep endpoints thin.
"""
from datetime import datetime
from typing import Any, Dict, Optional
import uuid

from sqlalchemy.orm import Session

from app.core.analysis_orchestrator import (
    AnalysisOptions,
    AnalysisResult,
    get_orchestrator,
)
from app.models.detection import Detection, BoundingBox
from app.models.environment_analysis import EnvironmentAnalysis
from app.models.location import Location
from app.models.mission import Mission
from app.utils.video_utils import (
    get_key_frame_indices,
    get_frame_analysis_options,
    generate_video_summary,
)
from app.observability.logging import get_logger

logger = get_logger(__name__)


def save_detection_result(
    db: Session,
    result: AnalysisResult,
    mission_id: str,
    filename: str,
    frame_number: Optional[int] = None,
    analysis_mode: str = "general",
) -> Detection:
    """Persist detection result and bounding boxes to the database."""
    detection_data = {
        "id": str(uuid.uuid4()),
        "mission_id": mission_id,
        "species": result.species,
        "count": result.count,
        "confidence": result.confidence,
        "behavior": result.behavior,
        "description": result.description,
        "scene_brief": result.scene_brief,
        "scene_classification": result.scene_classification,
        "scene_summary": result.scene_summary,
        "ecological_assessment": result.ecological_assessment,
        "primary_objects": result.primary_objects,
        "environment": result.environment,
        "notable_features": result.notable_features,
        "high_confidence_counts": result.high_confidence_counts,
        "objects_count": result.objects_count,
        "detected_categories": result.detected_categories,
        "analysis_mode": analysis_mode,
        "decision_method": result.analysis_method.value,
        "image_complexity": result.image_info.complexity if result.image_info else None,
        "source_file": filename,
        "frame_number": frame_number,
        "timestamp": datetime.utcnow(),
    }
    try:
        detection_data["scene_overview"] = result.scene_overview
        detection_data["time_of_day"] = result.time_of_day
        detection_data["lighting_conditions"] = result.lighting_conditions
        detection_data["scene_explanation"] = result.scene_explanation
        detection_data["detected_objects"] = result.detected_objects
        detection_data["anomalies"] = result.anomalies_detected
    except AttributeError:
        pass
    detection = Detection(**detection_data)
    db.add(detection)
    db.flush()
    if result.bounding_boxes:
        bbox_list = [
            BoundingBox(
                id=str(uuid.uuid4()),
                detection_id=detection.id,
                xmin=b.get("xmin", 0),
                ymin=b.get("ymin", 0),
                xmax=b.get("xmax", 0),
                ymax=b.get("ymax", 0),
                label=b.get("label", ""),
                confidence=b.get("confidence", 0),
                category=b.get("category", "other"),
            )
            for b in result.bounding_boxes
        ]
        db.bulk_save_objects(bbox_list)
    return detection


def save_environment_analysis(
    db: Session,
    result: AnalysisResult,
    mission_id: str,
    detection_id: str,
    filename: str,
    sensitivity: str,
) -> EnvironmentAnalysis:
    """Persist environment analysis to the database."""
    environment = result.environment or {}
    ecosystem_health = environment.get("ecosystem_health", {})
    human_impact = environment.get("human_impact", {})
    env_analysis = EnvironmentAnalysis(
        id=str(uuid.uuid4()),
        mission_id=mission_id,
        detection_id=detection_id,
        scene_summary=result.scene_summary,
        ecological_assessment=result.ecological_assessment,
        confidence=result.confidence,
        primary_objects=result.primary_objects,
        environment=result.environment,
        notable_features=result.notable_features,
        ecosystem_health_score=ecosystem_health.get("overall_score"),
        ecosystem_threats=ecosystem_health.get("threats", []),
        ecosystem_positive_indicators=ecosystem_health.get("positive_indicators", []),
        human_impact_presence=human_impact.get("presence", False),
        human_impact_types=human_impact.get("types", []),
        human_impact_severity=human_impact.get("severity"),
        source_file=filename,
        analysis_mode=result.analysis_method.value,
        sensitivity=sensitivity,
        timestamp=datetime.utcnow(),
    )
    db.add(env_analysis)
    return env_analysis


def deduplicate_objects(all_objects: Dict[str, Any]) -> Dict[str, Any]:
    """Deduplicate and aggregate objects from multiple frames."""
    result = {}
    if "animals" in all_objects and all_objects["animals"]:
        species_map = {}
        for animal in all_objects["animals"]:
            species = animal.get("species", "unknown")
            if species not in species_map:
                species_map[species] = {"species": species, "count": 0, "behaviors": set()}
            species_map[species]["count"] = max(
                species_map[species]["count"], animal.get("count", 1)
            )
            if animal.get("behavior"):
                species_map[species]["behaviors"].add(animal["behavior"])
        result["animals"] = [
            {"species": v["species"], "count": v["count"], "behaviors": list(v["behaviors"])[:3]}
            for v in sorted(species_map.values(), key=lambda x: x["count"], reverse=True)
        ]
    if "people" in all_objects and all_objects["people"]:
        max_count = max(p.get("count", 1) for p in all_objects["people"])
        activities = {p["activity"] for p in all_objects["people"] if p.get("activity")}
        result["people"] = [{"count": max_count, "activities": list(activities)[:5]}]
    if "objects" in all_objects and all_objects["objects"]:
        obj_map = {}
        for obj in all_objects["objects"]:
            name = obj.get("name", "object")
            if name not in obj_map:
                obj_map[name] = {"name": name, "category": obj.get("category", "other"), "count": 0}
            obj_map[name]["count"] = max(obj_map[name]["count"], obj.get("count", 1))
        result["objects"] = sorted(obj_map.values(), key=lambda x: x["count"], reverse=True)[:20]
    if "trees" in all_objects and isinstance(all_objects["trees"], dict):
        result["trees"] = all_objects["trees"]
    return result


class AnalysisService:
    """Business logic for single image and full video analysis."""

    def analyze_image(
        self,
        image_data: bytes,
        mission_id: str,
        user_id: str,
        db: Session,
        safe_filename: str,
        sensitivity: str = "medium",
        prefer_speed: bool = False,
        prefer_detail: bool = False,
        analysis_mode: str = "general",
        enable_anomaly_detection: bool = False,
    ) -> Dict[str, Any]:
        """
        Run image analysis, persist detection and environment, return API response payload.
        Caller must have already created/loaded the mission.
        """
        options = AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=prefer_speed,
            prefer_detail=prefer_detail,
            extract_gps=True,
            detect_all_objects=True,
            analysis_mode=analysis_mode,
            enable_anomaly_detection=enable_anomaly_detection,
        )
        orchestrator = get_orchestrator()
        result = orchestrator.analyze(image_data, options, user_id=user_id)
        detection = save_detection_result(
            db, result, mission_id, safe_filename, frame_number=None, analysis_mode=analysis_mode
        )
        env_analysis = save_environment_analysis(
            db, result, mission_id, detection.id, safe_filename, sensitivity
        )
        from app.services.processing import ProcessingService
        processing = ProcessingService()
        annotated_image_base64 = None
        original_image_base64 = None
        try:
            if result.bounding_boxes:
                annotated_image_base64 = processing.annotate_image_with_detections(
                    image_data, result.bounding_boxes, return_base64=True
                )
            original_image_base64 = processing.image_to_base64(image_data)
        except Exception as e:
            logger.warning("image_annotation_failed", error=str(e))
        try:
            from app.services.ai_service import AIService
            ai_service = AIService()
            gps_data = ai_service.extract_gps_from_image(image_data)
            if gps_data:
                location = Location(
                    id=str(uuid.uuid4()),
                    detection_id=detection.id,
                    latitude=gps_data["latitude"],
                    longitude=gps_data["longitude"],
                    altitude=gps_data.get("altitude"),
                )
                db.add(location)
        except Exception as e:
            logger.warning("gps_extraction_failed", error=str(e))
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if mission:
            mission.status = "completed"
            mission.processed_frames = (mission.processed_frames or 0) + 1
            mission.completed_at = datetime.utcnow()
        db.commit()
        db.refresh(detection)
        detection_dict = detection.to_dict(include_boxes=True, include_location=True)
        for key, val in [
            ("scene_brief", result.scene_brief),
            ("scene_classification", result.scene_classification),
            ("high_confidence_counts", result.high_confidence_counts),
            ("objects_count", result.objects_count),
            ("detected_categories", result.detected_categories),
        ]:
            if not detection_dict.get(key):
                detection_dict[key] = val
        detection_dict["scene_overview"] = result.scene_overview
        detection_dict["time_of_day"] = result.time_of_day
        detection_dict["lighting_conditions"] = result.lighting_conditions
        detection_dict["scene_explanation"] = result.scene_explanation
        detection_dict["detected_objects"] = result.detected_objects
        detection_dict["anomalies_detected"] = result.anomalies_detected
        return {
            "success": True,
            "detection": detection_dict,
            "environment_analysis_id": env_analysis.id,
            "analysis_method": result.analysis_method.value,
            "analysis_mode": analysis_mode,
            "anomaly_detection_enabled": enable_anomaly_detection,
            "decision_factors": getattr(result, "analysis_metadata", {}).get("decision_factors", {}),
            "images": {"original": original_image_base64, "annotated": annotated_image_base64},
            "message": f"Image analysis completed using {result.analysis_method.value.upper()} mode ({analysis_mode} analysis)",
        }

    def analyze_video(
        self,
        video_data: bytes,
        mission_id: str,
        user_id: str,
        db: Session,
        safe_filename: str,
        frame_interval: float = 0.5,
        max_frames: int = 30,
        sensitivity: str = "medium",
        analysis_quality: str = "balanced",
        analysis_mode: str = "general",
        enable_anomaly_detection: bool = False,
    ) -> Dict[str, Any]:
        """
        Run video analysis (extract frames, analyze each, aggregate), persist, return API payload.
        Caller must have already created/loaded the mission.
        """
        from app.services.processing import ProcessingService
        processing = ProcessingService()
        video_metadata = processing.get_video_metadata(video_data)
        orchestrator = get_orchestrator()
        frame_results = []
        all_objects = {}
        all_categories = set()
        total_object_count = 0
        analysis_methods_used = []
        frames_to_analyze = list(
            processing.extract_frames_from_video(
                video_data,
                frame_interval,
                max_frames,
                enable_dedup=True,
                similarity_threshold=0.92,
            )
        )
        total_frames = len(frames_to_analyze)
        skipped_similar_frames = (
            frames_to_analyze[-1].get("skipped_similar", 0) if frames_to_analyze else 0
        )
        key_frame_indices = get_key_frame_indices(total_frames, analysis_quality)
        for frame_info in frames_to_analyze:
            frame_data = frame_info["frame_data"]
            frame_number = frame_info["frame_number"]
            timestamp = frame_info.get("timestamp", 0)
            timestamp_formatted = frame_info.get("timestamp_formatted", f"{timestamp:.2f}s")
            extraction_index = frame_info.get("extraction_index", 0)
            is_key_frame = extraction_index in key_frame_indices
            options = get_frame_analysis_options(
                sensitivity=sensitivity,
                analysis_quality=analysis_quality,
                is_key_frame=is_key_frame,
                analysis_mode=analysis_mode,
                enable_anomaly_detection=enable_anomaly_detection,
            )
            try:
                result = orchestrator.analyze(frame_data, options, user_id=user_id)
                analysis_methods_used.append(result.analysis_method.value)
                detection = save_detection_result(
                    db, result, mission_id, safe_filename, frame_number, analysis_mode=analysis_mode
                )
                annotated_frame_base64 = None
                original_frame_base64 = None
                thumbnail_base64 = None
                try:
                    original_frame_base64 = processing.image_to_base64(frame_data)
                    if result.bounding_boxes:
                        annotated_frame_base64 = processing.annotate_image_with_detections(
                            frame_data, result.bounding_boxes, return_base64=True
                        )
                    thumbnail_base64 = processing.create_thumbnail_base64(frame_data, size=(160, 120))
                except Exception as img_err:
                    logger.warning("frame_image_processing_error", error=str(img_err))
                frame_result = {
                    **detection.to_dict(include_boxes=True),
                    "scene_brief": result.scene_brief,
                    "scene_classification": result.scene_classification,
                    "high_confidence_counts": result.high_confidence_counts,
                    "scene_overview": result.scene_overview,
                    "time_of_day": result.time_of_day,
                    "lighting_conditions": result.lighting_conditions,
                    "scene_explanation": result.scene_explanation,
                    "detected_objects": result.detected_objects,
                    "anomalies_detected": result.anomalies_detected,
                    "frame_timestamp": timestamp,
                    "frame_timestamp_formatted": timestamp_formatted,
                    "extraction_index": extraction_index,
                    "analysis_method": result.analysis_method.value,
                    "is_key_frame": is_key_frame,
                    "images": {
                        "original": original_frame_base64,
                        "annotated": annotated_frame_base64,
                        "thumbnail": thumbnail_base64,
                    },
                }
                frame_results.append(frame_result)
                if result.primary_objects:
                    for category, items in result.primary_objects.items():
                        if isinstance(items, list):
                            if category not in all_objects:
                                all_objects[category] = []
                            all_objects[category].extend(items)
                        elif isinstance(items, dict) and "total_count" in items:
                            if category not in all_objects:
                                all_objects[category] = items
                            else:
                                all_objects[category]["total_count"] = max(
                                    all_objects[category].get("total_count", 0),
                                    items.get("total_count", 0),
                                )
                if result.detected_categories:
                    all_categories.update(result.detected_categories)
                total_object_count += result.objects_count or 0
            except Exception as e:
                logger.warning("error_analyzing_frame", frame_number=frame_number, error=str(e))
        video_summary = generate_video_summary(
            frame_results, video_metadata, all_objects=all_objects, all_categories=all_categories
        )
        primary_method = (
            max(set(analysis_methods_used), key=analysis_methods_used.count)
            if analysis_methods_used
            else "hybrid"
        )
        mission = db.query(Mission).filter(Mission.id == mission_id).first()
        if mission:
            mission.status = "completed"
            mission.processed_frames = len(frame_results)
            mission.completed_at = datetime.utcnow()
        db.commit()
        key_frames_analyzed = sum(1 for f in frame_results if f.get("is_key_frame", False))
        all_anomalies = []
        for fr in frame_results:
            for anomaly in fr.get("anomalies_detected", []):
                anomaly = dict(anomaly)
                anomaly["frame_index"] = fr.get("extraction_index", 0)
                anomaly["frame_timestamp"] = fr.get("frame_timestamp", 0)
                all_anomalies.append(anomaly)
        return {
            "success": True,
            "video_metadata": {
                "filename": safe_filename,
                "duration_seconds": video_metadata.get("duration", 0),
                "fps": video_metadata.get("fps", 0),
                "resolution": f"{video_metadata.get('width', 0)}x{video_metadata.get('height', 0)}",
                "total_frames": video_metadata.get("total_frames", 0),
            },
            "analysis_summary": {
                "frames_analyzed": len(frame_results),
                "unique_frames": len(frame_results),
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
            "aggregated_objects": deduplicate_objects(all_objects),
            "anomalies": all_anomalies if all_anomalies else None,
            "detections": frame_results,
            "message": f"Analyzed {len(frame_results)} unique frames ({skipped_similar_frames} similar frames skipped, {key_frames_analyzed} with detailed AI analysis) from {video_metadata.get('duration', 0):.1f}s video using {analysis_mode} mode",
        }
