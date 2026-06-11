"""IRIS — VTOL C2 backend.

Endpoints (all under /api):

  GET  /                          health
  GET  /fleet                     list drones
  GET  /fleet/{id}                single drone
  POST /fleet/{id}/command        ARM/DISARM/RTL/LOITER/AUTO/GUIDED/TAKEOFF/LAND/SET_MODE

  POST /swarm/formation           formation (LINE|WEDGE|DIAMOND|V|FOLLOW|BOX)
  POST /swarm/abort               RTL all

  GET  /system/status             pixhawk + jetson + mavlink + rt-detr + fleet
  GET  /connection                connection state
  POST /connection                { mode: "sim"|"live", port, baud }
  POST /connection/disconnect     drop datalink
  GET  /connection/ports          list serial ports / endpoints

  GET  /mission                   waypoints
  POST /mission                   replace waypoints
  POST /mission/clear             clear

  POST /detect                    RT-DETR inference (stub)

  POST /console/execute           { cmd: "arm V-01" }

  POST /status / GET /status      legacy demo (kept)
"""
from __future__ import annotations

import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.cors import CORSMiddleware

import console_engine
from mavlink_adapter import adapter
from rt_detr_stub import detect, get_log as rt_detr_log, reset as rt_detr_reset
from yolo_detector import detector as yolo, boot_detector

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="IRIS C2", version="1.1.0")
api_router = APIRouter(prefix="/api")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class CommandRequest(BaseModel):
    command: str
    params: Optional[dict] = None


class FormationRequest(BaseModel):
    formation: str
    spacing: float = 30.0


class Waypoint(BaseModel):
    model_config = ConfigDict(extra="ignore")
    seq: int
    lat: float
    lon: float
    alt: float = 80.0
    speed: float = 15.0
    action: str = "WAYPOINT"
    hold: float = 0.0
    p1: float = 0.0   # ArduPilot param 1 (e.g. delay, radius, heading)
    p2: float = 0.0   # param 2 (e.g. accept radius)
    p3: float = 0.0   # param 3 (e.g. pass radius / yaw)
    p4: float = 0.0   # param 4 (yaw)


class MissionUpload(BaseModel):
    waypoints: List[Waypoint]


class DetectRequest(BaseModel):
    source: str = "front"
    content: str = "swarm"   # "swarm" | "boats" | "road" | "webcam"
    classes: Optional[List[str]] = None
    max_objects: int = 0


class SwarmActionRequest(BaseModel):
    action: str              # GRID_SEARCH | ORBIT | RALLY | PERIMETER | HOLD
    params: Optional[dict] = None


class ConnectRequest(BaseModel):
    mode: str           # "sim" | "live"
    port: Optional[str] = None
    baud: Optional[int] = None


class ConsoleRequest(BaseModel):
    cmd: str


class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


# ---------------------------------------------------------------------------
# Default mission — Sofia, Bulgaria
# ---------------------------------------------------------------------------

_default_mission: List[dict] = [
    {"seq": 0, "lat": 42.6977, "lon": 23.3219, "alt": 0,   "speed": 0,  "action": "TAKEOFF",      "hold": 0,  "p1": 0, "p2": 0, "p3": 0, "p4": 0},
    {"seq": 1, "lat": 42.7010, "lon": 23.3260, "alt": 100, "speed": 16, "action": "WAYPOINT",     "hold": 0,  "p1": 0, "p2": 5, "p3": 0, "p4": 0},
    {"seq": 2, "lat": 42.7050, "lon": 23.3310, "alt": 120, "speed": 18, "action": "WAYPOINT",     "hold": 0,  "p1": 0, "p2": 5, "p3": 0, "p4": 0},
    {"seq": 3, "lat": 42.7080, "lon": 23.3360, "alt": 120, "speed": 18, "action": "LOITER_TIME",  "hold": 30, "p1": 30, "p2": 0, "p3": 60, "p4": 0},
    {"seq": 4, "lat": 42.7050, "lon": 23.3410, "alt": 120, "speed": 18, "action": "DO_SET_ROI",   "hold": 0,  "p1": 0, "p2": 0, "p3": 0, "p4": 0},
    {"seq": 5, "lat": 42.7000, "lon": 23.3380, "alt": 100, "speed": 18, "action": "WAYPOINT",     "hold": 0,  "p1": 0, "p2": 5, "p3": 0, "p4": 0},
    {"seq": 6, "lat": 42.6977, "lon": 23.3219, "alt": 0,   "speed": 0,  "action": "LAND",         "hold": 0,  "p1": 0, "p2": 0, "p3": 0, "p4": 0},
]
mission_state: List[dict] = list(_default_mission)


# Per-session console history
console_history: List[dict] = []


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@api_router.get("/")
async def root():
    return {"service": "IRIS C2", "status": "online", "mode": adapter.mode}


# Fleet -----------------------------------------------------------------
@api_router.get("/fleet")
async def fleet_list():
    return {"drones": adapter.list_drones()}


@api_router.get("/fleet/{drone_id}")
async def fleet_get(drone_id: str):
    d = adapter.get_drone(drone_id)
    if not d:
        raise HTTPException(status_code=404, detail="drone_not_found")
    return d


@api_router.post("/fleet/{drone_id}/command")
async def fleet_command(drone_id: str, req: CommandRequest):
    res = adapter.send_command(drone_id, req.command, req.params)
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("error", "command_failed"))
    return res


# Swarm -----------------------------------------------------------------
@api_router.post("/swarm/formation")
async def swarm_formation(req: FormationRequest):
    res = adapter.apply_formation(req.formation, req.spacing)
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("error", "formation_failed"))
    return res


@api_router.post("/swarm/abort")
async def swarm_abort():
    drones = adapter.list_drones()
    for d in drones:
        adapter.send_command(d["id"], "RTL")
    return {"ok": True, "rtl_count": len(drones)}


@api_router.post("/swarm/action")
async def swarm_action(req: SwarmActionRequest):
    res = adapter.swarm_action(req.action, req.params)
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("error", "action_failed"))
    return res


# System ----------------------------------------------------------------
@api_router.get("/system/status")
async def system_status():
    return adapter.system_status()


# Connection ------------------------------------------------------------
@api_router.get("/connection")
async def get_connection():
    return adapter.state()


@api_router.post("/connection")
async def set_connection(req: ConnectRequest):
    res = adapter.connect(req.mode, req.port, req.baud)
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("error", "connect_failed"))
    return res


@api_router.post("/connection/disconnect")
async def drop_connection():
    return adapter.disconnect()


@api_router.get("/connection/ports")
async def list_ports():
    return {"ports": adapter.list_ports()}


# Console ---------------------------------------------------------------
@api_router.post("/console/execute")
async def console_exec(req: ConsoleRequest):
    res = console_engine.execute(req.cmd)
    console_history.append({"t": datetime.now(timezone.utc).isoformat(), "cmd": req.cmd, "res": res})
    if len(console_history) > 200:
        del console_history[: len(console_history) - 200]
    return res


@api_router.get("/console/history")
async def console_hist():
    return {"history": console_history[-100:]}


# RT-DETR ---------------------------------------------------------------
@api_router.post("/detect")
async def detect_objects(req: DetectRequest):
    detections = detect(
        source=req.source,
        content=req.content,
        max_objects=req.max_objects,
        classes=req.classes,
    )
    return {
        "source": req.source,
        "content": req.content,
        "model": adapter.system_status()["rt_detr"]["model"],
        "device": "CUDA:0",
        "detections": detections,
    }


@api_router.get("/detect/log")
async def detect_log(source: Optional[str] = None, limit: int = 80):
    return {"events": rt_detr_log(source=source, limit=limit)}


@api_router.post("/detect/reset")
async def detect_reset_endpoint(source: Optional[str] = None):
    rt_detr_reset(source)
    return {"ok": True}


# Real YOLOv8n inference on the user-supplied video --------------------
@api_router.get("/detect/video")
async def detect_video(source: str = "front", t: float = 0.0):
    """Return REAL detections for the timestamp `t` of the user-supplied video.

    The backend pre-indexed the video on startup using YOLOv8n (ONNX, CPU).
    Track IDs are stable across frames via greedy IoU matching.
    """
    dets = yolo.get_at(t)
    out = []
    for d in dets:
        out.append({**d, "source": source})
    return {
        "source": source,
        "t": t,
        "model": "YOLOv8n-ONNX",
        "status": yolo.status(),
        "detections": out,
    }


@api_router.get("/detect/status")
async def detect_status():
    return yolo.status()


# Parameters (ArduPilot CONFIG/Full Param List inspired) -----------------
@api_router.get("/params")
async def params_get(search: Optional[str] = None):
    params = adapter.list_params(search=search)
    return {"params": params, "count": len(params)}


@api_router.get("/params/{name}")
async def params_get_one(name: str):
    p = adapter.get_param(name)
    if p is None:
        raise HTTPException(status_code=404, detail="param_not_found")
    return p


@api_router.post("/params/{name}")
async def params_set_one(name: str, body: dict):
    if "value" not in body:
        raise HTTPException(status_code=400, detail="missing_value")
    res = adapter.set_param(name, body["value"])
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("error", "set_failed"))
    return res


# Mission ---------------------------------------------------------------
@api_router.get("/mission")
async def mission_get():
    return {"waypoints": mission_state}


@api_router.post("/mission")
async def mission_upload(req: MissionUpload):
    global mission_state
    mission_state = [w.model_dump() for w in req.waypoints]
    return {"ok": True, "count": len(mission_state)}


@api_router.post("/mission/clear")
async def mission_clear():
    global mission_state
    mission_state = []
    return {"ok": True}


@api_router.post("/mission/reset")
async def mission_reset():
    global mission_state
    mission_state = list(_default_mission)
    return {"ok": True, "count": len(mission_state)}


# Legacy ----------------------------------------------------------------
@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    obj = StatusCheck(**input.model_dump())
    doc = obj.model_dump()
    doc["timestamp"] = doc["timestamp"].isoformat()
    await db.status_checks.insert_one(doc)
    return obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    rows = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for r in rows:
        if isinstance(r.get("timestamp"), str):
            r["timestamp"] = datetime.fromisoformat(r["timestamp"])
    return rows


# ---------------------------------------------------------------------------
# Wiring
# ---------------------------------------------------------------------------

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("iris-ops")


@app.on_event("startup")
async def boot_yolo():
    """Boot the YOLO real-detector in a background thread."""
    try:
        boot_detector()
    except Exception as e:  # noqa: BLE001
        logger.error(f"yolo boot failed: {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
