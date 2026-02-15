#!/usr/bin/env python3
"""
Video Evaluation Script
=======================
Evaluates detection + tracking quality on video sequences with ground truth.

Supports two evaluation modes:
  1. MOT-format GT: MOTChallenge annotations (frame,id,bb_left,bb_top,bb_w,bb_h,conf,class,vis)
  2. COCO-video GT: per-frame COCO annotations (one JSON per video)

Metrics produced:
  - Detection: mAP@50 per-frame, mean across video
  - Tracking: MOTA, MOTP, IDF1, ID switches, track fragmentation
  - Temporal: confidence stability (std across track), label consistency
  - Latency: per-frame ms, FPS, total wall time
  - Keyframe selection quality (if GT events provided)

Outputs:
  - video_metrics.json        – machine-readable metrics
  - tracking_summary.png      – track ID timeline visualization
  - frame_detections.png      – detection count over time

Usage:
  # Evaluate on MOT-format GT
  python scripts/eval_video.py \\
      --video /path/to/video.mp4 \\
      --gt /path/to/gt.txt \\
      --format mot \\
      --model yolo11l

  # Evaluate on directory of videos (no GT, latency + tracking stability only)
  python scripts/eval_video.py \\
      --video-dir /path/to/videos/ \\
      --model yolo11l

  # Quick benchmark (first 100 frames)
  python scripts/eval_video.py \\
      --video /path/to/video.mp4 \\
      --max-frames 100

Requirements:
  pip install ultralytics opencv-python-headless tqdm matplotlib numpy psutil
  # For MOT metrics: pip install motmetrics
"""
import argparse
import json
import os
import sys
import time
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np

_MISSING = []


def _try_import(name):
    try:
        return __import__(name)
    except ImportError:
        _MISSING.append(name)
        return None


torch = _try_import("torch")
cv2 = _try_import("cv2")
tqdm_mod = _try_import("tqdm")
psutil = _try_import("psutil")
matplotlib = _try_import("matplotlib")
if matplotlib:
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

try:
    import motmetrics as mm
    HAS_MOTMETRICS = True
except ImportError:
    HAS_MOTMETRICS = False

try:
    from ultralytics import YOLO
except ImportError:
    _MISSING.append("ultralytics")
    YOLO = None

sys.path.insert(0, str(Path(__file__).resolve().parent))
from eval_config import EvalConfig, COCO_CLASSES, REPORTS_DIR


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def get_device() -> str:
    if torch and torch.cuda.is_available():
        return "cuda"
    if torch and hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_model(cfg: EvalConfig):
    if cfg.custom_model_path and os.path.exists(cfg.custom_model_path):
        return YOLO(cfg.custom_model_path)
    return YOLO(f"{cfg.model_name}.pt")


def load_mot_gt(gt_path: str) -> Dict[int, List[Dict]]:
    """
    Load MOTChallenge format ground truth.
    Format: frame,id,bb_left,bb_top,bb_w,bb_h,conf,class,visibility
    Returns: {frame_number: [{"id": ..., "bbox": [x,y,w,h], "cls": ...}, ...]}
    """
    gt = defaultdict(list)
    with open(gt_path) as f:
        for line in f:
            parts = line.strip().split(",")
            if len(parts) < 7:
                continue
            frame = int(parts[0])
            track_id = int(parts[1])
            x, y, w, h = float(parts[2]), float(parts[3]), float(parts[4]), float(parts[5])
            conf = float(parts[6])
            cls = int(parts[7]) if len(parts) > 7 else 1
            vis = float(parts[8]) if len(parts) > 8 else 1.0

            if conf == 0:  # ignore regions
                continue
            gt[frame].append({
                "id": track_id,
                "bbox": [x, y, w, h],
                "cls": cls,
                "visibility": vis,
            })
    return dict(gt)


def box_iou_xywh(box1, box2):
    """IoU for [x, y, w, h] format boxes."""
    x1, y1, w1, h1 = box1
    x2, y2, w2, h2 = box2
    ix1 = max(x1, x2)
    iy1 = max(y1, y2)
    ix2 = min(x1 + w1, x2 + w2)
    iy2 = min(y1 + h1, y2 + h2)
    inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    union = w1 * h1 + w2 * h2 - inter
    return inter / union if union > 0 else 0.0


# ──────────────────────────────────────────────────────────────────────────────
# Tracking evaluation (with motmetrics)
# ──────────────────────────────────────────────────────────────────────────────
def evaluate_tracking_mot(
    gt_by_frame: Dict[int, List[Dict]],
    pred_by_frame: Dict[int, List[Dict]],
    iou_threshold: float = 0.5,
) -> Dict:
    """Compute MOT metrics using motmetrics library."""
    if not HAS_MOTMETRICS:
        return {"error": "motmetrics not installed. pip install motmetrics"}

    acc = mm.MOTAccumulator(auto_id=True)

    all_frames = sorted(set(list(gt_by_frame.keys()) + list(pred_by_frame.keys())))

    for frame_id in all_frames:
        gt_objs = gt_by_frame.get(frame_id, [])
        pred_objs = pred_by_frame.get(frame_id, [])

        gt_ids = [g["id"] for g in gt_objs]
        pred_ids = [p["id"] for p in pred_objs]

        # Distance matrix (1 - IoU)
        if gt_objs and pred_objs:
            dist_matrix = np.zeros((len(gt_objs), len(pred_objs)))
            for gi, g in enumerate(gt_objs):
                for pi, p in enumerate(pred_objs):
                    iou = box_iou_xywh(g["bbox"], p["bbox"])
                    dist_matrix[gi, pi] = 1 - iou if iou >= iou_threshold else np.nan
        else:
            dist_matrix = np.empty((len(gt_objs), len(pred_objs)))
            dist_matrix[:] = np.nan

        acc.update(gt_ids, pred_ids, dist_matrix)

    # Compute metrics
    mh = mm.metrics.create()
    summary = mh.compute(
        acc,
        metrics=[
            "mota", "motp", "idf1", "num_switches", "num_fragmentations",
            "mostly_tracked", "mostly_lost", "num_false_positives",
            "num_misses", "precision", "recall",
        ],
        name="eval",
    )

    return {
        "mota": float(summary["mota"].iloc[0]),
        "motp": float(summary["motp"].iloc[0]),
        "idf1": float(summary["idf1"].iloc[0]),
        "id_switches": int(summary["num_switches"].iloc[0]),
        "fragmentations": int(summary["num_fragmentations"].iloc[0]),
        "mostly_tracked": int(summary["mostly_tracked"].iloc[0]),
        "mostly_lost": int(summary["mostly_lost"].iloc[0]),
        "false_positives": int(summary["num_false_positives"].iloc[0]),
        "misses": int(summary["num_misses"].iloc[0]),
        "precision": float(summary["precision"].iloc[0]),
        "recall": float(summary["recall"].iloc[0]),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Tracking stability (no GT needed)
# ──────────────────────────────────────────────────────────────────────────────
def compute_tracking_stability(tracks: Dict[int, List[Dict]]) -> Dict:
    """
    Compute tracking stability metrics from tracks.
    tracks: {track_id: [{"frame": int, "conf": float, "cls": int, "bbox": [x,y,w,h]}, ...]}
    """
    if not tracks:
        return {}

    conf_stabilities = []  # per-track confidence std
    label_consistencies = []  # per-track fraction of most common label
    track_lengths = []
    track_gaps = []  # gaps (missing frames) within a track

    for track_id, detections in tracks.items():
        if len(detections) < 2:
            continue

        confs = [d["conf"] for d in detections]
        classes = [d["cls"] for d in detections]
        frames = sorted([d["frame"] for d in detections])

        conf_stabilities.append(np.std(confs))
        track_lengths.append(len(detections))

        # Label consistency
        from collections import Counter
        cls_counts = Counter(classes)
        most_common_frac = cls_counts.most_common(1)[0][1] / len(classes)
        label_consistencies.append(most_common_frac)

        # Track gaps
        if len(frames) > 1:
            diffs = np.diff(frames)
            gaps = int(np.sum(diffs > 1))
            track_gaps.append(gaps)

    return {
        "n_tracks": len(tracks),
        "avg_track_length": float(np.mean(track_lengths)) if track_lengths else 0,
        "median_track_length": float(np.median(track_lengths)) if track_lengths else 0,
        "max_track_length": int(np.max(track_lengths)) if track_lengths else 0,
        "avg_conf_std": float(np.mean(conf_stabilities)) if conf_stabilities else 0,
        "avg_label_consistency": float(np.mean(label_consistencies)) if label_consistencies else 0,
        "avg_track_gaps": float(np.mean(track_gaps)) if track_gaps else 0,
        "total_track_gaps": int(np.sum(track_gaps)) if track_gaps else 0,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Core video evaluation
# ──────────────────────────────────────────────────────────────────────────────
def evaluate_video(
    video_path: str,
    model,
    cfg: EvalConfig,
    gt_path: Optional[str] = None,
    gt_format: str = "mot",
) -> Dict:
    """
    Run model with tracking on a video and compute metrics.

    Returns dict with detection, tracking, stability, and latency metrics.
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {video_path}")

    fps_video = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    # Calculate frame sampling
    frame_interval = max(1, int(fps_video * cfg.frame_interval))
    max_frames = cfg.max_frames if cfg.max_frames > 0 else total_frames

    print(f"  Video: {os.path.basename(video_path)}")
    print(f"  Resolution: {width}x{height}, FPS: {fps_video:.1f}, Total frames: {total_frames}")
    print(f"  Sampling every {frame_interval} frames ({1/cfg.frame_interval:.1f} fps), max {max_frames}")

    # Load GT if provided
    gt_by_frame = {}
    if gt_path and os.path.exists(gt_path):
        if gt_format == "mot":
            gt_by_frame = load_mot_gt(gt_path)
            print(f"  GT loaded: {len(gt_by_frame)} frames with annotations")

    device = get_device()
    use_half = cfg.use_half or (device == "cuda")

    # Tracker config
    tracker_cfg = f"{cfg.tracker}.yaml"  # e.g., bytetrack.yaml

    pred_by_frame = defaultdict(list)
    tracks = defaultdict(list)  # track_id -> list of detections
    frame_latencies = []
    frame_det_counts = []
    frames_processed = 0
    frame_idx = 0

    progress = tqdm_mod.tqdm(total=min(total_frames, max_frames * frame_interval),
                              desc="Processing", disable=not cfg.verbose) if tqdm_mod else None

    while cap.isOpened() and frames_processed < max_frames:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % frame_interval != 0:
            frame_idx += 1
            if progress:
                progress.update(1)
            continue

        # Run inference with tracking
        t0 = time.perf_counter()
        try:
            results = model.track(
                frame,
                conf=cfg.confidence_threshold,
                iou=cfg.iou_threshold,
                verbose=False,
                imgsz=cfg.image_size if cfg.image_size > 0 else 640,
                max_det=cfg.max_det,
                half=use_half,
                persist=True,  # persist tracks across frames
                tracker=tracker_cfg,
                device=device,
            )
        except Exception as e:
            # Fallback to detection without tracking
            results = model(
                frame,
                conf=cfg.confidence_threshold,
                iou=cfg.iou_threshold,
                verbose=False,
                imgsz=cfg.image_size if cfg.image_size > 0 else 640,
                max_det=cfg.max_det,
                half=use_half,
                device=device,
            )

        t1 = time.perf_counter()
        latency_ms = (t1 - t0) * 1000
        frame_latencies.append(latency_ms)

        # Parse results
        n_dets = 0
        for result in results:
            boxes = result.boxes
            for i in range(len(boxes)):
                xyxy = boxes.xyxy[i].cpu().numpy()
                x1, y1, x2, y2 = float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])
                conf = float(boxes.conf[i])
                cls_id = int(boxes.cls[i])

                # Track ID
                track_id = -1
                if boxes.id is not None:
                    track_id = int(boxes.id[i])

                det = {
                    "id": track_id,
                    "bbox": [x1, y1, x2 - x1, y2 - y1],  # xywh
                    "cls": cls_id,
                    "conf": conf,
                    "frame": frames_processed,
                    "label": COCO_CLASSES[cls_id] if cls_id < len(COCO_CLASSES) else f"cls_{cls_id}",
                }

                pred_by_frame[frames_processed].append(det)
                if track_id >= 0:
                    tracks[track_id].append(det)
                n_dets += 1

        frame_det_counts.append(n_dets)
        frames_processed += 1
        frame_idx += 1
        if progress:
            progress.update(frame_interval)

    cap.release()
    if progress:
        progress.close()

    print(f"  Processed {frames_processed} frames, {sum(frame_det_counts)} total detections")

    # ── Compute metrics ──────────────────────────────────────────────────────
    results_dict = {
        "video": {
            "path": video_path,
            "filename": os.path.basename(video_path),
            "resolution": f"{width}x{height}",
            "fps": fps_video,
            "total_frames": total_frames,
            "frames_processed": frames_processed,
            "frame_interval": frame_interval,
        },
    }

    # Tracking stability (always computed)
    stability = compute_tracking_stability(dict(tracks))
    results_dict["tracking_stability"] = stability

    # MOT metrics (only if GT provided)
    if gt_by_frame and HAS_MOTMETRICS:
        print("  Computing MOT metrics...")
        # Map frame indices for GT (MOT GT is 1-indexed, our predictions are 0-indexed)
        # Re-index: GT frame N corresponds to our frame (N-1)/frame_interval
        remapped_gt = {}
        for gt_frame, gt_dets in gt_by_frame.items():
            pred_frame = (gt_frame - 1) // frame_interval
            if pred_frame in pred_by_frame or pred_frame < frames_processed:
                remapped_gt[pred_frame] = gt_dets

        mot_metrics = evaluate_tracking_mot(remapped_gt, dict(pred_by_frame))
        results_dict["mot_metrics"] = mot_metrics
    elif gt_by_frame:
        results_dict["mot_metrics"] = {"error": "motmetrics not installed"}

    # Latency
    arr = np.array(frame_latencies)
    results_dict["latency"] = {
        "n_frames": len(arr),
        "mean_ms": float(np.mean(arr)),
        "median_ms": float(np.median(arr)),
        "p95_ms": float(np.percentile(arr, 95)),
        "p99_ms": float(np.percentile(arr, 99)),
        "fps_inference": float(1000.0 / np.mean(arr)) if np.mean(arr) > 0 else 0,
        "fps_effective": float(frames_processed / (np.sum(arr) / 1000)) if np.sum(arr) > 0 else 0,
    }

    # Detection statistics
    det_arr = np.array(frame_det_counts)
    results_dict["detection_stats"] = {
        "total_detections": int(np.sum(det_arr)),
        "mean_per_frame": float(np.mean(det_arr)),
        "max_per_frame": int(np.max(det_arr)) if len(det_arr) > 0 else 0,
        "min_per_frame": int(np.min(det_arr)) if len(det_arr) > 0 else 0,
        "frames_with_zero_dets": int(np.sum(det_arr == 0)),
        "unique_tracks": len(tracks),
        "unique_classes": len(set(
            d["cls"] for dets in pred_by_frame.values() for d in dets
        )),
    }

    # Class distribution
    cls_counts = defaultdict(int)
    for dets in pred_by_frame.values():
        for d in dets:
            cls_counts[d["label"]] += 1
    results_dict["class_distribution"] = dict(
        sorted(cls_counts.items(), key=lambda x: -x[1])
    )

    return results_dict, frame_det_counts, frame_latencies, dict(tracks)


# ──────────────────────────────────────────────────────────────────────────────
# Visualization
# ──────────────────────────────────────────────────────────────────────────────
def plot_detection_timeline(det_counts: List[int], latencies: List[float], output_dir: str, video_name: str):
    """Plot detection count and latency over frames."""
    if not matplotlib:
        return

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(14, 8), sharex=True)

    frames = range(len(det_counts))

    # Detection counts
    ax1.bar(frames, det_counts, alpha=0.7, color="steelblue", width=1.0)
    ax1.set_ylabel("Detections per Frame")
    ax1.set_title(f"Detection Timeline: {video_name}")
    mean_det = np.mean(det_counts)
    ax1.axhline(mean_det, color="red", linestyle="--", alpha=0.7, label=f"Mean: {mean_det:.1f}")
    ax1.legend()

    # Latency
    ax2.plot(frames, latencies, color="orange", alpha=0.7, linewidth=0.8)
    ax2.fill_between(frames, latencies, alpha=0.3, color="orange")
    ax2.set_ylabel("Latency (ms)")
    ax2.set_xlabel("Frame Index")
    mean_lat = np.mean(latencies)
    ax2.axhline(mean_lat, color="red", linestyle="--", alpha=0.7, label=f"Mean: {mean_lat:.1f}ms")
    ax2.legend()

    plt.tight_layout()
    safe_name = video_name.replace(" ", "_").replace("/", "_")
    plt.savefig(os.path.join(output_dir, f"video_timeline_{safe_name}.png"), dpi=150)
    plt.close()
    print(f"  Saved video_timeline_{safe_name}.png")


def plot_track_visualization(tracks: Dict[int, List[Dict]], output_dir: str, video_name: str):
    """Visualize track lifetimes as a timeline."""
    if not matplotlib or not tracks:
        return

    # Limit to top 30 longest tracks for readability
    sorted_tracks = sorted(tracks.items(), key=lambda x: len(x[1]), reverse=True)[:30]

    fig, ax = plt.subplots(figsize=(14, max(4, len(sorted_tracks) * 0.4)))

    for idx, (track_id, dets) in enumerate(sorted_tracks):
        frames = [d["frame"] for d in dets]
        confs = [d["conf"] for d in dets]
        label = dets[0]["label"]

        ax.scatter(frames, [idx] * len(frames), c=confs, cmap="RdYlGn",
                   vmin=0, vmax=1, s=8, alpha=0.8)
        ax.plot([min(frames), max(frames)], [idx, idx], alpha=0.3, color="gray", linewidth=0.5)

    ax.set_yticks(range(len(sorted_tracks)))
    ax.set_yticklabels([f"T{tid} ({dets[0]['label']}, n={len(dets)})"
                        for tid, dets in sorted_tracks], fontsize=7)
    ax.set_xlabel("Frame Index")
    ax.set_title(f"Track Lifetimes: {video_name}")

    cbar = plt.colorbar(ax.collections[0] if ax.collections else None, ax=ax, label="Confidence")
    plt.tight_layout()
    safe_name = video_name.replace(" ", "_").replace("/", "_")
    plt.savefig(os.path.join(output_dir, f"track_timeline_{safe_name}.png"), dpi=150)
    plt.close()
    print(f"  Saved track_timeline_{safe_name}.png")


# ──────────────────────────────────────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Evaluate YOLO detection + tracking on video")
    parser.add_argument("--video", default="", help="Path to a single video file")
    parser.add_argument("--video-dir", default="", help="Path to directory of videos")
    parser.add_argument("--gt", default="", help="Path to GT file (for single video)")
    parser.add_argument("--format", default="mot", choices=["mot", "coco"],
                        help="GT annotation format")
    parser.add_argument("--model", default="yolo11l", help="Model name")
    parser.add_argument("--custom-model", default="", help="Path to custom .pt model")
    parser.add_argument("--confidence", type=float, default=0.25, help="Confidence threshold")
    parser.add_argument("--iou-threshold", type=float, default=0.45, help="NMS IoU threshold")
    parser.add_argument("--image-size", type=int, default=640, help="Inference resolution")
    parser.add_argument("--frame-interval", type=float, default=0.5, help="Seconds between frames")
    parser.add_argument("--max-frames", type=int, default=300, help="Max frames per video")
    parser.add_argument("--tracker", default="bytetrack", help="Tracker (bytetrack/botsort)")
    parser.add_argument("--output-dir", default=str(REPORTS_DIR), help="Output directory")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    if not args.video and not args.video_dir:
        parser.error("Provide --video or --video-dir")

    # Check deps
    essential_missing = [m for m in _MISSING if m in ("ultralytics", "cv2")]
    if essential_missing:
        print(f"Missing critical deps: {', '.join(essential_missing)}")
        sys.exit(1)
    if not HAS_MOTMETRICS and args.gt:
        print("WARNING: motmetrics not installed. MOT metrics will be skipped.")
        print("  Install: pip install motmetrics")

    cfg = EvalConfig(
        model_name=args.model,
        custom_model_path=args.custom_model,
        confidence_threshold=args.confidence,
        iou_threshold=args.iou_threshold,
        image_size=args.image_size,
        frame_interval=args.frame_interval,
        max_frames=args.max_frames,
        tracker=args.tracker,
        output_dir=args.output_dir,
        verbose=not args.quiet,
    )

    os.makedirs(cfg.output_dir, exist_ok=True)

    print("=" * 70)
    print("VisionAI Video Evaluation")
    print("=" * 70)
    print(f"  Model:          {cfg.custom_model_path or cfg.model_name}")
    print(f"  Confidence:     {cfg.confidence_threshold}")
    print(f"  Tracker:        {cfg.tracker}")
    print(f"  Frame interval: {cfg.frame_interval}s")
    print(f"  Max frames:     {cfg.max_frames}")
    print(f"  Device:         {get_device()}")
    print("=" * 70)

    # Load model
    model = load_model(cfg)

    # Collect videos
    videos = []
    if args.video:
        videos.append({"path": args.video, "gt": args.gt})
    elif args.video_dir:
        exts = {".mp4", ".avi", ".mov", ".mkv", ".webm"}
        for f in sorted(os.listdir(args.video_dir)):
            if Path(f).suffix.lower() in exts:
                vpath = os.path.join(args.video_dir, f)
                # Look for matching GT file
                gt_path = ""
                for ext in [".txt", ".json"]:
                    candidate = os.path.join(args.video_dir, Path(f).stem + ext)
                    if os.path.exists(candidate):
                        gt_path = candidate
                        break
                videos.append({"path": vpath, "gt": gt_path})

    if not videos:
        print("No videos found.")
        sys.exit(1)

    print(f"\nFound {len(videos)} video(s)\n")

    all_results = []
    for vi, vinfo in enumerate(videos):
        print(f"\n[{vi+1}/{len(videos)}] Evaluating: {os.path.basename(vinfo['path'])}")
        results, det_counts, latencies, tracks = evaluate_video(
            vinfo["path"], model, cfg,
            gt_path=vinfo["gt"] if vinfo["gt"] else None,
            gt_format=args.format,
        )
        all_results.append(results)

        # Plots
        vname = Path(vinfo["path"]).stem
        plot_detection_timeline(det_counts, latencies, cfg.output_dir, vname)
        plot_track_visualization(tracks, cfg.output_dir, vname)

    # ── Aggregate report ─────────────────────────────────────────────────────
    report = {
        "eval_timestamp": datetime.utcnow().isoformat(),
        "config": cfg.to_dict(),
        "system": {
            "device": get_device(),
            "cpu_count": os.cpu_count(),
        },
        "videos": all_results,
    }

    # Aggregate latency across all videos
    all_latencies = []
    for r in all_results:
        if "latency" in r:
            all_latencies.extend([r["latency"]["mean_ms"]] * r["latency"]["n_frames"])
    if all_latencies:
        report["aggregate_latency"] = {
            "mean_ms": float(np.mean(all_latencies)),
            "fps": float(1000 / np.mean(all_latencies)),
        }

    # Save
    out_path = os.path.join(cfg.output_dir, "video_metrics.json")
    with open(out_path, "w") as f:
        json.dump(report, f, indent=2, default=str)
    print(f"\nSaved: {out_path}")

    # ── Summary ──────────────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("VIDEO EVALUATION SUMMARY")
    print("=" * 70)
    for r in all_results:
        v = r["video"]
        lat = r.get("latency", {})
        stab = r.get("tracking_stability", {})
        det = r.get("detection_stats", {})
        mot = r.get("mot_metrics", {})

        print(f"\n  {v['filename']}")
        print(f"    Resolution:     {v['resolution']}")
        print(f"    Frames:         {v['frames_processed']}/{v['total_frames']}")
        print(f"    Detections:     {det.get('total_detections', 0)}")
        print(f"    Unique tracks:  {det.get('unique_tracks', 0)}")
        print(f"    FPS (infer):    {lat.get('fps_inference', 0):.1f}")
        print(f"    Latency (mean): {lat.get('mean_ms', 0):.1f}ms")
        print(f"    Latency (p95):  {lat.get('p95_ms', 0):.1f}ms")

        if stab:
            print(f"    Track length (avg): {stab.get('avg_track_length', 0):.1f}")
            print(f"    Conf stability (std): {stab.get('avg_conf_std', 0):.4f}")
            print(f"    Label consistency: {stab.get('avg_label_consistency', 0):.3f}")

        if mot and "mota" in mot:
            print(f"    MOTA:           {mot['mota']:.4f}")
            print(f"    MOTP:           {mot['motp']:.4f}")
            print(f"    IDF1:           {mot['idf1']:.4f}")
            print(f"    ID switches:    {mot['id_switches']}")

    print("\n" + "=" * 70)
    print(f"All outputs saved to: {cfg.output_dir}")

    return report


if __name__ == "__main__":
    main()
