"""IRIS C2 v1.2 backend API tests.

Covers the v1.2 refactor:
- Formations reduced to FOLLOW / WEDGE / V (LINE/DIAMOND/BOX rejected)
- New /api/swarm/action: GRID_SEARCH / ORBIT / RALLY / PERIMETER / HOLD
- Persistent RT-DETR tracker (stable track_ids, age increments)
- /api/detect/log + /api/detect/reset
- Console new cmds: grid / orbit / rally / perimeter / hold
- system/status.rt_detr.classes_enabled now includes 'drone'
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


# --- Service rename ----------------------------------------------------
def test_service_is_iris_c2(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    d = r.json()
    assert d["service"] == "IRIS C2"
    assert "OPS" not in d["service"]
    assert d["status"] == "online"


# --- Formations: only FOLLOW/WEDGE/V allowed ---------------------------
@pytest.mark.parametrize("f", ["FOLLOW", "WEDGE", "V"])
def test_formation_allowed(s, f):
    r = s.post(f"{API}/swarm/formation", json={"formation": f, "spacing": 30})
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True


@pytest.mark.parametrize("f", ["LINE", "DIAMOND", "BOX"])
def test_formation_removed(s, f):
    r = s.post(f"{API}/swarm/formation", json={"formation": f, "spacing": 30})
    assert r.status_code == 400, f"{f} should be rejected but got {r.status_code}"


# --- Swarm actions -----------------------------------------------------
def test_action_grid_search(s):
    r = s.post(f"{API}/swarm/action", json={
        "action": "GRID_SEARCH",
        "params": {"lat": 42.7, "lon": 23.32, "width_m": 500, "height_m": 300}
    })
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    assert d.get("lanes") == 6
    # verify fleet has spread
    drones = s.get(f"{API}/fleet").json()["drones"]
    assert len(drones) == 6


def test_action_orbit(s):
    r = s.post(f"{API}/swarm/action", json={
        "action": "ORBIT",
        "params": {"lat": 42.7, "lon": 23.32, "radius_m": 80}
    })
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    drones = s.get(f"{API}/fleet").json()["drones"]
    assert all(dr["mode"] == "LOITER" for dr in drones), [dr["mode"] for dr in drones]


def test_action_rally(s):
    r = s.post(f"{API}/swarm/action", json={
        "action": "RALLY",
        "params": {"lat": 42.7, "lon": 23.32}
    })
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    drones = s.get(f"{API}/fleet").json()["drones"]
    assert all(dr["mode"] == "GUIDED" for dr in drones), [dr["mode"] for dr in drones]


def test_action_perimeter(s):
    r = s.post(f"{API}/swarm/action", json={"action": "PERIMETER", "params": {"radius_m": 250}})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    drones = s.get(f"{API}/fleet").json()["drones"]
    assert all(dr["mode"] == "LOITER" for dr in drones)


def test_action_hold(s):
    r = s.post(f"{API}/swarm/action", json={"action": "HOLD"})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["ok"] is True
    drones = s.get(f"{API}/fleet").json()["drones"]
    assert all(dr["mode"] == "LOITER" for dr in drones)


def test_action_bogus(s):
    r = s.post(f"{API}/swarm/action", json={"action": "BOGUS"})
    assert r.status_code == 400


# --- RT-DETR persistent tracker ----------------------------------------
def test_detect_swarm_stable_track_ids(s):
    s.post(f"{API}/detect/reset", params={"source": "front"})
    r1 = s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    assert r1.status_code == 200, r1.text
    dets1 = r1.json()["detections"]
    assert len(dets1) > 0
    ids1 = sorted([d["track_id"] for d in dets1])
    classes1 = {d["class"] for d in dets1}
    assert "drone" in classes1
    ages1 = {d["track_id"]: d["age"] for d in dets1}

    r2 = s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    assert r2.status_code == 200
    dets2 = r2.json()["detections"]
    ids2 = sorted([d["track_id"] for d in dets2])
    # at least majority of ids overlap (persistent tracker)
    overlap = set(ids1) & set(ids2)
    assert len(overlap) >= max(1, int(0.5 * len(ids1))), f"ids1={ids1} ids2={ids2}"
    # ages increment for persisted tracks
    ages2 = {d["track_id"]: d["age"] for d in dets2}
    for tid in overlap:
        assert ages2[tid] > ages1[tid], f"track {tid} age did not advance"


def test_detect_boats_class(s):
    s.post(f"{API}/detect/reset", params={"source": "gimbal"})
    r = s.post(f"{API}/detect", json={"source": "gimbal", "content": "boats"})
    assert r.status_code == 200
    dets = r.json()["detections"]
    assert len(dets) > 0
    classes = {d["class"] for d in dets}
    assert "boat" in classes, classes
    for d in dets:
        assert isinstance(d["track_id"], int)


def test_detect_road_resets_on_content_switch(s):
    # first establish swarm tracks
    s.post(f"{API}/detect/reset", params={"source": "front"})
    s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    # switch content
    r = s.post(f"{API}/detect", json={"source": "front", "content": "road"})
    assert r.status_code == 200
    dets = r.json()["detections"]
    classes = {d["class"] for d in dets}
    assert classes.issubset({"car", "truck", "person", "bus", "motorcycle", "bicycle"}) or any(
        c in classes for c in ("car", "truck", "person")
    ), classes


def test_detect_log_events(s):
    s.post(f"{API}/detect/reset", params={"source": "front"})
    s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    r = s.get(f"{API}/detect/log")
    assert r.status_code == 200
    events = r.json()["events"]
    assert isinstance(events, list)
    assert len(events) > 0
    allowed = {"track_start", "class_confirmed", "track_lost"}
    for e in events:
        for k in ("t", "event", "track_id", "class", "confidence", "bbox", "source"):
            assert k in e, f"missing {k} in event {e}"
        assert e["event"] in allowed, f"bad event type: {e['event']}"


def test_detect_reset_starts_fresh_ids(s):
    s.post(f"{API}/detect/reset", params={"source": "front"})
    # build up some persistent tracks with high age
    for _ in range(3):
        s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    r1 = s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    dets1 = r1.json()["detections"]
    ages_before = {d["track_id"]: d["age"] for d in dets1}
    assert max(ages_before.values()) >= 3, ages_before

    # reset should wipe state
    rr = s.post(f"{API}/detect/reset", params={"source": "front"})
    assert rr.status_code == 200 and rr.json()["ok"] is True

    r2 = s.post(f"{API}/detect", json={"source": "front", "content": "swarm"})
    dets2 = r2.json()["detections"]
    # all ages should be reset (= 0 or 1) — i.e. tracks are fresh
    ages_after = [d["age"] for d in dets2]
    assert max(ages_after) <= 1, f"expected fresh ages after reset, got {ages_after}"


# --- Console new commands ---------------------------------------------
def _exec(s, cmd):
    r = s.post(f"{API}/console/execute", json={"cmd": cmd})
    assert r.status_code == 200, r.text
    return r.json()


def test_console_formation(s):
    d = _exec(s, "formation WEDGE 40")
    assert d["ok"] is True


def test_console_grid(s):
    d = _exec(s, "grid 42.7 23.32 500 300")
    assert d["ok"] is True
    out = (d.get("out") or "") + str(d.get("data") or "")
    assert "lane" in out.lower(), out


def test_console_orbit(s):
    d = _exec(s, "orbit 42.7 23.32 80")
    assert d["ok"] is True


def test_console_rally(s):
    d = _exec(s, "rally 42.7 23.32")
    assert d["ok"] is True


def test_console_perimeter(s):
    d = _exec(s, "perimeter 250")
    assert d["ok"] is True


def test_console_hold(s):
    d = _exec(s, "hold")
    assert d["ok"] is True


def test_console_help_lists_new_cmds(s):
    d = _exec(s, "help")
    assert d["ok"] is True
    text = d["out"].lower()
    for cmd in ("grid", "orbit", "rally", "perimeter", "hold"):
        assert cmd in text, f"'{cmd}' missing from help output"


# --- system/status.rt_detr.classes_enabled includes 'drone' -----------
def test_system_status_classes_includes_drone(s):
    r = s.get(f"{API}/system/status")
    assert r.status_code == 200
    classes = r.json()["rt_detr"]["classes_enabled"]
    assert "drone" in classes, classes
