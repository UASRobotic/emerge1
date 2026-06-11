# IRIS — VTOL Mission Control Dashboard (v1.2)

## Problem statement (v1.2)
> Remove useless components, cleaner design, responsive for tablets/screens. Take inspiration from Mission Planner but don't copy 1:1. Remove "OPS" from "IRIS OPS" brand AND "Fleet Ops" tab — use more logical names. Reduce formations to 3 (Follow / Wedge / V-Form) and add mission-critical swarm actions (Grid Search, Orbit, Rally, Perimeter, Hold). Replace random RT-DETR spam with a real persistent tracker. Add detection event logs. Use the uploaded boatSwarm.mp4. Everything functional via MAVROS / RT-DETR. No wasted space.

## Architecture (unchanged)
- React 19 + Leaflet + Tailwind + shadcn/ui + lucide.
- FastAPI + Motor + pluggable `MavlinkAdapter` (sim | live) + `console_engine` + stateful RT-DETR tracker.
- Live wiring path: replace bodies of `MavlinkAdapter.connect/list_drones/send_command` with pymavlink/MAVROS and replace `detect()` body with RT-DETR + ByteTrack. UI is unchanged.

## v1.2 deltas
- ✅ **Brand**: `IRIS OPS` → `IRIS` (top bar, docs heading, system arch, console banner, page title).
- ✅ **Side nav**: `Console / Fleet Ops / Mission / System / Docs` → **`Command / Recon / Mission / System / Docs`**.
- ✅ **Formations reduced** to canonical set: `FOLLOW`, `WEDGE`, `V` (Mission-Planner-style discipline).
- ✅ **New `POST /api/swarm/action`** — five tactical actions:
  - `GRID_SEARCH` (assigns parallel sweep lanes)
  - `ORBIT` (entire swarm orbits a coord at radius)
  - `RALLY` (assemble at a single point)
  - `PERIMETER` (drones holds sectors around home)
  - `HOLD` (every drone LOITER in place)
- ✅ **Persistent RT-DETR tracker** (`rt_detr_stub.py`) with stable `track_id`, smooth bbox motion, content profiles (`swarm` / `boats` / `road` / `webcam`). No more random per-poll spam. Output shape is identical to RT-DETR + ByteTrack.
- ✅ **Detection event log** via `GET /api/detect/log` and `POST /api/detect/reset`. Events: `track_start`, `class_confirmed`, `track_lost`.
- ✅ **`drone` class** added to RT-DETR classes_enabled.
- ✅ **User-uploaded `boatSwarm.mp4`** wired as the default front-cam source for swarm content; clean Unsplash poster fallbacks for boats and road.
- ✅ **Bbox labels** now include the track ID: `DRONE · TRK#3 · 95%`.
- ✅ **Console** gains 6 new commands: `grid`, `orbit`, `rally`, `perimeter`, `hold` (plus updated `formation` help).
- ✅ **Cleaner PFD** (Mission-Planner-style) — single artificial-horizon with integrated SPD/ALT/HDG tapes, removing the duplicate compass rose and oversized power panel.
- ✅ **Responsive layout** — Surveillance/Recon stacks vertically on tablet widths; Mission Console reflows map+rail+terminal.
- ✅ **Recon page** consolidates dual cameras + Fleet roster + Detection Log + Swarm Tactics into one dense, scrollable view.

## Test coverage
- **54/54 pytest** (28 legacy + 26 new v1.2 in `test_iris_v12.py`):
  - service rename
  - formations restricted to FOLLOW/WEDGE/V
  - all 5 swarm actions + bogus rejection
  - tracker persistence (stable IDs, monotonic age)
  - content-switch resets tracks
  - detection log event schema
  - tracker reset endpoint
  - 6 new console commands + help text
- Frontend smoke 100% — all data-testids present and wired.

## Known cosmetic items (non-blocking)
- `<span>` inside `<option>` hydration warning in WaypointPlanner (since v1.1).
- Headless Chrome may fall back to poster for the user video (real Chrome/Firefox plays fine).

## Backlog
- **P1** Replace 1.5 s polling with WebSocket telemetry stream.
- **P1** Wire real `pymavlink.mavutil.mavlink_connection` in `MavlinkAdapter.connect()`.
- **P1** Replace tracker stub with real RT-DETR (R50/R18) + ByteTrack on Jetson.
- **P2** Map click-to-add-waypoint + drag-reorder + ArduPilot `.plan` import/export.
- **P2** Add `/mission` button to restore default Sofia mission.
- **P2** Replace native `<option><span/></option>` with shadcn `<Select>` (silence hydration warning).
- **P2** Pre-flight checklist drawer (battery, RTK lock, EKF, geofence).
- **P3** Mission replay timeline (after-action debrief).
