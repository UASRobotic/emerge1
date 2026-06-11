# MINERVA C2 — VTOL Mission Control Dashboard

## Problem statement (verbatim)
> You are professional full-stack developer and you have to develop dashboard for vtol navigation mission planning and survailance data image from 2 cameras pov and gimbal one with feature of drone swarm looking futuristic like minevra and having all functionalities of mission planer ardupilot keep in mind we are using mavlink, mavROS communication and pixhawk cube autopilot with jetson onboard computer, make it usable, good looking and tech-mil oriented. Keep in mind we have to add RT-DETR https://github.com/lyuwenyu/RT-DETR model for recognition of objects like cars, planes and boats do it with documentation included.

## Architecture
- **Frontend**: React 19 + react-router 7 + Leaflet (OSM tiles) + Tailwind + shadcn/ui + lucide-react + sonner.
- **Backend**: FastAPI + Motor (MongoDB) + pluggable `MavlinkAdapter` (SIM → LIVE seam) + `rt_detr_stub` (model-output-compatible).
- **Telemetry path**: Browser ⇄ REST/poll @ 1.5 s ⇄ FastAPI ⇄ MavlinkAdapter ⇄ (sim | pymavlink/MAVROS) ⇄ Pixhawk Cube+ ⇄ Jetson Orin NX.
- **Vision path**: Camera → Jetson → RT-DETR → `/api/detect` → bounding boxes overlay on `<CameraFeed>`.

## User personas
- **Mission Commander** — plans waypoints, oversees the swarm, issues ABORT/RTL.
- **Payload / Sensor Operator** — controls gimbal, monitors RT-DETR detections, marks POIs.
- **System Engineer** — watches Jetson/Pixhawk/MAVLink health, follows docs to bind real hardware.

## Core requirements (static)
1. Tactical map with drone markers, mission path, geofence, threat zones.
2. Live telemetry HUD (artificial horizon, heading rose, tapes, power/link, GPS).
3. Dual camera surveillance with RT-DETR bounding boxes.
4. Gimbal pan/tilt/zoom + lock-target controls.
5. Drone swarm with 6 VTOLs and formation presets (Line, Wedge, Diamond, V, Follow).
6. Mission planner CRUD with upload/clear.
7. System status (Pixhawk + Jetson + MAVLink + RT-DETR FPS).
8. Built-in Documentation (architecture, MAVLink integration, RT-DETR install).
9. ABORT-ALL with confirm → RTL all drones.

## What's implemented (2026-02 build 1.0.0)
- ✅ All routes: `/`, `/surveillance`, `/swarm`, `/mission`, `/system`, `/docs`.
- ✅ Backend `MavlinkAdapter` (sim) + `rt_detr_stub` with full live-mode docs.
- ✅ REST API: `/api/fleet`, `/api/fleet/{id}/command`, `/api/swarm/formation`, `/api/swarm/abort`, `/api/system/status`, `/api/detect`, `/api/mission` (GET/POST/clear).
- ✅ Tactical Leaflet map with custom SVG drone markers (heading-rotated, status-coloured, pulsing on select), geofence polygon, threat radii, mission polyline.
- ✅ Tech-mil aesthetic: Chakra Petch + JetBrains Mono + IBM Plex Sans, dark tactical palette (#050608 / #00F0FF / amber / red), scanlines, sweeping radar, ticker.
- ✅ Webcam fallback for front camera (uses getUserMedia, falls back to placeholder image).
- ✅ RT-DETR overlays with corner brackets, class + confidence label, color-coded by class.
- ✅ 19/19 backend pytest pass; frontend smoke 100%.

## Prioritised backlog
- **P1** WebSocket telemetry stream (replace 1.5 s polling) for sub-second updates.
- **P1** Map click-to-add-waypoint with drag-reorder, save as named mission file.
- **P1** Real RT-DETR weights binding on Jetson (deps: torch, onnxruntime-gpu).
- **P2** Pre-flight checklist drawer (battery > X, GPS RTK lock, EKF healthy, geofence loaded).
- **P2** Recharts altitude/battery time-series in telemetry panel.
- **P2** Mission file import/export (`.mission`/`.plan` ArduPilot format).
- **P2** Operator login + role-based abort permissions (Mission Cmdr only).
- **P3** Multi-language strings, NATO milspec icons (MIL-STD-2525).
- **P3** Replay mode (scrub historical mission logs).
