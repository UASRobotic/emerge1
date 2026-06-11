"""
Real object detection on the user-provided video using YOLOv8n ONNX
(CPU). Acts as the in-pod RT-DETR substitute — same output shape, real
inference on real frames.

On backend startup we:
  1. download the user's video to /app/backend/models/boatSwarm.mp4
  2. decode it frame-by-frame with OpenCV
  3. run YOLOv8n every STRIDE frames
  4. assign persistent track IDs by greedy IoU matching
  5. cache the per-frame detections to JSON so subsequent boots are instant

The dashboard polls /api/detect/video?source=...&t=<seconds> to get the
detections for the timestamp currently displayed in the <video> element.
This makes the bboxes follow the actual objects, not random spam.
"""
from __future__ import annotations

import json
import logging
import os
import threading
import time
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
import onnxruntime as ort

logger = logging.getLogger("yolo")

ROOT = Path(__file__).parent
MODEL_PATH = ROOT / "models" / "yolov8n.onnx"
VIDEO_LOCAL = ROOT / "models" / "boatSwarm.mp4"
CACHE_PATH = ROOT / "models" / "boatSwarm_detections.json"

VIDEO_URL = (
    "https://customer-assets.emergentagent.com/"
    "job_vtol-mission-command/artifacts/1p0nsoyc_boatSwarm.mp4"
)

# COCO classes
COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train",
    "truck", "boat", "traffic light", "fire hydrant", "stop sign", "parking meter",
    "bench", "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear",
    "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase",
    "frisbee", "skis", "snowboard", "sports ball", "kite", "baseball bat",
    "baseball glove", "skateboard", "surfboard", "tennis racket", "bottle",
    "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
    "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut",
    "cake", "chair", "couch", "potted plant", "bed", "dining table", "toilet",
    "tv", "laptop", "mouse", "remote", "keyboard", "cell phone", "microwave",
    "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase", "scissors",
    "teddy bear", "hair drier", "toothbrush",
]

# Classes of operational interest for a VTOL surveillance dashboard
RELEVANT_CLASSES = {"boat", "airplane", "bird", "kite", "person", "car", "truck", "bus"}

# Re-label COCO outputs to dashboard-friendly classes
# (small UAVs are most often detected as bird/kite by COCO-trained nets)
CLASS_REMAP = {
    "bird": "drone",
    "kite": "drone",
}

STRIDE = 2          # process every N-th frame
CONF_THR = 0.30
IOU_THR = 0.45


# ---------------------------------------------------------------------------
# Detector
# ---------------------------------------------------------------------------

class VideoDetector:
    def __init__(self) -> None:
        self.session: Optional[ort.InferenceSession] = None
        self.input_name = "images"
        self.fps: float = 30.0
        self.frame_count: int = 0
        self.detections_by_frame: Dict[int, List[dict]] = {}
        self.processing = False
        self.progress = 0.0
        self.ready = False
        self.error: Optional[str] = None
        self._next_track_id = 1

    # ------------------------------------------------------------------
    def load(self) -> bool:
        if not MODEL_PATH.exists():
            self.error = f"model not found at {MODEL_PATH}"
            return False
        try:
            self.session = ort.InferenceSession(
                str(MODEL_PATH), providers=["CPUExecutionProvider"]
            )
            self.input_name = self.session.get_inputs()[0].name
            return True
        except Exception as e:
            self.error = f"onnx load failed: {e}"
            return False

    # ------------------------------------------------------------------
    @staticmethod
    def _download_video() -> bool:
        if VIDEO_LOCAL.exists() and VIDEO_LOCAL.stat().st_size > 1_000_000:
            return True
        try:
            VIDEO_LOCAL.parent.mkdir(parents=True, exist_ok=True)
            urllib.request.urlretrieve(VIDEO_URL, VIDEO_LOCAL)
            return True
        except Exception as e:
            logger.error(f"video download failed: {e}")
            return False

    # ------------------------------------------------------------------
    def _detect_frame(self, frame_bgr: np.ndarray) -> List[dict]:
        h0, w0 = frame_bgr.shape[:2]
        img = cv2.resize(frame_bgr, (640, 640))
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img = img.transpose(2, 0, 1).astype(np.float32) / 255.0
        img = img[None]

        out = self.session.run(None, {self.input_name: img})[0][0]  # (84, 8400)
        # YOLOv8 ONNX export emits xywh already normalized to [0,1] in this build.
        boxes = out[:4].T          # (8400, 4) xywh center, normalized
        scores_all = out[4:].T     # (8400, 80)
        conf = scores_all.max(axis=1)
        cls_idx = scores_all.argmax(axis=1)
        keep_mask = conf > CONF_THR
        if not keep_mask.any():
            return []
        boxes = boxes[keep_mask]
        conf = conf[keep_mask]
        cls_idx = cls_idx[keep_mask]

        # Convert xywh-center → xywh-corner, still normalized
        x = boxes[:, 0] - boxes[:, 2] / 2
        y = boxes[:, 1] - boxes[:, 3] / 2
        w = boxes[:, 2]
        h = boxes[:, 3]
        # Clamp
        x = np.clip(x, 0.0, 1.0)
        y = np.clip(y, 0.0, 1.0)
        # NMS in pixel space (cv2 expects int-like floats)
        xywh_px = np.stack([x * 1000, y * 1000, w * 1000, h * 1000], axis=1)

        # NMS
        keep = cv2.dnn.NMSBoxes(xywh_px.tolist(), conf.tolist(), CONF_THR, IOU_THR)
        if len(keep) == 0:
            return []
        keep = np.array(keep).flatten()

        results: List[dict] = []
        for i in keep:
            cls_name = COCO_CLASSES[int(cls_idx[i])]
            cls_name = CLASS_REMAP.get(cls_name, cls_name)
            if cls_name not in {"drone", "boat", "airplane", "person", "car", "truck", "bus", "helicopter"}:
                continue
            results.append({
                "class": cls_name,
                "confidence": round(float(conf[i]), 3),
                "bbox": [
                    round(float(x[i]), 4),
                    round(float(y[i]), 4),
                    round(float(w[i]), 4),
                    round(float(h[i]), 4),
                ],
            })
        return results

    # ------------------------------------------------------------------
    @staticmethod
    def _iou(a: List[float], b: List[float]) -> float:
        ax, ay, aw, ah = a
        bx, by, bw, bh = b
        ix1, iy1 = max(ax, bx), max(ay, by)
        ix2, iy2 = min(ax + aw, bx + bw), min(ay + ah, by + bh)
        iw, ih = max(0.0, ix2 - ix1), max(0.0, iy2 - iy1)
        inter = iw * ih
        union = aw * ah + bw * bh - inter
        return inter / union if union > 0 else 0.0

    def _assign_track_ids(self, frames: List[Tuple[int, List[dict]]]) -> None:
        """Greedy IoU matching across consecutive frames to assign stable track IDs."""
        prev: List[dict] = []
        for _, dets in frames:
            for d in dets:
                d["track_id"] = None
            # match to prev
            for d in dets:
                best_iou, best = 0.0, None
                for p in prev:
                    if p["class"] != d["class"]:
                        continue
                    iou = self._iou(d["bbox"], p["bbox"])
                    if iou > best_iou and iou > 0.3:
                        best_iou, best = iou, p
                if best is not None:
                    d["track_id"] = best["track_id"]
                    prev.remove(best)
            # assign new IDs to unmatched
            for d in dets:
                if d["track_id"] is None:
                    d["track_id"] = self._next_track_id
                    self._next_track_id += 1
            prev = list(dets)

    # ------------------------------------------------------------------
    def _process_video(self) -> None:
        if not VIDEO_LOCAL.exists():
            self.error = "video not found locally"
            return
        cap = cv2.VideoCapture(str(VIDEO_LOCAL))
        self.fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        self.frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        logger.info(f"processing video: {self.frame_count} frames @ {self.fps:.1f} fps")

        frames_with_dets: List[Tuple[int, List[dict]]] = []
        idx = 0
        t0 = time.time()
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            if idx % STRIDE == 0:
                try:
                    dets = self._detect_frame(frame)
                    frames_with_dets.append((idx, dets))
                except Exception as e:
                    logger.warning(f"frame {idx} detect failed: {e}")
            idx += 1
            if self.frame_count:
                self.progress = idx / self.frame_count
        cap.release()

        # Assign stable track IDs
        self._assign_track_ids(frames_with_dets)
        # store
        self.detections_by_frame = {fi: dets for fi, dets in frames_with_dets}
        logger.info(
            f"processed {len(frames_with_dets)} frames in {time.time()-t0:.1f}s — "
            f"{sum(len(d) for _, d in frames_with_dets)} detections"
        )

        # cache
        try:
            CACHE_PATH.write_text(json.dumps({
                "fps": self.fps,
                "frame_count": self.frame_count,
                "next_track_id": self._next_track_id,
                "detections": {str(k): v for k, v in self.detections_by_frame.items()},
            }))
        except Exception as e:
            logger.warning(f"cache save failed: {e}")
        self.ready = True

    def _load_cache(self) -> bool:
        if not CACHE_PATH.exists():
            return False
        try:
            data = json.loads(CACHE_PATH.read_text())
            self.fps = data["fps"]
            self.frame_count = data["frame_count"]
            self._next_track_id = data.get("next_track_id", 1)
            self.detections_by_frame = {int(k): v for k, v in data["detections"].items()}
            self.ready = True
            self.progress = 1.0
            logger.info(f"loaded cache: {len(self.detections_by_frame)} frames")
            return True
        except Exception as e:
            logger.warning(f"cache load failed: {e}")
            return False

    # ------------------------------------------------------------------
    def boot(self) -> None:
        """Synchronous-then-background boot: load model + cache, then process."""
        if not self.load():
            return
        if self._load_cache():
            return
        # spawn background processing
        self.processing = True
        if not self._download_video():
            self.error = "video download failed"
            self.processing = False
            return
        t = threading.Thread(target=self._do_process, daemon=True)
        t.start()

    def _do_process(self) -> None:
        try:
            self._process_video()
        finally:
            self.processing = False

    # ------------------------------------------------------------------
    def get_at(self, t_seconds: float) -> List[dict]:
        """Return detections nearest to the given timestamp."""
        if not self.ready or not self.detections_by_frame:
            return []
        target = int(t_seconds * self.fps)
        # binary-search nearest cached frame (frames are sparse, sorted)
        keys = list(self.detections_by_frame.keys())
        # since keys are produced in order, this is fine for typical sizes
        nearest = min(keys, key=lambda k: abs(k - target))
        dets = self.detections_by_frame[nearest]
        out = []
        for d in dets:
            out.append({
                "id": f"trk-{d['track_id']}",
                "track_id": d["track_id"],
                "class": d["class"],
                "confidence": d["confidence"],
                "bbox": d["bbox"],
                "frame": nearest,
                "t": nearest / self.fps,
            })
        return out

    def status(self) -> dict:
        return {
            "ready": self.ready,
            "processing": self.processing,
            "progress": round(self.progress, 3),
            "frame_count": self.frame_count,
            "fps": round(self.fps, 1),
            "indexed_frames": len(self.detections_by_frame),
            "error": self.error,
            "model": "YOLOv8n-ONNX (CPU)",
        }


detector = VideoDetector()


def boot_detector() -> None:
    detector.boot()
