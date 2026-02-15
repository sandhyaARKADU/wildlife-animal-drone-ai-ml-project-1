"""
Evaluation Configuration
========================
Central config for all evaluation scripts. Defines dataset paths, model settings,
metric thresholds, and output paths.

Usage:
    from eval_config import EvalConfig
    cfg = EvalConfig()
    cfg = EvalConfig(dataset_root="/path/to/coco", model_name="yolo11x")
"""
import os
import json
import hashlib
from dataclasses import dataclass, field, asdict
from typing import List, Optional, Dict
from datetime import datetime
from pathlib import Path


# ──────────────────────────────────────────────────────────────────────────────
# Paths
# ──────────────────────────────────────────────────────────────────────────────
PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_ROOT = PROJECT_ROOT / "backend"
REPORTS_DIR = PROJECT_ROOT / "reports"
REPORTS_DIR.mkdir(exist_ok=True)


@dataclass
class EvalConfig:
    """Evaluation configuration with sane defaults for COCO-format datasets."""

    # ── Dataset ──────────────────────────────────────────────────────────────
    # Expects COCO-format: images/ + annotations in JSON
    dataset_root: str = ""
    # Path to COCO-format annotation JSON (instances_val2017.json etc.)
    annotation_file: str = ""
    # Optional: subset of image IDs to evaluate (empty = all)
    image_ids: Optional[List[int]] = None
    # Number of images to evaluate (0 = all). Useful for quick smoke tests.
    max_images: int = 0

    # ── Model ────────────────────────────────────────────────────────────────
    model_name: str = "yolo11l"
    custom_model_path: str = ""  # If set, overrides model_name
    # Inference settings (match detector.py defaults)
    confidence_threshold: float = 0.35  # medium sensitivity, general use_case
    iou_threshold: float = 0.45         # NMS IoU
    image_size: int = 640               # 0 = adaptive (as in detector.py)
    use_half: bool = False              # FP16 – auto-detect in script
    use_tta: bool = False               # Test-Time Augmentation
    max_det: int = 500
    agnostic_nms: bool = False
    batch_size: int = 1                 # >1 for throughput benchmarks

    # ── Metrics ──────────────────────────────────────────────────────────────
    iou_thresholds_map: List[float] = field(
        default_factory=lambda: [0.5 + 0.05 * i for i in range(10)]  # 0.50..0.95
    )
    # Confidence bins for Expected Calibration Error (ECE)
    ece_bins: int = 15
    # Per-class AP minimum samples to include in report
    min_class_samples: int = 1

    # ── Video-specific ───────────────────────────────────────────────────────
    frame_interval: float = 0.5     # seconds between sampled frames
    max_frames: int = 300           # per video
    dedup_threshold: float = 0.92   # perceptual hash similarity threshold
    tracker: str = "bytetrack"      # bytetrack | ocsort | botsort
    track_high_thresh: float = 0.5
    track_low_thresh: float = 0.1
    track_match_thresh: float = 0.8

    # ── Output ───────────────────────────────────────────────────────────────
    output_dir: str = str(REPORTS_DIR)
    save_predictions: bool = True   # dump per-image predictions JSON
    save_confusion_matrix: bool = True
    save_pr_curves: bool = True
    save_calibration_plot: bool = True
    verbose: bool = True

    # ── Reproducibility ──────────────────────────────────────────────────────
    seed: int = 42
    deterministic: bool = True

    def __post_init__(self):
        """Resolve paths and create output directory."""
        self.output_dir = str(Path(self.output_dir).resolve())
        os.makedirs(self.output_dir, exist_ok=True)

    # ── Serialization ────────────────────────────────────────────────────────
    def to_dict(self) -> Dict:
        d = asdict(self)
        d["_timestamp"] = datetime.utcnow().isoformat()
        d["_config_hash"] = self.config_hash()
        return d

    def save(self, path: str = None):
        path = path or os.path.join(self.output_dir, "eval_config.json")
        with open(path, "w") as f:
            json.dump(self.to_dict(), f, indent=2)
        return path

    @classmethod
    def load(cls, path: str) -> "EvalConfig":
        with open(path) as f:
            d = json.load(f)
        d.pop("_timestamp", None)
        d.pop("_config_hash", None)
        return cls(**d)

    def config_hash(self) -> str:
        """Deterministic hash of eval-relevant settings for cache busting."""
        key_fields = {
            "model_name": self.model_name,
            "custom_model_path": self.custom_model_path,
            "confidence_threshold": self.confidence_threshold,
            "iou_threshold": self.iou_threshold,
            "image_size": self.image_size,
            "use_tta": self.use_tta,
            "agnostic_nms": self.agnostic_nms,
        }
        return hashlib.md5(json.dumps(key_fields, sort_keys=True).encode()).hexdigest()[:12]


# ──────────────────────────────────────────────────────────────────────────────
# COCO class ↔ YOLO class ID mapping  (80 COCO classes)
# ──────────────────────────────────────────────────────────────────────────────
COCO_CLASSES = [
    'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck',
    'boat', 'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench',
    'bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra',
    'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
    'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
    'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
    'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
    'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
    'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
    'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
    'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
    'toothbrush'
]

# COCO category IDs are NOT 0-79. This maps YOLO class index → COCO category ID.
# Standard COCO val2017 mapping.
YOLO_TO_COCO_CAT = {
    0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8, 8: 9, 9: 10,
    10: 11, 11: 13, 12: 14, 13: 15, 14: 16, 15: 17, 16: 18, 17: 19,
    18: 20, 19: 21, 20: 22, 21: 23, 22: 24, 23: 25, 24: 27, 25: 28,
    26: 31, 27: 32, 28: 33, 29: 34, 30: 35, 31: 36, 32: 37, 33: 38,
    34: 39, 35: 40, 36: 41, 37: 42, 38: 43, 39: 44, 40: 46, 41: 47,
    42: 48, 43: 49, 44: 50, 45: 51, 46: 52, 47: 53, 48: 54, 49: 55,
    50: 56, 51: 57, 52: 58, 53: 59, 54: 60, 55: 61, 56: 62, 57: 63,
    58: 64, 59: 65, 60: 67, 61: 70, 62: 72, 63: 73, 64: 74, 65: 75,
    66: 76, 67: 77, 68: 78, 69: 79, 70: 80, 71: 81, 72: 82, 73: 84,
    74: 85, 75: 86, 76: 87, 77: 88, 78: 89, 79: 90,
}

COCO_CAT_TO_YOLO = {v: k for k, v in YOLO_TO_COCO_CAT.items()}


if __name__ == "__main__":
    cfg = EvalConfig()
    path = cfg.save()
    print(f"Default config saved to {path}")
    print(json.dumps(cfg.to_dict(), indent=2))
