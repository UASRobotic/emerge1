# IRIS OPS — VTOL Mission Control Dashboard (formerly MINERVA)

## Problem statement (v1.1 refactor)
> Add terminal commands + vehicle selector on Console. Add SIM↔LIVE port switch like Mission Planner / ArduPilot. Rename to IRIS OPS. Move AOR to Sofia, Bulgaria. Add sample drone-swarm + boats-from-above videos with RT-DETR working in SIM and REAL. Merge Swarm + Surveillance into one logical tab with useful widgets. Mission tab gets ArduPilot mission commands + both cameras. System tab must show data even in SIM. Major docs expansion. Be a senior dev about it.

## Architecture
- **Frontend**: React 19 + Leaflet + Tailwind + shadcn/ui + lucide.
- **Backend**: FastAPI + Motor + `MavlinkAdapter` (sim | live, runtime-switchable) + `console_engine` + `rt_detr_stub`.
- **Telemetry**: GCS → REST poll @ 1.5s → Adapter → (sim | pymavlink/MAVROS) → Pixhawk Cube+ → ESCs/Sensors. Live-mode wiring is a single-function swap documented in `/docs#mavlink`.
- **Vision**: Camera → Jetson → RT-DETR → `/api/detect`. UI does not change between SIM and LIVE.

## What's new in v1.1 (2026-02)
- ✅ **Rebrand** MINERVA → IRIS OPS (top bar, page title, docs, console banner).
- ✅ **AOR moved to Sofia, Bulgaria** (42.6977 N, 23.3219 E). Map, default mission, geofence and threat zones all repositioned.
- ✅ **Command Console** (MAVProxy-style terminal) on the Mission Console page — supports `arm`, `disarm`, `mode <id> <MODE>`, `rtl`, `loiter`, `takeoff <id> <alt>`, `land`, `abort_all`, `formation <NAME> [s]`, `select <id>`, `connect <sim|live> [port] [baud]`, `disconnect`, `ports`, `status`, `help`. Up/down arrow history, quick-chip shortcuts.
- ✅ **Vehicle selector dropdown** in the top bar (Radix DropdownMenu) for explicit active-vehicle picking.
- ✅ **Connection Panel** on `/system` with SIM/LIVE toggle, port dropdown (USB, telemetry radio, Jetson TELEM2, SITL UDP, MAVProxy, TCP datalink), baud selector (8 options), CONNECT/DROP buttons. Driven by `/api/connection` + `/api/connection/ports`.
- ✅ **Sample videos** in CameraFeed with per-feed source picker (Drone Swarm, Boats Top-down, Road POV, Webcam) — videos try first, image fallback on error. RT-DETR overlays render on either.
- ✅ **Merged tab `/ops` (Fleet Ops)** — KPI strip, rich Fleet Roster (one row per VTOL with mode, alt, spd, gps, link, battery bar + ARM/RTL/LOI/DIS), dual cameras, gimbal control, RT-DETR detection log, formation control.
- ✅ **Mission page** — ArduPilot command palette: NAV (TAKEOFF, WAYPOINT, SPLINE_WAYPOINT, LOITER_UNLIM/TIME/TURNS/TO_ALT, RTL, LAND, VTOL_TAKEOFF, VTOL_LAND, DO_VTOL_TRANSITION), DO (DO_SET_ROI, DO_SET_SERVO, DO_DIGICAM_CONTROL, DO_MOUNT_CONTROL, DO_CHANGE_SPEED, DO_JUMP, DO_GUIDED_LIMITS), COND (CONDITION_DELAY/DISTANCE/YAW). Each row has lat/lon/alt + P1-P4 plus up/down/duplicate/remove. Dual cameras at the bottom.
- ✅ **System page** — always-on; full architecture SVG, Pixhawk (vibration X/Y/Z, clipping, EKF, FW), Jetson (CPU/GPU/RAM/temp/tegra_power/uptime), Fleet summary, MAVLink (counters per message type + last 15 stream entries), RT-DETR (classes enabled), Geo (Sofia).
- ✅ **Docs page** — 14 sections, ToC sidebar, Hardware BOM table, Pixhawk↔Jetson wiring + ArduPilot params + Jetson setup commands, Camera setup (GStreamer + RTSP + DO_MOUNT_CONTROL), SIM↔LIVE switching from UI/console/API, MAVLink/MAVROS integration with pymavlink stubs, ArduPilot mission command MAV_CMD reference table (21 commands), RT-DETR install steps (R18/R34/R50/R101 weights), REST API reference, console reference, operating procedure, failsafe params, troubleshooting.
- ✅ **Backend** — new `/api/connection` (GET/POST/disconnect/ports), `/api/console/execute` (+ history), `/api/mission/reset`. `system/status` now includes vibration, clipping, tegra_power_w, uptime_h, mavlink.counters, mavlink.recent, rt_detr.inference_ms, rt_detr.classes_enabled, fleet.size/ok/warn/crit, geo.{home_lat, home_lon, region}.
- ✅ Adapter exposes runtime `connect(mode, port, baud)` — clean seam for real pymavlink hookup.
- ✅ **58/58 pytest** (39 new IRIS OPS + 19 legacy regression) + 100% frontend smoke.

## Backlog
- **P1** Real WebSocket telemetry (replace 1.5 s polling).
- **P1** Map click-to-add-waypoint + drag-reorder + ArduPilot `.plan` import/export.
- **P1** Pymavlink connect() wired through `MAVLINK_DEVICE` env, full HEARTBEAT/SYS_STATUS/ATTITUDE/GLOBAL_POSITION_INT parsing.
- **P2** Pre-flight checklist drawer (battery >X, GPS RTK lock, EKF healthy).
- **P2** Recharts timeseries (battery, altitude) in telemetry panel.
- **P2** Mission replay timeline (after-action scrub).
- **P3** Multi-tenant org with role-based abort permission.
- **P3** Replace native `<option>` UIs with shadcn Select to silence hydration warning.
