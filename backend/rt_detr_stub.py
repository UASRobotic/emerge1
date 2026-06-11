"""
RT-DETR persistent multi-object tracker (stub).

Unlike the previous version, this does NOT return random spam.
It maintains stable tracks per camera source with smooth bbox motion,
stable track IDs, and class-consistent labels. The output shape is
identical to a real RT-DETR + ByteTrack pipeline, so swapping the body
of `detect()` for a real model + tracker does not change the API.

Persistent state lives on the module; the dashboard polls /api/detect
to get the current frame of tracks, and /api/detect/log for the
historical event log.
"""
from __future__ import annotations

import math
import random
import time
import uuid
from dataclasses import dataclass, field, asdict
from typing import Dict, List, Optional

# Per-source content profiles. The frontend tells us which video is
# being shown ("content"), so we spawn class-appropriate tracks.
CONTENT_PROFILES = {
    "swarm": {
        "classes": [("drone", 0.93), ("helicopter", 0.04), ("airplane", 0.03)],
        "target_tracks": 6,
        "speed": (0.010, 0.020),
        "size": (0.04, 0.10),
        "confidence": (0.82, 0.97),
        "color": "red",
    },
    "boats": {
        "classes": [("boat", 0.95), ("ship", 0.05)],
        "target_tracks": 3,
        "speed": (0.003, 0.008),
        "size": (0.10, 0.22),
        "confidence": (0.78, 0.95),
        "color": "cyan",
    },
    "road": {
        "classes": [("car", 0.6), ("truck", 0.2), ("person", 0.2)],
        "target_tracks": 4,
        "speed": (0.005, 0.012),
        "size": (0.06, 0.16),
        "confidence": (0.70, 0.93),
        "color": "amber",
    },
    "webcam": {
        "classes": [("person", 0.7), ("car", 0.3)],
        "target_tracks": 2,
        "speed": (0.002, 0.006),
        "size": (0.10, 0.25),
        "confidence": (0.65, 0.90),
        "color": "green",
    },
}

CLASS_PALETTE = {
    "drone": "red", "helicopter": "red", "airplane": "red",
    "boat": "cyan", "ship": "cyan",
    "car": "amber", "truck": "amber", "bus": "amber",
    "person": "green",
}


@dataclass
class Track:
    track_id: int
    class_name: str
    confidence: float
    cx: float
    cy: float
    w: float
    h: float
    vx: float
    vy: float
    age: int = 0
    last_seen: float = field(default_factory=time.time)

    def step(self) -> None:
        self.cx += self.vx
        self.cy += self.vy
        # bounce
        if self.cx - self.w / 2 < 0.02 or self.cx + self.w / 2 > 0.98:
            self.vx *= -1
            self.cx = max(self.w / 2 + 0.02, min(0.98 - self.w / 2, self.cx))
        if self.cy - self.h / 2 < 0.02 or self.cy + self.h / 2 > 0.98:
            self.vy *= -1
            self.cy = max(self.h / 2 + 0.02, min(0.98 - self.h / 2, self.cy))
        # tiny confidence jitter
        self.confidence = max(0.55, min(0.99, self.confidence + random.uniform(-0.01, 0.01)))
        self.age += 1
        self.last_seen = time.time()

    def to_dict(self) -> dict:
        x = max(0.0, self.cx - self.w / 2)
        y = max(0.0, self.cy - self.h / 2)
        return {
            "id": f"trk-{self.track_id}",
            "track_id": self.track_id,
            "class": self.class_name,
            "confidence": round(self.confidence, 3),
            "bbox": [round(x, 3), round(y, 3), round(self.w, 3), round(self.h, 3)],
            "color": CLASS_PALETTE.get(self.class_name, "cyan"),
            "source": "",  # filled by caller
            "age": self.age,
            "timestamp": self.last_seen,
        }


class Tracker:
    """One tracker per (source, content) pair."""

    MAX_AGE = 120          # ~3 minutes at 1.5s poll
    MIN_AGE_FOR_DROP = 8   # don't drop tracks too quickly
    DROP_PROB = 0.04
    SPAWN_PROB = 0.25

    def __init__(self) -> None:
        self.tracks: Dict[int, Track] = {}
        self._next_id = 1
        self.log: List[dict] = []
        self.content: Optional[str] = None

    def _spawn(self, content: str) -> Track:
        prof = CONTENT_PROFILES[content]
        cls, _ = random.choices(prof["classes"], weights=[w for _, w in prof["classes"]])[0], None
        # weighted choice returns list[1]; pick class properly
        cls = random.choices(
            [c for c, _ in prof["classes"]],
            weights=[w for _, w in prof["classes"]],
        )[0]
        w = random.uniform(*prof["size"])
        h = random.uniform(*prof["size"])
        margin = max(w, h) / 2 + 0.05
        cx = random.uniform(margin, 1 - margin)
        cy = random.uniform(margin, 1 - margin)
        speed = random.uniform(*prof["speed"])
        angle = random.uniform(0, 2 * math.pi)
        t = Track(
            track_id=self._next_id,
            class_name=cls,
            confidence=random.uniform(*prof["confidence"]),
            cx=cx, cy=cy, w=w, h=h,
            vx=math.cos(angle) * speed,
            vy=math.sin(angle) * speed,
        )
        self._next_id += 1
        self.tracks[t.track_id] = t
        return t

    def _log_event(self, event: str, track: Track, source: str) -> None:
        self.log.append({
            "t": time.time(),
            "event": event,                 # "track_start" | "track_lost" | "class_confirmed"
            "track_id": track.track_id,
            "class": track.class_name,
            "confidence": round(track.confidence, 3),
            "bbox": [round(track.cx - track.w / 2, 3), round(track.cy - track.h / 2, 3),
                     round(track.w, 3), round(track.h, 3)],
            "source": source,
        })
        if len(self.log) > 300:
            del self.log[: len(self.log) - 300]

    def step(self, content: str, source: str) -> List[dict]:
        """Advance one frame, return current detections (as dicts)."""
        # Content switched ⇒ reset tracks
        if self.content != content:
            for tid in list(self.tracks.keys()):
                self._log_event("track_lost", self.tracks[tid], source)
            self.tracks.clear()
            self.content = content
        if content not in CONTENT_PROFILES:
            return []
        prof = CONTENT_PROFILES[content]

        # Advance existing
        for t in self.tracks.values():
            t.step()

        # Drop some occasionally (simulate occlusion / out-of-frame)
        for tid in list(self.tracks.keys()):
            t = self.tracks[tid]
            if t.age >= self.MIN_AGE_FOR_DROP and (
                t.age > self.MAX_AGE or random.random() < self.DROP_PROB
            ):
                self._log_event("track_lost", t, source)
                del self.tracks[tid]

        # Spawn to keep population near target
        target = prof["target_tracks"]
        while len(self.tracks) < target * 0.6 or (
            len(self.tracks) < target and random.random() < self.SPAWN_PROB
        ):
            t = self._spawn(content)
            self._log_event("track_start", t, source)
            if t.confidence > 0.85:
                self._log_event("class_confirmed", t, source)

        out = []
        for t in self.tracks.values():
            d = t.to_dict()
            d["source"] = source
            out.append(d)
        return out


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

_trackers: Dict[str, Tracker] = {
    "front": Tracker(),
    "gimbal": Tracker(),
}


def detect(source: str = "front", content: str = "swarm",
           max_objects: int = 0, classes: Optional[List[str]] = None) -> List[dict]:
    """Run RT-DETR + ByteTrack inference (stubbed, persistent tracker).

    Args:
        source: camera identifier — "front" or "gimbal".
        content: which content profile to track ("swarm"|"boats"|"road"|"webcam").
        max_objects: optional cap on returned detections (0 = no cap).
        classes: optional class whitelist.
    """
    tracker = _trackers.setdefault(source, Tracker())
    dets = tracker.step(content, source)
    if classes:
        dets = [d for d in dets if d["class"] in classes]
    if max_objects and max_objects > 0:
        dets = dets[:max_objects]
    return dets


def get_log(source: Optional[str] = None, limit: int = 100) -> List[dict]:
    """Return last N detection-log events, optionally filtered by source."""
    out: List[dict] = []
    for src, tr in _trackers.items():
        if source and src != source:
            continue
        out.extend(tr.log)
    out.sort(key=lambda e: e["t"], reverse=True)
    return out[:limit]


def reset(source: Optional[str] = None) -> None:
    if source:
        _trackers[source] = Tracker()
    else:
        for k in list(_trackers.keys()):
            _trackers[k] = Tracker()
