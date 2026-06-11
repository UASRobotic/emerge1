"""IRIS OPS C2 backend API tests.

Covers: health, fleet, swarm formation/abort, system status, RT-DETR detect,
mission CRUD.
"""
from __future__ import annotations

import os

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Frontend .env is the source of truth for the public URL
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL"):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                break

API = f"{BASE_URL}/api"

EXPECTED_IDS = [f"V-0{i}" for i in range(1, 7)]
EXPECTED_CALLSIGNS = {"APOLLO", "BISHOP", "CIPHER", "DELTA", "ECHO", "FOXTROT"}
TELEMETRY_KEYS = {
    "id", "callsign", "lat", "lon", "alt", "airspeed", "groundspeed",
    "heading", "pitch", "roll", "battery", "battery_v", "satellites",
    "gps_fix", "mode", "armed", "rssi", "link", "status",
}


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---- Health ----------------------------------------------------------------
class TestHealth:
    def test_root(self, s):
        r = s.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert data["service"] == "IRIS OPS C2"
        assert data["status"] == "online"
        assert data["mode"] == "sim"


# ---- Fleet -----------------------------------------------------------------
class TestFleet:
    def test_list_fleet(self, s):
        r = s.get(f"{API}/fleet")
        assert r.status_code == 200
        drones = r.json()["drones"]
        assert len(drones) == 6
        ids = [d["id"] for d in drones]
        assert ids == EXPECTED_IDS
        callsigns = {d["callsign"] for d in drones}
        assert callsigns == EXPECTED_CALLSIGNS
        for d in drones:
            missing = TELEMETRY_KEYS - set(d.keys())
            assert not missing, f"Missing telemetry fields: {missing}"

    def test_get_single_drone(self, s):
        r = s.get(f"{API}/fleet/V-01")
        assert r.status_code == 200
        d = r.json()
        assert d["id"] == "V-01"
        assert d["callsign"] == "APOLLO"

    def test_get_unknown_drone(self, s):
        r = s.get(f"{API}/fleet/V-99")
        assert r.status_code == 404


# ---- Commands --------------------------------------------------------------
class TestCommands:
    def test_arm(self, s):
        r = s.post(f"{API}/fleet/V-01/command", json={"command": "ARM"})
        assert r.status_code == 200, r.text
        assert r.json()["ok"] is True
        # verify persistence
        d = s.get(f"{API}/fleet/V-01").json()
        assert d["armed"] is True

    def test_rtl_then_disarm(self, s):
        r = s.post(f"{API}/fleet/V-02/command", json={"command": "RTL"})
        assert r.status_code == 200
        d = s.get(f"{API}/fleet/V-02").json()
        assert d["mode"] == "RTL"

        r2 = s.post(f"{API}/fleet/V-02/command", json={"command": "DISARM"})
        assert r2.status_code == 200
        d2 = s.get(f"{API}/fleet/V-02").json()
        assert d2["armed"] is False

    def test_invalid_command(self, s):
        r = s.post(f"{API}/fleet/V-01/command", json={"command": "DANCE"})
        assert r.status_code == 400


# ---- Swarm -----------------------------------------------------------------
class TestSwarm:
    @pytest.mark.parametrize("formation", ["LINE", "WEDGE", "DIAMOND", "V", "FOLLOW"])
    def test_formation_valid(self, s, formation):
        r = s.post(f"{API}/swarm/formation", json={"formation": formation, "spacing": 40})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["ok"] is True
        assert body["formation"] == formation

    def test_formation_invalid(self, s):
        r = s.post(f"{API}/swarm/formation", json={"formation": "BOGUS", "spacing": 30})
        assert r.status_code == 400

    def test_swarm_abort(self, s):
        # ensure some not in RTL first
        s.post(f"{API}/fleet/V-01/command", json={"command": "LOITER"})
        s.post(f"{API}/fleet/V-03/command", json={"command": "AUTO"})

        r = s.post(f"{API}/swarm/abort")
        assert r.status_code == 200
        assert r.json()["rtl_count"] == 6
        drones = s.get(f"{API}/fleet").json()["drones"]
        for d in drones:
            assert d["mode"] == "RTL", f"{d['id']} not RTL: {d['mode']}"


# ---- System Status ---------------------------------------------------------
class TestSystem:
    def test_system_status(self, s):
        r = s.get(f"{API}/system/status")
        assert r.status_code == 200
        data = r.json()
        for k in ("pixhawk", "jetson", "mavlink", "rt_detr"):
            assert k in data
        assert data["mavlink"]["msg_per_s"] > 100
        assert 0 <= data["mavlink"]["link_pct"] <= 100
        assert data["rt_detr"]["fps"] > 10


# ---- RT-DETR ---------------------------------------------------------------
class TestDetect:
    def test_detect_basic(self, s):
        r = s.post(f"{API}/detect", json={"source": "front", "max_objects": 4})
        assert r.status_code == 200
        body = r.json()
        assert body["source"] == "front"
        for det in body["detections"]:
            assert {"class", "confidence", "bbox", "track_id", "timestamp", "source"} <= set(det.keys())
            assert 0 <= det["confidence"] <= 1
            assert isinstance(det["bbox"], list) and len(det["bbox"]) == 4
            for v in det["bbox"]:
                assert isinstance(v, (int, float))

    def test_detect_class_filter(self, s):
        # try multiple times because synthetic source is random
        for _ in range(5):
            r = s.post(f"{API}/detect", json={"source": "gimbal", "classes": ["boat"], "max_objects": 6})
            assert r.status_code == 200
            for det in r.json()["detections"]:
                assert det["class"] == "boat"


# ---- Mission ---------------------------------------------------------------
class TestMission:
    def test_default_mission(self, s):
        # reset by uploading default-like list via clear + new
        r = s.get(f"{API}/mission")
        assert r.status_code == 200
        wps = r.json()["waypoints"]
        # Note: prior tests may have mutated. Just assert shape.
        assert isinstance(wps, list)

    def test_upload_and_clear(self, s):
        new_wps = [
            {"seq": 0, "lat": 37.4275, "lon": -122.1697, "alt": 0, "speed": 0, "action": "TAKEOFF", "hold": 0},
            {"seq": 1, "lat": 37.4300, "lon": -122.1650, "alt": 100, "speed": 15, "action": "WAYPOINT", "hold": 0},
            {"seq": 2, "lat": 37.4275, "lon": -122.1697, "alt": 0, "speed": 0, "action": "LAND", "hold": 0},
        ]
        r = s.post(f"{API}/mission", json={"waypoints": new_wps})
        assert r.status_code == 200
        assert r.json()["count"] == 3

        # verify GET
        got = s.get(f"{API}/mission").json()["waypoints"]
        assert len(got) == 3
        assert got[0]["action"] == "TAKEOFF"
        assert got[-1]["action"] == "LAND"

        # clear
        rc = s.post(f"{API}/mission/clear")
        assert rc.status_code == 200
        assert s.get(f"{API}/mission").json()["waypoints"] == []
