"""
MAVLink / MAVROS Adapter Layer — IRIS

This module is the seam between the dashboard's REST API and the real
flight-stack running on the Pixhawk Cube+ and the Jetson onboard companion.

Modes
-----
- "sim"  : synthetic telemetry for 6 VTOLs around Sofia, Bulgaria.
- "live" : pymavlink/MAVROS connection on a real serial / UDP endpoint.

The dashboard talks to the adapter through a single interface, so flipping
modes does not require any UI changes.
"""
from __future__ import annotations

import math
import os
import random
import time
from dataclasses import dataclass, field, asdict
from typing import Dict, List, Optional

from ardupilot_params import ARDUPILOT_PARAMS


# ---------------------------------------------------------------------------
# Domain
# ---------------------------------------------------------------------------

@dataclass
class DroneState:
    id: str
    callsign: str
    lat: float
    lon: float
    alt: float
    airspeed: float
    groundspeed: float
    heading: float
    pitch: float
    roll: float
    battery: float
    battery_v: float
    satellites: int
    gps_fix: str
    mode: str
    armed: bool
    rssi: int
    link: int
    status: str
    distance_home_m: float = 0.0
    time_in_air_s: int = 0


# Sofia, Bulgaria  (Vrazhdebna airfield area / Sofia downtown ref point)
HOME = (42.6977, 23.3219)
MODES = ["AUTO", "GUIDED", "LOITER", "RTL", "MANUAL", "STABILIZE", "QHOVER", "QLOITER", "QSTABILIZE"]


class MavlinkAdapter:
    def __init__(self) -> None:
        self.mode: str = os.environ.get("MAVLINK_MODE", "sim")
        self.port: str = os.environ.get("MAVLINK_DEVICE", "/dev/ttyACM0")
        self.baud: int = int(os.environ.get("MAVLINK_BAUD", "57600"))
        self.connection_state: str = "connected" if self.mode == "sim" else "disconnected"
        self.last_error: Optional[str] = None

        self.message_log: List[dict] = []
        self.message_counters: Dict[str, int] = {
            "HEARTBEAT": 0,
            "ATTITUDE": 0,
            "GLOBAL_POSITION_INT": 0,
            "VFR_HUD": 0,
            "BATTERY_STATUS": 0,
            "GPS_RAW_INT": 0,
            "SYS_STATUS": 0,
            "MISSION_CURRENT": 0,
            "RC_CHANNELS": 0,
            "SERVO_OUTPUT_RAW": 0,
        }

        self._drones: Dict[str, DroneState] = {}
        self._seed_swarm()

        # ArduPilot-style parameter store (deep-copied so per-pod edits persist)
        self._params: Dict[str, dict] = {p["name"]: dict(p) for p in ARDUPILOT_PARAMS}

    # ------------------------------------------------------------------
    def _seed_swarm(self) -> None:
        callsigns = ["APOLLO", "BISHOP", "CIPHER", "DELTA", "ECHO", "FOXTROT"]
        self._drones.clear()
        for i, cs in enumerate(callsigns):
            angle = (i / len(callsigns)) * 2 * math.pi
            lat = HOME[0] + 0.0035 * math.cos(angle)
            lon = HOME[1] + 0.0035 * math.sin(angle)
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
                distance_home_m=120 + i * 35,
                time_in_air_s=300 + i * 45,
            )

    # ------------------------------------------------------------------
    def _log_msg(self, name: str, src: str = "BUS") -> None:
        self.message_counters[name] = self.message_counters.get(name, 0) + 1
        self.message_log.append({"t": time.time(), "msg": name, "src": src})
        if len(self.message_log) > 200:
            self.message_log = self.message_log[-200:]

    def _tick(self) -> None:
        if self.mode != "sim":
            return
        for d in self._drones.values():
            speed_deg = d.groundspeed * 1e-6
            d.lat += speed_deg * math.cos(math.radians(d.heading))
            d.lon += speed_deg * math.sin(math.radians(d.heading))
            d.heading = (d.heading + random.uniform(-1.5, 1.5)) % 360
            d.alt = max(0, d.alt + random.uniform(-0.4, 0.4))
            d.airspeed = max(0, d.airspeed + random.uniform(-0.3, 0.3))
            d.groundspeed = max(0, d.groundspeed + random.uniform(-0.3, 0.3))
            d.pitch = max(-15, min(15, d.pitch + random.uniform(-0.5, 0.5)))
            d.roll = max(-25, min(25, d.roll + random.uniform(-0.8, 0.8)))
            d.battery = max(0, d.battery - 0.01)
            d.battery_v = 18.0 + (d.battery / 100.0) * 7.0
            d.link = max(40, min(100, d.link + random.randint(-1, 1)))
            d.rssi = -50 - int((100 - d.link) * 0.5)
            d.time_in_air_s += 1
            d.distance_home_m = math.hypot(d.lat - HOME[0], d.lon - HOME[1]) * 111_000
            d.status = (
                "CRIT" if d.battery < 20 or d.link < 60
                else "WARN" if d.battery < 40 or d.link < 80
                else "OK"
            )
        # Inject some MAVLink message traffic
        for n in ("HEARTBEAT", "ATTITUDE", "GLOBAL_POSITION_INT", "VFR_HUD", "BATTERY_STATUS"):
            self._log_msg(n)
        if random.random() < 0.2:
            self._log_msg("GPS_RAW_INT")
        if random.random() < 0.1:
            self._log_msg("MISSION_CURRENT")

    # ------------------------------------------------------------------
    # Connection management
    # ------------------------------------------------------------------
    def connect(self, mode: str, port: Optional[str] = None, baud: Optional[int] = None) -> dict:
        """Switch between SIM and LIVE (real serial/UDP endpoint).

        In LIVE mode you would establish a pymavlink connection here:
            self._mav = mavutil.mavlink_connection(port, baud=baud)
            self._mav.wait_heartbeat(timeout=5)
        """
        mode = mode.lower()
        if mode not in ("sim", "live"):
            return {"ok": False, "error": f"invalid_mode:{mode}"}
        self.mode = mode
        if port:
            self.port = port
        if baud:
            self.baud = baud

        if mode == "sim":
            self.connection_state = "connected"
            self.last_error = None
            self._seed_swarm()
            return {"ok": True, "state": self.state()}

        # LIVE mode - in this build we keep the same sim data but flag the state
        # as "live" so the UI shows it and the operator can replace this with
        # real pymavlink/MAVROS hookups (see docs).
        self.connection_state = "live_simulated"
        self.last_error = (
            "Live mode placeholder: bind pymavlink in MavlinkAdapter.connect() — "
            "see /docs#live-mode for the exact code to paste in."
        )
        return {"ok": True, "state": self.state()}

    def disconnect(self) -> dict:
        self.connection_state = "disconnected" if self.mode == "live" else "connected"
        return {"ok": True, "state": self.state()}

    def state(self) -> dict:
        return {
            "mode": self.mode,
            "state": self.connection_state,
            "port": self.port,
            "baud": self.baud,
            "last_error": self.last_error,
        }

    def list_ports(self) -> List[dict]:
        """Mock list of serial ports. Replace with pyserial.tools.list_ports."""
        return [
            {"device": "/dev/ttyACM0", "desc": "Pixhawk Cube Orange+ (USB)", "type": "usb"},
            {"device": "/dev/ttyUSB0", "desc": "FTDI Telemetry Radio 433 MHz", "type": "uart"},
            {"device": "/dev/ttyTHS1", "desc": "Jetson TX2 UART → Pixhawk TELEM2", "type": "uart"},
            {"device": "udp:127.0.0.1:14550", "desc": "SITL Local UDP", "type": "udp"},
            {"device": "udp:0.0.0.0:14555", "desc": "MAVProxy Forward", "type": "udp"},
            {"device": "tcp:192.168.144.10:5760", "desc": "Skydroid Datalink", "type": "tcp"},
        ]

    # ------------------------------------------------------------------
    # Fleet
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
        elif cmd == "STABILIZE":
            d.mode = "STABILIZE"
        elif cmd == "QHOVER":
            d.mode = "QHOVER"
        elif cmd == "TAKEOFF":
            d.armed = True
            d.mode = "GUIDED"
            d.alt = max(d.alt, (params or {}).get("alt", 50))
        elif cmd == "LAND":
            d.mode = "LAND"
        elif cmd == "ABORT":
            d.mode = "RTL"
            d.armed = True
        elif cmd == "SET_MODE":
            new_mode = (params or {}).get("mode")
            if not new_mode:
                return {"ok": False, "error": "missing_mode"}
            d.mode = new_mode.upper()
        else:
            return {"ok": False, "error": f"unknown_command:{cmd}"}
        self._log_msg("COMMAND_ACK", src=drone_id)
        return {"ok": True, "drone": asdict(d)}

    def apply_formation(self, formation: str, spacing: float = 30.0) -> dict:
        ids = list(self._drones.keys())
        if not ids:
            return {"ok": False, "error": "no_drones"}
        leader = self._drones[ids[0]]
        s = spacing / 111000.0
        formation = formation.upper()
        for i, did in enumerate(ids):
            d = self._drones[did]
            if i == 0:
                continue
            if formation == "WEDGE":
                side = -1 if i % 2 == 0 else 1
                rank = (i + 1) // 2
                d.lat = leader.lat - s * rank
                d.lon = leader.lon + side * s * rank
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
        self._log_msg("MISSION_ITEM_INT", src="GCS")
        return {"ok": True, "formation": formation, "spacing": spacing}

    def swarm_action(self, action: str, params: Optional[dict] = None) -> dict:
        """Tactical swarm-wide actions inspired by ArduPilot / Mission Planner."""
        ids = list(self._drones.keys())
        if not ids:
            return {"ok": False, "error": "no_drones"}
        params = params or {}
        action = action.upper()
        n = len(ids)

        if action == "GRID_SEARCH":
            # Divide a rectangle into N strips, assign each drone a lane
            lat0 = float(params.get("lat", HOME[0]))
            lon0 = float(params.get("lon", HOME[1]))
            width = float(params.get("width_m", 600)) / 111000.0
            height = float(params.get("height_m", 400)) / 111000.0
            for i, did in enumerate(ids):
                d = self._drones[did]
                lane = (i + 0.5) / n
                d.lat = lat0 + (lane - 0.5) * height
                d.lon = lon0 + (i % 2 - 0.5) * width
                d.mode = "AUTO"
                d.heading = 90 if i % 2 == 0 else 270
            self._log_msg("MISSION_ITEM_INT", src="GCS")
            return {"ok": True, "action": "GRID_SEARCH", "lanes": n}

        if action == "ORBIT":
            lat = float(params.get("lat", HOME[0] + 0.003))
            lon = float(params.get("lon", HOME[1] + 0.003))
            radius_m = float(params.get("radius_m", 80))
            r = radius_m / 111000.0
            for i, did in enumerate(ids):
                d = self._drones[did]
                angle = (i / n) * 2 * math.pi
                d.lat = lat + r * math.cos(angle)
                d.lon = lon + r * math.sin(angle)
                d.heading = (math.degrees(angle) + 90) % 360
                d.mode = "LOITER"
            self._log_msg("COMMAND_LONG", src="GCS")
            return {"ok": True, "action": "ORBIT", "radius_m": radius_m}

        if action == "RALLY":
            lat = float(params.get("lat", HOME[0]))
            lon = float(params.get("lon", HOME[1]))
            # Tight stack around rally point
            r = 20 / 111000.0
            for i, did in enumerate(ids):
                d = self._drones[did]
                angle = (i / n) * 2 * math.pi
                d.lat = lat + r * math.cos(angle)
                d.lon = lon + r * math.sin(angle)
                d.mode = "GUIDED"
            self._log_msg("COMMAND_LONG", src="GCS")
            return {"ok": True, "action": "RALLY"}

        if action == "PERIMETER":
            # Each drone holds a sector around home
            lat0 = float(params.get("lat", HOME[0]))
            lon0 = float(params.get("lon", HOME[1]))
            radius_m = float(params.get("radius_m", 250))
            r = radius_m / 111000.0
            for i, did in enumerate(ids):
                d = self._drones[did]
                angle = (i / n) * 2 * math.pi
                d.lat = lat0 + r * math.cos(angle)
                d.lon = lon0 + r * math.sin(angle)
                d.heading = (math.degrees(angle) + 180) % 360  # face inward
                d.mode = "LOITER"
            self._log_msg("COMMAND_LONG", src="GCS")
            return {"ok": True, "action": "PERIMETER", "radius_m": radius_m}

        if action == "HOLD":
            for did in ids:
                self._drones[did].mode = "LOITER"
            self._log_msg("COMMAND_LONG", src="GCS")
            return {"ok": True, "action": "HOLD"}

        return {"ok": False, "error": f"unknown_action:{action}"}

    # ------------------------------------------------------------------
    # Parameters (ArduPilot Full Param List)
    # ------------------------------------------------------------------
    def list_params(self, search: Optional[str] = None) -> List[dict]:
        items = list(self._params.values())
        if search:
            q = search.upper()
            items = [p for p in items if q in p["name"].upper() or q in p.get("group", "").upper()]
        return items

    def get_param(self, name: str) -> Optional[dict]:
        return self._params.get(name.upper())

    def set_param(self, name: str, value) -> dict:
        name = name.upper()
        if name not in self._params:
            return {"ok": False, "error": "param_not_found"}
        p = self._params[name]
        try:
            value = int(value) if p["type"] == "int" else float(value)
        except (TypeError, ValueError):
            return {"ok": False, "error": "invalid_value"}
        p["value"] = value
        self._log_msg("PARAM_VALUE", src="GCS")
        return {"ok": True, "param": p}

    def system_status(self) -> dict:
        self._tick()
        n = max(1, len(self._drones))
        avg_link = sum(d.link for d in self._drones.values()) / n
        avg_bat = sum(d.battery for d in self._drones.values()) / n
        return {
            "mode": self.mode,
            "connection": self.state(),
            "pixhawk": {
                "fw": "ArduPlane 4.5.7 (VTOL)",
                "board": "CubeOrange+",
                "armed_count": sum(1 for d in self._drones.values() if d.armed),
                "ekf": "HEALTHY",
                "vibration_x": round(0.4 + random.uniform(-0.1, 0.2), 2),
                "vibration_y": round(0.4 + random.uniform(-0.1, 0.2), 2),
                "vibration_z": round(0.5 + random.uniform(-0.1, 0.2), 2),
                "clipping": 0,
            },
            "jetson": {
                "model": "Jetson Orin NX 16GB",
                "cpu": round(35 + random.uniform(-5, 25), 1),
                "gpu": round(55 + random.uniform(-10, 30), 1),
                "ram": round(48 + random.uniform(-5, 12), 1),
                "temp_c": round(56 + random.uniform(-3, 6), 1),
                "uptime_h": 72 + random.randint(0, 8),
                "tegra_power_w": round(14 + random.uniform(-1, 2), 1),
            },
            "mavlink": {
                "msg_per_s": 220 + random.randint(-20, 30),
                "latency_ms": 38 + random.randint(-8, 12),
                "link_pct": round(avg_link, 1),
                "topic": "/mavros/state",
                "counters": dict(self.message_counters),
                "recent": self.message_log[-15:][::-1],
            },
            "rt_detr": {
                "model": "YOLOv8n (ONNX, CPU)" if self.mode == "sim" else "RT-DETR-R50",
                "fps": 24 + random.randint(-2, 4),
                "device": "CPU" if self.mode == "sim" else "CUDA:0",
                "inference_ms": round(30 + random.uniform(-4, 6), 1),
                "classes_enabled": ["drone", "helicopter", "airplane", "boat", "ship", "car", "truck", "bus", "person"],
            },
            "fleet": {
                "size": len(self._drones),
                "avg_battery": round(avg_bat, 1),
                "ok": sum(1 for d in self._drones.values() if d.status == "OK"),
                "warn": sum(1 for d in self._drones.values() if d.status == "WARN"),
                "crit": sum(1 for d in self._drones.values() if d.status == "CRIT"),
            },
            "geo": {"home_lat": HOME[0], "home_lon": HOME[1], "region": "Sofia, Bulgaria"},
            "timestamp": time.time(),
        }


adapter = MavlinkAdapter()
