"""
MAVLink / MAVROS Adapter Layer
-------------------------------
This module is the seam between the dashboard's REST/WebSocket API and the
real flight-stack running on the Pixhawk Cube + Jetson onboard companion.

In SIMULATED mode (default) it returns synthetic telemetry so the dashboard
is fully functional without any flight hardware.

In LIVE mode (set MAVLINK_MODE=live in backend/.env) it expects pymavlink or
a MAVROS bridge to be wired up. The interface stays identical, so the rest
of the application code does not change.

Usage:
    from mavlink_adapter import adapter
    drones = adapter.list_drones()
    adapter.send_command("V-01", "RTL")
"""
from __future__ import annotations

import math
import os
import random
import time
import uuid
from dataclasses import dataclass, field, asdict
from typing import Dict, List, Optional


# ---------------------------------------------------------------------------
# Domain types
# ---------------------------------------------------------------------------

@dataclass
class DroneState:
    id: str
    callsign: str
    lat: float
    lon: float
    alt: float            # meters AGL
    airspeed: float       # m/s
    groundspeed: float    # m/s
    heading: float        # deg
    pitch: float          # deg
    roll: float           # deg
    battery: float        # %
    battery_v: float      # volts
    satellites: int
    gps_fix: str          # "NO_FIX", "2D", "3D", "RTK"
    mode: str             # AUTO, GUIDED, LOITER, RTL, MANUAL, STABILIZE, QHOVER
    armed: bool
    rssi: int             # dBm
    link: int             # %
    status: str           # OK, WARN, CRIT


# ---------------------------------------------------------------------------
# Adapter
# ---------------------------------------------------------------------------

MODES = ["AUTO", "GUIDED", "LOITER", "RTL", "MANUAL", "STABILIZE", "QHOVER"]
HOME = (37.4275, -122.1697)  # Stanford-ish baseline


class MavlinkAdapter:
    """Single source of truth for fleet state.

    Replace the synthetic body of `list_drones` / `send_command` with real
    pymavlink calls when LIVE mode is wired up.
    """

    def __init__(self) -> None:
        self.mode: str = os.environ.get("MAVLINK_MODE", "sim")
        self._drones: Dict[str, DroneState] = {}
        self._seed_swarm()

    # ------------------------------------------------------------------
    # Seed / simulation
    # ------------------------------------------------------------------
    def _seed_swarm(self) -> None:
        callsigns = ["APOLLO", "BISHOP", "CIPHER", "DELTA", "ECHO", "FOXTROT"]
        for i, cs in enumerate(callsigns):
            angle = (i / len(callsigns)) * 2 * math.pi
            lat = HOME[0] + 0.004 * math.cos(angle)
            lon = HOME[1] + 0.004 * math.sin(angle)
            self._drones[f"V-{i+1:02d}"] = DroneState(
                id=f"V-{i+1:02d}",
                callsign=cs,
                lat=lat,
                lon=lon,
                alt=80 + i * 15,
                airspeed=16 + i,
                groundspeed=15 + i,
                heading=(45 * i) % 360,
                pitch=random.uniform(-3, 3),
                roll=random.uniform(-5, 5),
                battery=98 - i * 6,
                battery_v=24.0 - i * 0.4,
                satellites=14 - (i % 3),
                gps_fix="3D" if i != 2 else "RTK",
                mode=MODES[i % len(MODES)],
                armed=True,
                rssi=-60 - i * 2,
                link=98 - i * 3,
                status="OK" if i < 4 else ("WARN" if i == 4 else "CRIT"),
            )

    def _tick(self) -> None:
        """Advance the simulation by one tick (called on every read)."""
        if self.mode != "sim":
            return
        for d in self._drones.values():
            # gently move along heading
            speed_deg = d.groundspeed * 1e-6
            d.lat += speed_deg * math.cos(math.radians(d.heading))
            d.lon += speed_deg * math.sin(math.radians(d.heading))
            d.heading = (d.heading + random.uniform(-1.5, 1.5)) % 360
            d.alt += random.uniform(-0.4, 0.4)
            d.airspeed = max(0, d.airspeed + random.uniform(-0.3, 0.3))
            d.groundspeed = max(0, d.groundspeed + random.uniform(-0.3, 0.3))
            d.pitch = max(-15, min(15, d.pitch + random.uniform(-0.5, 0.5)))
            d.roll = max(-25, min(25, d.roll + random.uniform(-0.8, 0.8)))
            d.battery = max(0, d.battery - 0.01)
            d.battery_v = 18.0 + (d.battery / 100.0) * 7.0
            d.link = max(40, min(100, d.link + random.randint(-1, 1)))
            d.rssi = -50 - int((100 - d.link) * 0.5)
            d.status = (
                "CRIT" if d.battery < 20 or d.link < 60
                else "WARN" if d.battery < 40 or d.link < 80
                else "OK"
            )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------
    def list_drones(self) -> List[dict]:
        self._tick()
        return [asdict(d) for d in self._drones.values()]

    def get_drone(self, drone_id: str) -> Optional[dict]:
        self._tick()
        d = self._drones.get(drone_id)
        return asdict(d) if d else None

    def send_command(self, drone_id: str, cmd: str, params: Optional[dict] = None) -> dict:
        d = self._drones.get(drone_id)
        if not d:
            return {"ok": False, "error": "unknown_drone"}
        cmd = cmd.upper()
        if cmd == "ARM":
            d.armed = True
        elif cmd == "DISARM":
            d.armed = False
        elif cmd == "RTL":
            d.mode = "RTL"
        elif cmd == "LOITER":
            d.mode = "LOITER"
        elif cmd == "AUTO":
            d.mode = "AUTO"
        elif cmd == "GUIDED":
            d.mode = "GUIDED"
        elif cmd == "ABORT":
            d.mode = "RTL"
            d.armed = True
        else:
            return {"ok": False, "error": f"unknown_command:{cmd}"}
        return {"ok": True, "drone": asdict(d)}

    def apply_formation(self, formation: str, spacing: float = 30.0) -> dict:
        """Reshape the swarm into a named formation around drone 0."""
        ids = list(self._drones.keys())
        if not ids:
            return {"ok": False, "error": "no_drones"}
        leader = self._drones[ids[0]]
        # convert spacing meters -> approx degrees
        s = spacing / 111000.0
        formation = formation.upper()
        for i, did in enumerate(ids):
            d = self._drones[did]
            if i == 0:
                continue
            if formation == "LINE":
                d.lat = leader.lat
                d.lon = leader.lon + s * i
            elif formation == "WEDGE":
                side = -1 if i % 2 == 0 else 1
                rank = (i + 1) // 2
                d.lat = leader.lat - s * rank
                d.lon = leader.lon + side * s * rank
            elif formation == "DIAMOND":
                offsets = [(s, 0), (-s, 0), (0, s), (0, -s), (s * 0.7, s * 0.7), (-s * 0.7, -s * 0.7)]
                ox, oy = offsets[i % len(offsets)]
                d.lat = leader.lat + ox
                d.lon = leader.lon + oy
            elif formation == "V":
                side = -1 if i % 2 == 0 else 1
                rank = (i + 1) // 2
                d.lat = leader.lat - s * rank * 0.7
                d.lon = leader.lon + side * s * rank
            elif formation == "FOLLOW":
                d.lat = leader.lat - s * i * 0.5
                d.lon = leader.lon - s * i * 0.5
            else:
                return {"ok": False, "error": f"unknown_formation:{formation}"}
            d.heading = leader.heading
        return {"ok": True, "formation": formation, "spacing": spacing}

    def system_status(self) -> dict:
        """Onboard computer + autopilot + datalink stats."""
        self._tick()
        avg_link = sum(d.link for d in self._drones.values()) / max(1, len(self._drones))
        return {
            "mode": self.mode,
            "pixhawk": {
                "fw": "ArduCopter 4.5.7",
                "board": "CubeOrange+",
                "armed_count": sum(1 for d in self._drones.values() if d.armed),
                "ekf": "HEALTHY",
            },
            "jetson": {
                "model": "Jetson Orin NX 16GB",
                "cpu": round(35 + random.uniform(-5, 25), 1),
                "gpu": round(55 + random.uniform(-10, 30), 1),
                "ram": round(48 + random.uniform(-5, 12), 1),
                "temp_c": round(56 + random.uniform(-3, 6), 1),
            },
            "mavlink": {
                "msg_per_s": 220 + random.randint(-20, 30),
                "latency_ms": 38 + random.randint(-8, 12),
                "link_pct": round(avg_link, 1),
                "topic": "/mavros/state",
            },
            "rt_detr": {
                "model": "RT-DETR-R50",
                "fps": 24 + random.randint(-2, 4),
                "device": "CUDA:0",
            },
            "timestamp": time.time(),
        }


adapter = MavlinkAdapter()
