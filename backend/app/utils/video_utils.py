"""
Shared video analysis helpers used by analysis and streaming APIs.
Key frame selection, frame-level analysis options, and video summary generation.
"""
from typing import Set, Dict, List, Any, Optional

from app.core.analysis_orchestrator import AnalysisOptions


def get_key_frame_indices(total_frames: int, analysis_quality: str) -> Set[int]:
    """
    Determine which frame indices should receive detailed (LLM) analysis.

    Args:
        total_frames: Total number of frames to analyze
        analysis_quality: 'fast', 'balanced', or 'detailed'

    Returns:
        Set of frame indices that are key frames
    """
    if total_frames == 0:
        return set()

    if analysis_quality == "fast":
        return {0, max(0, total_frames - 1)}

    if analysis_quality == "detailed":
        return set(range(total_frames))

    # balanced
    key_frames = {0, max(0, total_frames - 1)}
    if total_frames > 4:
        step = max(2, total_frames // 5)
        for i in range(step, total_frames - 1, step):
            key_frames.add(i)
    return key_frames


def get_frame_analysis_options(
    sensitivity: str,
    analysis_quality: str,
    is_key_frame: bool,
    analysis_mode: str = "general",
    enable_anomaly_detection: bool = False,
) -> AnalysisOptions:
    """
    Get analysis options for a video frame based on quality mode and key frame status.

    Args:
        sensitivity: Detection sensitivity (low, medium, high)
        analysis_quality: 'fast', 'balanced', or 'detailed'
        is_key_frame: Whether this is a key frame requiring detailed analysis
        analysis_mode: 'general', 'survey', 'cctv', 'environmental'
        enable_anomaly_detection: Whether to detect anomalies

    Returns:
        AnalysisOptions configured for this frame
    """
    if analysis_quality == "fast":
        return AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=not is_key_frame,
            prefer_detail=False,
            detect_all_objects=True,
            detailed_analysis=is_key_frame,
            analysis_mode=analysis_mode,
            enable_anomaly_detection=enable_anomaly_detection and is_key_frame,
        )

    if analysis_quality == "detailed":
        return AnalysisOptions(
            sensitivity=sensitivity,
            prefer_speed=False,
            prefer_detail=True,
            detect_all_objects=True,
            detailed_analysis=True,
            analysis_mode=analysis_mode,
            enable_anomaly_detection=enable_anomaly_detection,
        )

    # balanced
    return AnalysisOptions(
        sensitivity=sensitivity,
        prefer_speed=False,
        prefer_detail=is_key_frame,
        detect_all_objects=True,
        detailed_analysis=is_key_frame,
        analysis_mode=analysis_mode,
        enable_anomaly_detection=enable_anomaly_detection and is_key_frame,
    )


def generate_video_summary(
    frame_results: List[Dict[str, Any]],
    video_metadata: Dict[str, Any],
    all_objects: Optional[Dict[str, Any]] = None,
    all_categories: Optional[set] = None,
) -> Dict[str, Any]:
    """
    Generate a comprehensive summary from video analysis results.

    Args:
        frame_results: List of per-frame analysis results
        video_metadata: Video metadata (duration, fps, etc.)
        all_objects: Optional aggregated objects (animals, people, objects) for key_observations
        all_categories: Optional set of detected categories for overall_description

    Returns:
        Summary dict with overall_description, key_observations, scene_type, confidence, etc.
    """
    if not frame_results:
        return {
            "overall_description": "No frames could be analyzed from the video.",
            "key_observations": [],
            "scene_type": "unknown",
            "confidence": 0,
            "frames_with_detections": 0,
            "duration_seconds": video_metadata.get("duration", 0),
        }

    scene_summaries = [
        r.get("scene_summary") or r.get("scene_brief") or r.get("description", "")
        for r in frame_results
        if r.get("scene_summary") or r.get("scene_brief") or r.get("description")
    ]

    scene_types = [
        r.get("environment", {}).get("scene_type", "unknown") if r.get("environment") else "unknown"
        for r in frame_results
    ]
    scene_types = [s for s in scene_types if s and s != "unknown"]
    primary_scene = max(set(scene_types), key=scene_types.count) if scene_types else "mixed"

    confidences = [r.get("confidence", 0) for r in frame_results]
    avg_confidence = sum(confidences) / len(confidences) if confidences else 0

    key_observations: List[str] = []
    if all_objects:
        if all_objects.get("animals"):
            species_counts: Dict[str, int] = {}
            for animal in all_objects["animals"]:
                if isinstance(animal, dict):
                    species = animal.get("species", "unknown")
                    count = animal.get("count", 1)
                    species_counts[species] = species_counts.get(species, 0) + count
            for species, count in sorted(species_counts.items(), key=lambda x: x[1], reverse=True)[:5]:
                key_observations.append(f"{species}: {count} detected")
        if all_objects.get("people"):
            total_people = sum(
                p.get("count", 1) for p in all_objects["people"] if isinstance(p, dict)
            )
            key_observations.append(f"People: {total_people} detected")
        if all_objects.get("objects"):
            obj_counts: Dict[str, int] = {}
            for obj in all_objects["objects"]:
                if isinstance(obj, dict):
                    name = obj.get("name", "object")
                    obj_counts[name] = obj_counts.get(name, 0) + obj.get("count", 1)
            for name, count in sorted(obj_counts.items(), key=lambda x: x[1], reverse=True)[:5]:
                key_observations.append(f"{name}: {count} detected")

    duration = video_metadata.get("duration", 0)
    num_frames = len(frame_results)
    base_summary = (
        scene_summaries[0][:200] if scene_summaries else "Video footage analyzed"
    )
    overall_description = (
        f"{base_summary}. Analysis covered {num_frames} frames over {duration:.1f} seconds."
    )
    if all_categories:
        overall_description += f" Detected categories: {', '.join(sorted(all_categories)[:10])}."

    return {
        "overall_description": overall_description,
        "key_observations": key_observations[:10],
        "scene_type": primary_scene,
        "confidence": round(avg_confidence, 3),
        "frames_with_detections": sum(
            1 for r in frame_results if (r.get("objects_count") or 0) > 0
        ),
        "duration_seconds": duration,
    }
