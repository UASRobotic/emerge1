"""IRIS OPS C2 v1.1 backend API tests.

Covers new endpoints + refactor:
- service rename to 'IRIS OPS C2'
- Sofia geo (~42.69, 23.32)
- /connection (sim/live/disconnect/ports)
- /console (execute + history)
- /system/status — expanded fields (vibration, clipping, tegra_power_w, etc.)
- /mission — 7 default Sofia waypoints + reset + ArduPilot actions
- /swarm/formation — BOX added
"""
from __future__ import annotations

import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL"):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                break

API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------------------------------------------------------------------------
# Rename + Sofia geo
# ---------------------------------------------------------------------------
def test_root_service_renamed(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    d = r.json()
    assert d["service"] == "IRIS OPS C2"
    assert d["status"] == "online"


def test_fleet_sofia(s):
    r = s.get(f"{API}/fleet")
    assert r.status_code == 200
    drones = r.json()["drones"]
    assert len(drones) == 6
    for d in drones:
        assert 42.65 < d["lat"] < 42.75, f"{d['id']} lat={d['lat']} not Sofia"
        assert 23.28 < d["lon"] < 23.36, f"{d['id']} lon={d['lon']} not Sofia"


# ---------------------------------------------------------------------------
# Fleet commands (extended modes)
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("cmd,params,assertion", [
    ("ARM", None, lambda d: d["armed"] is True),
    ("DISARM", None, lambda d: d["armed"] is False),
    ("RTL", None, lambda d: d["mode"] == "RTL"),
    ("LOITER", None, lambda d: d["mode"] == "LOITER"),
    ("AUTO", None, lambda d: d["mode"] == "AUTO"),
    ("GUIDED", None, lambda d: d["mode"] == "GUIDED"),
    ("LAND", None, lambda d: d["mode"] == "LAND"),
    ("TAKEOFF", {"alt": 50}, lambda d: d["mode"] == "GUIDED" and d["alt"] >= 50 and d["armed"]),
    ("SET_MODE", {"mode": "QHOVER"}, lambda d: d["mode"] == "QHOVER"),
])
def test_fleet_commands(s, cmd, params, assertion):
    payload = {"command": cmd}
    if params:
        payload["params"] = params
    r = s.post(f"{API}/fleet/V-01/command", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["ok"] is True
    assert assertion(data["drone"])


# ---------------------------------------------------------------------------
# Swarm formations (BOX added)
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("formation", ["LINE", "WEDGE", "DIAMOND", "V", "FOLLOW", "BOX"])
def test_formations(s, formation):
    r = s.post(f"{API}/swarm/formation", json={"formation": formation, "spacing": 35})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    assert d["formation"] == formation


def test_formation_invalid(s):
    r = s.post(f"{API}/swarm/formation", json={"formation": "ZIGZAG", "spacing": 30})
    assert r.status_code == 400


# ---------------------------------------------------------------------------
# Connection
# ---------------------------------------------------------------------------
def test_connection_get(s):
    r = s.get(f"{API}/connection")
    assert r.status_code == 200
    d = r.json()
    for k in ("mode", "state", "port", "baud", "last_error"):
        assert k in d


def test_connection_live_then_sim(s):
    r = s.post(f"{API}/connection", json={"mode": "live", "port": "/dev/ttyACM0", "baud": 115200})
    assert r.status_code == 200
    st = r.json()["state"]
    assert st["mode"] == "live"
    assert st["state"] == "live_simulated"
    assert st["port"] == "/dev/ttyACM0"
    assert st["baud"] == 115200
    assert st["last_error"]  # non-empty

    # GET reflects new port/baud
    g = s.get(f"{API}/connection").json()
    assert g["port"] == "/dev/ttyACM0"
    assert g["baud"] == 115200

    # back to sim — clears last_error
    r2 = s.post(f"{API}/connection", json={"mode": "sim"})
    assert r2.status_code == 200
    st2 = r2.json()["state"]
    assert st2["mode"] == "sim"
    assert st2["state"] == "connected"
    assert st2["last_error"] in (None, "")


def test_connection_invalid_mode(s):
    r = s.post(f"{API}/connection", json={"mode": "bogus"})
    assert r.status_code == 400


def test_connection_disconnect(s):
    r = s.post(f"{API}/connection/disconnect")
    assert r.status_code == 200
    assert r.json()["ok"] is True


def test_connection_ports(s):
    r = s.get(f"{API}/connection/ports")
    assert r.status_code == 200
    ports = r.json()["ports"]
    assert isinstance(ports, list)
    assert len(ports) >= 4
    for p in ports:
        assert "device" in p and "desc" in p and "type" in p


# ---------------------------------------------------------------------------
# Console
# ---------------------------------------------------------------------------
def _exec(s, cmd):
    r = s.post(f"{API}/console/execute", json={"cmd": cmd})
    assert r.status_code == 200, r.text
    return r.json()


def test_console_status(s):
    d = _exec(s, "status")
    assert d["ok"] is True
    assert "adapter" in d["out"]
    assert d["data"]["fleet_count"] == 6


def test_console_help(s):
    d = _exec(s, "help")
    assert d["ok"] is True
    assert "\n" in d["out"]
    assert "arm" in d["out"].lower()


def test_console_arm(s):
    # first disarm via direct API to set known state
    s.post(f"{API}/fleet/V-01/command", json={"command": "DISARM"})
    d = _exec(s, "arm V-01")
    assert d["ok"] is True
    g = s.get(f"{API}/fleet/V-01").json()
    assert g["armed"] is True


def test_console_takeoff(s):
    d = _exec(s, "takeoff V-02 80")
    assert d["ok"] is True
    g = s.get(f"{API}/fleet/V-02").json()
    assert g["mode"] == "GUIDED"
    assert g["alt"] >= 80


def test_console_mode_rtl(s):
    d = _exec(s, "mode V-03 RTL")
    assert d["ok"] is True
    g = s.get(f"{API}/fleet/V-03").json()
    assert g["mode"] == "RTL"


def test_console_formation(s):
    d = _exec(s, "formation DIAMOND 45")
    assert d["ok"] is True


def test_console_abort_all(s):
    d = _exec(s, "abort_all")
    assert d["ok"] is True
    drones = s.get(f"{API}/fleet").json()["drones"]
    for dr in drones:
        assert dr["mode"] == "RTL"


def test_console_select(s):
    d = _exec(s, "select V-04")
    assert d["ok"] is True
    assert d.get("select") == "V-04"


def test_console_connect_live(s):
    d = _exec(s, "connect live /dev/ttyUSB0 921600")
    assert d["ok"] is True
    st = d["data"]
    assert st["mode"] == "live"
    assert st["state"] == "live_simulated"


def test_console_connect_sim(s):
    d = _exec(s, "connect sim")
    assert d["ok"] is True
    st = d["data"]
    assert st["mode"] == "sim"


def test_console_ports(s):
    d = _exec(s, "ports")
    assert d["ok"] is True
    assert isinstance(d["data"], list)


def test_console_bogus(s):
    d = _exec(s, "bogus_xyz")
    assert d["ok"] is False


def test_console_history(s):
    r = s.get(f"{API}/console/history")
    assert r.status_code == 200
    h = r.json()["history"]
    assert isinstance(h, list)
    assert len(h) > 0


# ---------------------------------------------------------------------------
# System status — expanded fields
# ---------------------------------------------------------------------------
def test_system_status_fields(s):
    r = s.get(f"{API}/system/status")
    assert r.status_code == 200
    d = r.json()
    # connection sub-object
    assert "connection" in d
    assert all(k in d["connection"] for k in ("mode", "state", "port", "baud"))
    # pixhawk
    for k in ("vibration_x", "vibration_y", "vibration_z", "clipping"):
        assert k in d["pixhawk"]
    # jetson
    assert "tegra_power_w" in d["jetson"]
    assert "uptime_h" in d["jetson"]
    # mavlink
    assert isinstance(d["mavlink"]["counters"], dict)
    assert isinstance(d["mavlink"]["recent"], list)
    # rt_detr
    assert "inference_ms" in d["rt_detr"]
    assert "classes_enabled" in d["rt_detr"]
    # fleet
    assert d["fleet"]["size"] == 6
    # geo - Sofia
    assert abs(d["geo"]["home_lat"] - 42.6977) < 0.001
    assert abs(d["geo"]["home_lon"] - 23.3219) < 0.001
    assert d["geo"]["region"] == "Sofia, Bulgaria"


# ---------------------------------------------------------------------------
# Mission — 7 default Sofia waypoints + reset + ArduPilot cmds
# ---------------------------------------------------------------------------
def test_mission_reset_default(s):
    # ensure clean default
    s.post(f"{API}/mission/clear")
    r = s.post(f"{API}/mission/reset")
    assert r.status_code == 200
    assert r.json()["count"] == 7
    wps = s.get(f"{API}/mission").json()["waypoints"]
    assert len(wps) == 7
    actions = [w["action"] for w in wps]
    assert actions[0] == "TAKEOFF"
    assert actions[-1] == "LAND"
    assert "LOITER_TIME" in actions
    assert "DO_SET_ROI" in actions
    # p1..p4 present
    for w in wps:
        for k in ("p1", "p2", "p3", "p4"):
            assert k in w


def test_mission_accepts_ardupilot_actions(s):
    payload = {
        "waypoints": [
            {"seq": 0, "lat": 42.6977, "lon": 23.3219, "alt": 0, "speed": 0,
             "action": "VTOL_TAKEOFF", "p1": 0, "p2": 0, "p3": 0, "p4": 0},
            {"seq": 1, "lat": 42.70, "lon": 23.33, "alt": 100, "speed": 15,
             "action": "DO_MOUNT_CONTROL", "p1": 0, "p2": -30, "p3": 0, "p4": 0},
            {"seq": 2, "lat": 42.6977, "lon": 23.3219, "alt": 0, "speed": 0,
             "action": "VTOL_LAND", "p1": 0, "p2": 0, "p3": 0, "p4": 0},
        ]
    }
    r = s.post(f"{API}/mission", json=payload)
    assert r.status_code == 200
    assert r.json()["count"] == 3
    wps = s.get(f"{API}/mission").json()["waypoints"]
    assert [w["action"] for w in wps] == ["VTOL_TAKEOFF", "DO_MOUNT_CONTROL", "VTOL_LAND"]
    # restore default for downstream
    s.post(f"{API}/mission/reset")
