#!/usr/bin/env python3
"""
Image Evaluation Script
=======================
Computes detection metrics against a COCO-format ground-truth annotation file.

Metrics produced:
  - mAP@50, mAP@50:95  (via pycocotools)
  - Per-class AP
  - Precision / Recall at operating threshold
  - Confusion matrix (predicted-class × true-class)
  - Expected Calibration Error (ECE)
  - FPS / latency (mean, p50, p95, p99)
  - GPU memory peak, CPU usage

Outputs (saved to --output-dir):
  - baseline_metrics.json          – all numbers in machine-readable form
  - confusion_matrix.png           – confusion matrix heatmap
  - pr_curve.png                   – precision-recall curves per class
  - calibration.png                – reliability diagram + ECE
  - per_class_ap.png               – bar chart of per-class AP
  - predictions.json               – raw per-image predictions (optional)
  - eval_config.json               – config snapshot for reproducibility

Usage:
  # Against COCO val2017 (download first)
  python scripts/eval_images.py \\
      --dataset-root /path/to/coco/val2017 \\
      --annotation-file /path/to/coco/annotations/instances_val2017.json \\
      --model yolo11l \\
      --confidence 0.001 \\
      --image-size 640

  # Quick smoke test (50 images)
  python scripts/eval_images.py \\
      --dataset-root /path/to/coco/val2017 \\
      --annotation-file /path/to/coco/annotations/instances_val2017.json \\
      --max-images 50

  # With custom trained model
  python scripts/eval_images.py \\
      --dataset-root /path/to/dataset/images \\
      --annotation-file /path/to/dataset/annotations.json \\
      --custom-model /path/to/best.pt

Requirements:
  pip install pycocotools matplotlib seaborn tqdm psutil
"""
import argparse
import json
import os
import sys
import time
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np

# ──────────────────────────────────────────────────────────────────────────────
# Imports with graceful fallback messages
# ──────────────────────────────────────────────────────────────────────────────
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
    matplotlib.use("Agg")  # non-interactive backend
    import matplotlib.pyplot as plt
seaborn = _try_import("seaborn")

# pycocotools
try:
    from pycocotools.coco import COCO
    from pycocotools.cocoeval import COCOeval
except ImportError:
    _MISSING.append("pycocotools")
    COCO = None

try:
    from ultralytics import YOLO
except ImportError:
    _MISSING.append("ultralytics")
    YOLO = None

try:
    from PIL import Image
except ImportError:
    _MISSING.append("Pillow")
    Image = None

# Local config
sys.path.insert(0, str(Path(__file__).resolve().parent))
from eval_config import (
    EvalConfig,
    COCO_CLASSES,
    YOLO_TO_COCO_CAT,
    COCO_CAT_TO_YOLO,
    REPORTS_DIR,
)


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def check_deps():
    if _MISSING:
        print(f"Missing dependencies: {', '.join(_MISSING)}")
        print(f"Install with: pip install {' '.join(_MISSING)}")
        sys.exit(1)


def get_device() -> str:
    if torch and torch.cuda.is_available():
        return "cuda"
    if torch and hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_model(cfg: EvalConfig):
    """Load YOLO model per config."""
    if cfg.custom_model_path and os.path.exists(cfg.custom_model_path):
        print(f"Loading custom model: {cfg.custom_model_path}")
        model = YOLO(cfg.custom_model_path)
    else:
        print(f"Loading model: {cfg.model_name}")
        model = YOLO(f"{cfg.model_name}.pt")
    return model


# ──────────────────────────────────────────────────────────────────────────────
# Core evaluation
# ──────────────────────────────────────────────────────────────────────────────
def run_inference(
    model, coco_gt: "COCO", cfg: EvalConfig
) -> Tuple[List[Dict], List[float], List[Dict]]:
    """
    Run model on all images in the COCO dataset.

    Returns:
        coco_results: list of dicts in COCO result format
        latencies: per-image inference time in ms
        raw_preds: per-image raw predictions for calibration/confusion
    """
    img_ids = cfg.image_ids or sorted(coco_gt.getImgIds())
    if cfg.max_images > 0:
        img_ids = img_ids[: cfg.max_images]

    coco_results = []
    latencies = []
    raw_preds = []  # for ECE and confusion matrix
    device = get_device()
    use_half = cfg.use_half or (device == "cuda")

    progress = tqdm_mod.tqdm(img_ids, desc="Evaluating", disable=not cfg.verbose) if tqdm_mod else img_ids

    for img_id in progress:
        img_info = coco_gt.loadImgs(img_id)[0]
        img_path = os.path.join(cfg.dataset_root, img_info["file_name"])
        if not os.path.exists(img_path):
            continue

        # Inference
        t0 = time.perf_counter()
        results = model(
            img_path,
            conf=cfg.confidence_threshold,
            iou=cfg.iou_threshold,
            verbose=False,
            imgsz=cfg.image_size if cfg.image_size > 0 else 640,
            max_det=cfg.max_det,
            agnostic_nms=cfg.agnostic_nms,
            half=use_half,
            augment=cfg.use_tta,
            device=device,
        )
        t1 = time.perf_counter()
        latencies.append((t1 - t0) * 1000)  # ms

        # Parse results
        img_h, img_w = img_info["height"], img_info["width"]
        img_raw_preds = []

        for result in results:
            boxes = result.boxes
            for i in range(len(boxes)):
                xyxy = boxes.xyxy[i].cpu().numpy()
                x1, y1, x2, y2 = float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])
                conf = float(boxes.conf[i])
                cls_id = int(boxes.cls[i])

                # Convert YOLO class ID to COCO category ID
                coco_cat_id = YOLO_TO_COCO_CAT.get(cls_id, cls_id + 1)

                # COCO results format: [x, y, width, height]
                bbox = [x1, y1, x2 - x1, y2 - y1]

                coco_results.append({
                    "image_id": img_id,
                    "category_id": coco_cat_id,
                    "bbox": bbox,
                    "score": conf,
                })

                img_raw_preds.append({
                    "image_id": img_id,
                    "cls_id": cls_id,
                    "coco_cat_id": coco_cat_id,
                    "confidence": conf,
                    "bbox_xyxy": [x1, y1, x2, y2],
                })

        raw_preds.append({
            "image_id": img_id,
            "predictions": img_raw_preds,
            "latency_ms": latencies[-1],
        })

    return coco_results, latencies, raw_preds


def compute_coco_metrics(coco_gt, coco_results: List[Dict], cfg: EvalConfig) -> Dict:
    """Run official COCO evaluation."""
    if not coco_results:
        print("WARNING: No predictions. All metrics will be zero.")
        return {
            "mAP50": 0.0,
            "mAP50_95": 0.0,
            "precision": 0.0,
            "recall": 0.0,
            "per_class_ap": {},
        }

    # Write results to temp file (COCOeval needs it)
    results_path = os.path.join(cfg.output_dir, "_tmp_coco_results.json")
    with open(results_path, "w") as f:
        json.dump(coco_results, f)

    coco_dt = coco_gt.loadRes(results_path)
    coco_eval = COCOeval(coco_gt, coco_dt, "bbox")

    if cfg.image_ids:
        coco_eval.params.imgIds = cfg.image_ids
    elif cfg.max_images > 0:
        coco_eval.params.imgIds = sorted(coco_gt.getImgIds())[: cfg.max_images]

    coco_eval.evaluate()
    coco_eval.accumulate()
    coco_eval.summarize()

    # Extract standard COCO metrics
    stats = coco_eval.stats
    metrics = {
        "mAP50_95": float(stats[0]),   # AP @ IoU=0.50:0.95
        "mAP50": float(stats[1]),      # AP @ IoU=0.50
        "mAP75": float(stats[2]),      # AP @ IoU=0.75
        "mAP_small": float(stats[3]),  # AP for small objects
        "mAP_medium": float(stats[4]), # AP for medium objects
        "mAP_large": float(stats[5]),  # AP for large objects
        "AR_1": float(stats[6]),       # AR given 1 det per image
        "AR_10": float(stats[7]),      # AR given 10 dets per image
        "AR_100": float(stats[8]),     # AR given 100 dets per image
        "AR_small": float(stats[9]),
        "AR_medium": float(stats[10]),
        "AR_large": float(stats[11]),
    }

    # Per-class AP
    per_class_ap = {}
    cat_ids = coco_gt.getCatIds()
    cat_names = {c["id"]: c["name"] for c in coco_gt.loadCats(cat_ids)}

    for idx, cat_id in enumerate(cat_ids):
        # precision has shape [T, R, K, A, M]
        # T=10 IoU thresholds, R=101 recall thresholds, K=num_cats, A=4 area ranges, M=3 maxDets
        precisions = coco_eval.eval["precision"]
        # AP at IoU=0.50:0.95, area=all, maxDets=100
        ap_all = precisions[:, :, idx, 0, 2]  # [10, 101]
        valid = ap_all[ap_all > -1]
        if len(valid) > 0:
            class_ap = float(np.mean(valid))
        else:
            class_ap = 0.0

        # AP at IoU=0.50 only
        ap50 = precisions[0, :, idx, 0, 2]
        valid50 = ap50[ap50 > -1]
        class_ap50 = float(np.mean(valid50)) if len(valid50) > 0 else 0.0

        cat_name = cat_names.get(cat_id, f"cat_{cat_id}")
        # Count GT annotations for this class
        ann_ids = coco_gt.getAnnIds(catIds=[cat_id])
        n_gt = len(ann_ids)

        if n_gt >= cfg.min_class_samples:
            per_class_ap[cat_name] = {
                "ap50_95": round(class_ap, 4),
                "ap50": round(class_ap50, 4),
                "n_gt": n_gt,
            }

    metrics["per_class_ap"] = per_class_ap

    # Cleanup temp file
    os.remove(results_path)

    return metrics


# ──────────────────────────────────────────────────────────────────────────────
# ECE (Expected Calibration Error)
# ──────────────────────────────────────────────────────────────────────────────
def compute_ece(
    raw_preds: List[Dict],
    coco_gt,
    cfg: EvalConfig,
) -> Tuple[float, List[Dict]]:
    """
    Compute Expected Calibration Error.
    
    For each prediction, determine if it's a true positive (IoU > 0.5 with GT of same class).
    Bin predictions by confidence and compare average confidence vs. actual accuracy.
    
    Returns:
        ece: Expected Calibration Error
        bin_data: per-bin statistics for plotting
    """
    all_confs = []
    all_correct = []

    for img_data in raw_preds:
        img_id = img_data["image_id"]
        preds = img_data["predictions"]
        if not preds:
            continue

        # Get GT boxes for this image
        ann_ids = coco_gt.getAnnIds(imgIds=img_id)
        anns = coco_gt.loadAnns(ann_ids)

        gt_boxes = []
        for ann in anns:
            if ann.get("iscrowd", 0):
                continue
            x, y, w, h = ann["bbox"]
            gt_boxes.append({
                "bbox": [x, y, x + w, y + h],
                "cat_id": ann["category_id"],
                "matched": False,
            })

        # Match predictions to GT (greedy, highest confidence first)
        sorted_preds = sorted(preds, key=lambda p: p["confidence"], reverse=True)

        for pred in sorted_preds:
            conf = pred["confidence"]
            pred_cat = pred["coco_cat_id"]
            px1, py1, px2, py2 = pred["bbox_xyxy"]

            best_iou = 0.0
            best_gt_idx = -1

            for gi, gt in enumerate(gt_boxes):
                if gt["matched"] or gt["cat_id"] != pred_cat:
                    continue
                gx1, gy1, gx2, gy2 = gt["bbox"]
                # IoU
                ix1 = max(px1, gx1)
                iy1 = max(py1, gy1)
                ix2 = min(px2, gx2)
                iy2 = min(py2, gy2)
                inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
                area_p = (px2 - px1) * (py2 - py1)
                area_g = (gx2 - gx1) * (gy2 - gy1)
                union = area_p + area_g - inter
                iou = inter / union if union > 0 else 0

                if iou > best_iou:
                    best_iou = iou
                    best_gt_idx = gi

            is_tp = best_iou >= 0.5 and best_gt_idx >= 0
            if is_tp:
                gt_boxes[best_gt_idx]["matched"] = True

            all_confs.append(conf)
            all_correct.append(1.0 if is_tp else 0.0)

    if not all_confs:
        return 0.0, []

    confs = np.array(all_confs)
    corrects = np.array(all_correct)

    # Bin
    n_bins = cfg.ece_bins
    bin_boundaries = np.linspace(0, 1, n_bins + 1)
    ece = 0.0
    bin_data = []

    for i in range(n_bins):
        lo, hi = bin_boundaries[i], bin_boundaries[i + 1]
        mask = (confs > lo) & (confs <= hi)
        n = mask.sum()
        if n == 0:
            bin_data.append({"bin_lo": lo, "bin_hi": hi, "count": 0, "avg_conf": 0, "accuracy": 0})
            continue
        avg_conf = confs[mask].mean()
        accuracy = corrects[mask].mean()
        ece += (n / len(confs)) * abs(accuracy - avg_conf)
        bin_data.append({
            "bin_lo": float(lo),
            "bin_hi": float(hi),
            "count": int(n),
            "avg_conf": float(avg_conf),
            "accuracy": float(accuracy),
        })

    return float(ece), bin_data


# ──────────────────────────────────────────────────────────────────────────────
# Confusion Matrix
# ──────────────────────────────────────────────────────────────────────────────
def compute_confusion_matrix(
    raw_preds: List[Dict],
    coco_gt,
    n_classes: int = 80,
    iou_thresh: float = 0.5,
    conf_thresh: float = 0.25,
) -> np.ndarray:
    """
    Build confusion matrix: rows = true class, cols = predicted class.
    Last row/col = background (FP / FN).
    Shape: (n_classes+1, n_classes+1)
    """
    matrix = np.zeros((n_classes + 1, n_classes + 1), dtype=np.int64)

    for img_data in raw_preds:
        img_id = img_data["image_id"]
        preds = [p for p in img_data["predictions"] if p["confidence"] >= conf_thresh]

        ann_ids = coco_gt.getAnnIds(imgIds=img_id)
        anns = coco_gt.loadAnns(ann_ids)

        gt_boxes = []
        for ann in anns:
            if ann.get("iscrowd", 0):
                continue
            x, y, w, h = ann["bbox"]
            yolo_cls = COCO_CAT_TO_YOLO.get(ann["category_id"], -1)
            if yolo_cls < 0:
                continue
            gt_boxes.append({
                "bbox": [x, y, x + w, y + h],
                "cls": yolo_cls,
                "matched": False,
            })

        # Match preds to GT
        sorted_preds = sorted(preds, key=lambda p: p["confidence"], reverse=True)
        for pred in sorted_preds:
            pred_cls = pred["cls_id"]
            px1, py1, px2, py2 = pred["bbox_xyxy"]

            best_iou = 0.0
            best_gt_idx = -1
            for gi, gt in enumerate(gt_boxes):
                if gt["matched"]:
                    continue
                gx1, gy1, gx2, gy2 = gt["bbox"]
                ix1 = max(px1, gx1)
                iy1 = max(py1, gy1)
                ix2 = min(px2, gx2)
                iy2 = min(py2, gy2)
                inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
                area_p = (px2 - px1) * (py2 - py1)
                area_g = (gx2 - gx1) * (gy2 - gy1)
                union = area_p + area_g - inter
                iou = inter / union if union > 0 else 0
                if iou > best_iou:
                    best_iou = iou
                    best_gt_idx = gi

            if best_iou >= iou_thresh and best_gt_idx >= 0:
                gt_cls = gt_boxes[best_gt_idx]["cls"]
                gt_boxes[best_gt_idx]["matched"] = True
                matrix[gt_cls, pred_cls] += 1  # TP or misclassification
            else:
                # False positive: background → predicted class
                matrix[n_classes, pred_cls] += 1

        # Unmatched GT = false negatives
        for gt in gt_boxes:
            if not gt["matched"]:
                matrix[gt["cls"], n_classes] += 1  # FN

    return matrix


# ──────────────────────────────────────────────────────────────────────────────
# Latency & system metrics
# ──────────────────────────────────────────────────────────────────────────────
def compute_latency_stats(latencies: List[float]) -> Dict:
    if not latencies:
        return {}
    arr = np.array(latencies)
    return {
        "n_images": len(arr),
        "mean_ms": float(np.mean(arr)),
        "median_ms": float(np.median(arr)),
        "p95_ms": float(np.percentile(arr, 95)),
        "p99_ms": float(np.percentile(arr, 99)),
        "min_ms": float(np.min(arr)),
        "max_ms": float(np.max(arr)),
        "fps": float(1000.0 / np.mean(arr)) if np.mean(arr) > 0 else 0,
        "total_seconds": float(np.sum(arr) / 1000),
    }


def get_system_info() -> Dict:
    info = {
        "device": get_device(),
        "cpu_count": os.cpu_count(),
    }
    if psutil:
        mem = psutil.virtual_memory()
        info["ram_total_gb"] = round(mem.total / (1024**3), 1)
        info["ram_available_gb"] = round(mem.available / (1024**3), 1)
    if torch:
        info["torch_version"] = torch.__version__
        if torch.cuda.is_available():
            info["gpu_name"] = torch.cuda.get_device_name(0)
            info["gpu_memory_total_gb"] = round(torch.cuda.get_device_properties(0).total_mem / (1024**3), 1)
        elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            info["gpu_name"] = "Apple MPS"
    return info


# ──────────────────────────────────────────────────────────────────────────────
# Visualization
# ──────────────────────────────────────────────────────────────────────────────
def plot_confusion_matrix(matrix: np.ndarray, class_names: List[str], output_dir: str):
    """Save confusion matrix heatmap (top-N most active classes only)."""
    if not matplotlib:
        return

    # Find classes with any activity
    row_sums = matrix[:-1, :].sum(axis=1)  # exclude background row for selection
    col_sums = matrix[:, :-1].sum(axis=0)
    active_classes = np.where((row_sums + col_sums) > 0)[0]

    if len(active_classes) == 0:
        print("No detections in confusion matrix, skipping plot.")
        return

    # Limit to top 25 most active classes for readability
    activity = row_sums[active_classes] + col_sums[active_classes]
    top_n = min(25, len(active_classes))
    top_indices = active_classes[np.argsort(-activity)][:top_n]

    # Include background class
    indices = np.append(top_indices, matrix.shape[0] - 1)
    sub_matrix = matrix[np.ix_(indices, indices)]
    labels = [class_names[i] if i < len(class_names) else "background" for i in indices]

    fig, ax = plt.subplots(figsize=(max(10, top_n * 0.6), max(8, top_n * 0.5)))
    if seaborn:
        seaborn.heatmap(sub_matrix, annot=True, fmt="d", cmap="Blues",
                        xticklabels=labels, yticklabels=labels, ax=ax)
    else:
        ax.imshow(sub_matrix, cmap="Blues")
        for i in range(len(labels)):
            for j in range(len(labels)):
                ax.text(j, i, str(sub_matrix[i, j]), ha="center", va="center", fontsize=7)
        ax.set_xticks(range(len(labels)))
        ax.set_yticks(range(len(labels)))
        ax.set_xticklabels(labels, rotation=45, ha="right", fontsize=7)
        ax.set_yticklabels(labels, fontsize=7)

    ax.set_xlabel("Predicted")
    ax.set_ylabel("True")
    ax.set_title("Confusion Matrix (Top Active Classes)")
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "confusion_matrix.png"), dpi=150)
    plt.close()
    print(f"  Saved confusion_matrix.png")


def plot_per_class_ap(per_class_ap: Dict, output_dir: str):
    """Bar chart of per-class AP@50:95."""
    if not matplotlib or not per_class_ap:
        return

    # Sort by AP descending
    sorted_items = sorted(per_class_ap.items(), key=lambda x: x[1]["ap50_95"], reverse=True)
    names = [k for k, _ in sorted_items]
    aps = [v["ap50_95"] for _, v in sorted_items]
    counts = [v["n_gt"] for _, v in sorted_items]

    # Limit to top 40 for readability
    n = min(40, len(names))
    names, aps, counts = names[:n], aps[:n], counts[:n]

    fig, ax = plt.subplots(figsize=(12, max(6, n * 0.3)))
    colors = plt.cm.viridis(np.linspace(0.2, 0.8, len(names)))
    bars = ax.barh(range(len(names)), aps, color=colors)
    ax.set_yticks(range(len(names)))
    ax.set_yticklabels([f"{n} (n={c})" for n, c in zip(names, counts)], fontsize=8)
    ax.set_xlabel("AP@50:95")
    ax.set_title("Per-Class Average Precision")
    ax.set_xlim(0, 1)
    ax.invert_yaxis()

    # Add value labels
    for bar, val in zip(bars, aps):
        ax.text(bar.get_width() + 0.01, bar.get_y() + bar.get_height() / 2,
                f"{val:.3f}", va="center", fontsize=7)

    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "per_class_ap.png"), dpi=150)
    plt.close()
    print(f"  Saved per_class_ap.png")


def plot_calibration(bin_data: List[Dict], ece: float, output_dir: str):
    """Reliability diagram + ECE."""
    if not matplotlib or not bin_data:
        return

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))

    # Reliability diagram
    bin_centers = [(b["bin_lo"] + b["bin_hi"]) / 2 for b in bin_data if b["count"] > 0]
    accuracies = [b["accuracy"] for b in bin_data if b["count"] > 0]
    avg_confs = [b["avg_conf"] for b in bin_data if b["count"] > 0]
    counts = [b["count"] for b in bin_data if b["count"] > 0]

    ax1.bar(bin_centers, accuracies, width=1 / len(bin_data) * 0.8, alpha=0.7, label="Accuracy")
    ax1.plot([0, 1], [0, 1], "r--", label="Perfect calibration")
    ax1.scatter(avg_confs, accuracies, c="red", s=20, zorder=5)
    ax1.set_xlabel("Mean Predicted Confidence")
    ax1.set_ylabel("Fraction of True Positives")
    ax1.set_title(f"Reliability Diagram (ECE={ece:.4f})")
    ax1.legend()
    ax1.set_xlim(0, 1)
    ax1.set_ylim(0, 1)

    # Sample count per bin
    ax2.bar(bin_centers, counts, width=1 / len(bin_data) * 0.8, alpha=0.7, color="green")
    ax2.set_xlabel("Confidence")
    ax2.set_ylabel("Sample Count")
    ax2.set_title("Predictions per Confidence Bin")

    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "calibration.png"), dpi=150)
    plt.close()
    print(f"  Saved calibration.png")


def plot_latency_histogram(latencies: List[float], output_dir: str):
    """Latency distribution histogram."""
    if not matplotlib or not latencies:
        return

    fig, ax = plt.subplots(figsize=(8, 5))
    ax.hist(latencies, bins=50, alpha=0.7, color="steelblue", edgecolor="black")
    mean_lat = np.mean(latencies)
    p95 = np.percentile(latencies, 95)
    ax.axvline(mean_lat, color="red", linestyle="--", label=f"Mean: {mean_lat:.1f}ms")
    ax.axvline(p95, color="orange", linestyle="--", label=f"P95: {p95:.1f}ms")
    ax.set_xlabel("Latency (ms)")
    ax.set_ylabel("Count")
    ax.set_title("Inference Latency Distribution")
    ax.legend()
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "latency_histogram.png"), dpi=150)
    plt.close()
    print(f"  Saved latency_histogram.png")


# ──────────────────────────────────────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Evaluate YOLO detection on COCO-format dataset")
    parser.add_argument("--dataset-root", required=True, help="Path to images directory")
    parser.add_argument("--annotation-file", required=True, help="Path to COCO annotation JSON")
    parser.add_argument("--model", default="yolo11l", help="Model name (yolo11n/s/m/l/x)")
    parser.add_argument("--custom-model", default="", help="Path to custom .pt model")
    parser.add_argument("--confidence", type=float, default=0.001,
                        help="Confidence threshold (use 0.001 for mAP eval, higher for operational)")
    parser.add_argument("--iou-threshold", type=float, default=0.45, help="NMS IoU threshold")
    parser.add_argument("--image-size", type=int, default=640, help="Inference resolution")
    parser.add_argument("--max-images", type=int, default=0, help="Limit images (0=all)")
    parser.add_argument("--batch-size", type=int, default=1, help="Batch size")
    parser.add_argument("--use-tta", action="store_true", help="Enable test-time augmentation")
    parser.add_argument("--output-dir", default=str(REPORTS_DIR), help="Output directory")
    parser.add_argument("--quiet", action="store_true", help="Suppress progress output")
    args = parser.parse_args()

    check_deps()

    # Build config
    cfg = EvalConfig(
        dataset_root=args.dataset_root,
        annotation_file=args.annotation_file,
        model_name=args.model,
        custom_model_path=args.custom_model,
        confidence_threshold=args.confidence,
        iou_threshold=args.iou_threshold,
        image_size=args.image_size,
        max_images=args.max_images,
        batch_size=args.batch_size,
        use_tta=args.use_tta,
        output_dir=args.output_dir,
        verbose=not args.quiet,
    )

    print("=" * 70)
    print("VisionAI Image Evaluation")
    print("=" * 70)
    print(f"  Model:        {cfg.custom_model_path or cfg.model_name}")
    print(f"  Dataset:      {cfg.dataset_root}")
    print(f"  Annotations:  {cfg.annotation_file}")
    print(f"  Confidence:   {cfg.confidence_threshold}")
    print(f"  IoU (NMS):    {cfg.iou_threshold}")
    print(f"  Image Size:   {cfg.image_size}")
    print(f"  TTA:          {cfg.use_tta}")
    print(f"  Max Images:   {cfg.max_images or 'all'}")
    print(f"  Device:       {get_device()}")
    print(f"  Output:       {cfg.output_dir}")
    print("=" * 70)

    # Save config
    cfg.save()

    # Load model
    model = load_model(cfg)

    # Load GT
    print("\nLoading annotations...")
    coco_gt = COCO(cfg.annotation_file)
    n_images = len(cfg.image_ids or coco_gt.getImgIds())
    if cfg.max_images > 0:
        n_images = min(n_images, cfg.max_images)
    n_classes_gt = len(coco_gt.getCatIds())
    print(f"  Images: {n_images}, GT classes: {n_classes_gt}")

    # GPU memory tracking
    gpu_mem_before = 0
    if torch and torch.cuda.is_available():
        torch.cuda.reset_peak_memory_stats()
        gpu_mem_before = torch.cuda.memory_allocated() / (1024**3)

    # Run inference
    print(f"\nRunning inference on {n_images} images...")
    t_start = time.time()
    coco_results, latencies, raw_preds = run_inference(model, coco_gt, cfg)
    t_total = time.time() - t_start
    print(f"  Inference complete: {len(coco_results)} detections in {t_total:.1f}s")

    # GPU memory
    gpu_peak = 0
    if torch and torch.cuda.is_available():
        gpu_peak = torch.cuda.max_memory_allocated() / (1024**3)

    # ── Compute metrics ──────────────────────────────────────────────────────
    print("\nComputing COCO metrics (mAP)...")
    coco_metrics = compute_coco_metrics(coco_gt, coco_results, cfg)

    print("\nComputing calibration (ECE)...")
    ece, ece_bins = compute_ece(raw_preds, coco_gt, cfg)

    print("Computing confusion matrix...")
    conf_matrix = compute_confusion_matrix(raw_preds, coco_gt, conf_thresh=0.25)

    latency_stats = compute_latency_stats(latencies)
    system_info = get_system_info()

    # ── Assemble report ──────────────────────────────────────────────────────
    report = {
        "eval_timestamp": datetime.utcnow().isoformat(),
        "config": cfg.to_dict(),
        "system": system_info,
        "dataset": {
            "root": cfg.dataset_root,
            "annotation_file": cfg.annotation_file,
            "n_images_evaluated": n_images,
            "n_gt_classes": n_classes_gt,
        },
        "model": {
            "name": cfg.custom_model_path or cfg.model_name,
            "image_size": cfg.image_size,
            "confidence_threshold": cfg.confidence_threshold,
            "iou_threshold": cfg.iou_threshold,
            "use_tta": cfg.use_tta,
        },
        "metrics": {
            "mAP50_95": coco_metrics["mAP50_95"],
            "mAP50": coco_metrics["mAP50"],
            "mAP75": coco_metrics.get("mAP75", 0),
            "mAP_small": coco_metrics.get("mAP_small", 0),
            "mAP_medium": coco_metrics.get("mAP_medium", 0),
            "mAP_large": coco_metrics.get("mAP_large", 0),
            "AR_100": coco_metrics.get("AR_100", 0),
            "ece": ece,
            "total_predictions": len(coco_results),
        },
        "per_class_ap": coco_metrics.get("per_class_ap", {}),
        "calibration": {
            "ece": ece,
            "bins": ece_bins,
        },
        "latency": latency_stats,
        "gpu": {
            "peak_memory_gb": round(gpu_peak, 2) if gpu_peak else "N/A",
        },
    }

    # Save metrics JSON
    metrics_path = os.path.join(cfg.output_dir, "baseline_metrics.json")
    with open(metrics_path, "w") as f:
        json.dump(report, f, indent=2, default=str)
    print(f"\nSaved: {metrics_path}")

    # Save predictions
    if cfg.save_predictions:
        pred_path = os.path.join(cfg.output_dir, "predictions.json")
        with open(pred_path, "w") as f:
            json.dump(raw_preds, f, indent=2, default=str)
        print(f"Saved: {pred_path}")

    # ── Plots ────────────────────────────────────────────────────────────────
    print("\nGenerating plots...")
    if cfg.save_confusion_matrix:
        plot_confusion_matrix(conf_matrix, COCO_CLASSES, cfg.output_dir)
    plot_per_class_ap(coco_metrics.get("per_class_ap", {}), cfg.output_dir)
    if cfg.save_calibration_plot:
        plot_calibration(ece_bins, ece, cfg.output_dir)
    plot_latency_histogram(latencies, cfg.output_dir)

    # ── Summary ──────────────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("EVALUATION SUMMARY")
    print("=" * 70)
    print(f"  Model:           {cfg.custom_model_path or cfg.model_name}")
    print(f"  Images:          {n_images}")
    print(f"  Predictions:     {len(coco_results)}")
    print(f"  mAP@50:          {coco_metrics['mAP50']:.4f}")
    print(f"  mAP@50:95:       {coco_metrics['mAP50_95']:.4f}")
    print(f"  mAP@75:          {coco_metrics.get('mAP75', 0):.4f}")
    print(f"  mAP (small):     {coco_metrics.get('mAP_small', 0):.4f}")
    print(f"  mAP (medium):    {coco_metrics.get('mAP_medium', 0):.4f}")
    print(f"  mAP (large):     {coco_metrics.get('mAP_large', 0):.4f}")
    print(f"  AR@100:          {coco_metrics.get('AR_100', 0):.4f}")
    print(f"  ECE:             {ece:.4f}")
    print(f"  Latency (mean):  {latency_stats.get('mean_ms', 0):.1f}ms")
    print(f"  Latency (p95):   {latency_stats.get('p95_ms', 0):.1f}ms")
    print(f"  FPS:             {latency_stats.get('fps', 0):.1f}")
    if gpu_peak:
        print(f"  GPU Mem Peak:    {gpu_peak:.2f} GB")
    print(f"  Device:          {get_device()}")
    print("=" * 70)
    print(f"\nAll outputs saved to: {cfg.output_dir}")

    return report


if __name__ == "__main__":
    main()
