"""
RT-DETR Detection Stub
----------------------
This module exposes a `detect()` function with the same signature you would
use against a real RT-DETR (Real-Time DEtection TRansformer) model.

In stub mode it returns synthetic detections for cars, planes and boats so
the UI can render bounding boxes.

To plug in the real RT-DETR model (https://github.com/lyuwenyu/RT-DETR):

    pip install torch torchvision onnxruntime-gpu
    git clone https://github.com/lyuwenyu/RT-DETR && cd RT-DETR/rtdetr_pytorch
    # download weights, e.g. rtdetr_r50vd_6x_coco.pth
    # then:

    from rtdetr_pytorch.tools.infer import build_model, draw
    model = build_model("configs/rtdetr/rtdetr_r50vd_6x_coco.yml",
                        weights="rtdetr_r50vd_6x_coco.pth", device="cuda:0")

    def detect(frame_bgr):
        outputs = model(frame_bgr)
        return [{"class": c, "confidence": float(s), "bbox": b.tolist()}
                for c, s, b in outputs]
"""
from __future__ import annotations

import random
import time
import uuid
from typing import List, Optional

# Subset of COCO classes relevant for VTOL surveillance
CLASSES = ["car", "truck", "boat", "airplane", "helicopter", "person", "bus"]
TACTICAL_PALETTE = {
    "car": "amber",
    "truck": "amber",
    "bus": "amber",
    "boat": "cyan",
    "airplane": "red",
    "helicopter": "red",
    "person": "green",
}


def _random_detection(source: str) -> dict:
    cls = random.choices(
        CLASSES,
        weights=[5, 2, 3, 2, 1, 4, 1],
        k=1,
    )[0]
    # bbox normalized 0..1 (x, y, w, h)
    w = random.uniform(0.06, 0.22)
    h = random.uniform(0.06, 0.22)
    x = random.uniform(0.05, 0.95 - w)
    y = random.uniform(0.05, 0.95 - h)
    return {
        "id": str(uuid.uuid4())[:8],
        "class": cls,
        "confidence": round(random.uniform(0.62, 0.99), 3),
        "bbox": [round(x, 3), round(y, 3), round(w, 3), round(h, 3)],
        "color": TACTICAL_PALETTE[cls],
        "source": source,
        "track_id": random.randint(1000, 9999),
        "timestamp": time.time(),
    }


def detect(source: str = "front", max_objects: int = 4, classes: Optional[List[str]] = None) -> List[dict]:
    """Run RT-DETR inference (stubbed).

    Args:
        source: camera identifier — "front" or "gimbal".
        max_objects: maximum detections to return.
        classes: optional list of class names to filter on.
    """
    n = random.randint(1, max_objects)
    out = [_random_detection(source) for _ in range(n)]
    if classes:
        out = [d for d in out if d["class"] in classes]
    return out
