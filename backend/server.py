"""MINERVA-class VTOL C2 backend.

Endpoints (all under /api):
  GET  /                          health
  GET  /fleet                     list all drones
  GET  /fleet/{id}                single drone telemetry
  POST /fleet/{id}/command        send arm/disarm/RTL/loiter/etc.
  POST /swarm/formation           apply formation (line/wedge/diamond/v/follow)
  GET  /system/status             pixhawk + jetson + mavlink status
  POST /detect                    RT-DETR detection (stubbed)

  GET  /mission                   list waypoints
  POST /mission                   replace waypoints (upload mission)
  POST /mission/clear             clear mission

  POST /status                    legacy demo route (kept)
  GET  /status                    legacy demo route (kept)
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

from mavlink_adapter import adapter
from rt_detr_stub import detect

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="MINERVA C2", version="1.0.0")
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
    action: str = "WAYPOINT"  # WAYPOINT, LOITER, RTL, TAKEOFF, LAND
    hold: float = 0.0


class MissionUpload(BaseModel):
    waypoints: List[Waypoint]


class DetectRequest(BaseModel):
    source: str = "front"
    classes: Optional[List[str]] = None
    max_objects: int = 4


class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


# ---------------------------------------------------------------------------
# In-memory mission store (single active mission for the dashboard demo)
# ---------------------------------------------------------------------------

_default_mission: List[dict] = [
    {"seq": 0, "lat": 37.4275, "lon": -122.1697, "alt": 0, "speed": 0, "action": "TAKEOFF", "hold": 0},
    {"seq": 1, "lat": 37.4302, "lon": -122.1652, "alt": 100, "speed": 15, "action": "WAYPOINT", "hold": 0},
    {"seq": 2, "lat": 37.4335, "lon": -122.1601, "alt": 120, "speed": 18, "action": "WAYPOINT", "hold": 5},
    {"seq": 3, "lat": 37.4310, "lon": -122.1550, "alt": 120, "speed": 18, "action": "LOITER", "hold": 30},
    {"seq": 4, "lat": 37.4275, "lon": -122.1697, "alt": 0, "speed": 0, "action": "LAND", "hold": 0},
]
mission_state: List[dict] = list(_default_mission)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@api_router.get("/")
async def root():
    return {"service": "MINERVA C2", "status": "online", "mode": adapter.mode}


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
    result = adapter.send_command(drone_id, req.command, req.params)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "command_failed"))
    return result


# Swarm -----------------------------------------------------------------
@api_router.post("/swarm/formation")
async def swarm_formation(req: FormationRequest):
    result = adapter.apply_formation(req.formation, req.spacing)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "formation_failed"))
    return result


@api_router.post("/swarm/abort")
async def swarm_abort():
    drones = adapter.list_drones()
    for d in drones:
        adapter.send_command(d["id"], "RTL")
    return {"ok": True, "rtl_count": len(drones)}


# System ----------------------------------------------------------------
@api_router.get("/system/status")
async def system_status():
    return adapter.system_status()


# RT-DETR ---------------------------------------------------------------
@api_router.post("/detect")
async def detect_objects(req: DetectRequest):
    detections = detect(source=req.source, max_objects=req.max_objects, classes=req.classes)
    return {"source": req.source, "model": "RT-DETR-R50 (stub)", "detections": detections}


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


# Legacy demo routes (kept to not break anything) -----------------------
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
# App wiring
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
logger = logging.getLogger("minerva")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
