import { Panel } from "../components/common/Panel";
import { BookOpen, Github, Cpu, Radio } from "lucide-react";

function CodeBlock({ children, lang = "bash" }) {
    return (
        <pre className="panel-elev overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
            <code>{children}</code>
        </pre>
    );
}

function Section({ id, title, children }) {
    return (
        <section id={id} className="mb-8">
            <div className="mb-3 flex items-center gap-2 border-b border-[#1E2430] pb-2">
                <span className="h-1.5 w-1.5 bg-cyan-400" />
                <h2 className="font-display text-lg uppercase tracking-[0.15em] text-slate-100">
                    {title}
                </h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-300">{children}</div>
        </section>
    );
}

export default function Documentation() {
    return (
        <div className="h-full overflow-y-auto p-6">
            <div className="mx-auto max-w-4xl">
                <header className="mb-6">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                        <BookOpen className="h-3 w-3" /> Operator manual · v1.0
                    </div>
                    <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-50">
                        MINERVA <span className="text-cyan-400">C2</span> · Documentation
                    </h1>
                    <p className="mt-2 max-w-2xl text-slate-400">
                        VTOL mission planning, dual-camera surveillance and AI object recognition
                        for ArduPilot-based platforms running Pixhawk Cube+ &amp; Jetson Orin NX
                        companion compute.
                    </p>
                </header>

                <Section id="overview" title="01 · Overview">
                    <p>
                        MINERVA is a tactical command &amp; control web dashboard inspired by Stark&apos;s
                        Minerva C2. It speaks MAVLink/MAVROS to the autopilot and runs RT-DETR on
                        the onboard Jetson for live object recognition (cars, planes, boats and
                        more). The frontend is React + Leaflet; the backend is FastAPI + MongoDB
                        with a pluggable <code className="text-cyan-300">MavlinkAdapter</code> that
                        ships in <strong>SIM</strong> mode and is ready to be flipped to{" "}
                        <strong>LIVE</strong>.
                    </p>
                </Section>

                <Section id="arch" title="02 · System Architecture">
                    <p>
                        See the <a href="/system" className="text-cyan-300 underline">System</a>{" "}
                        page for the live block diagram. Data path:
                    </p>
                    <CodeBlock>
{`GCS (Browser, MINERVA)
   │  REST + WebSocket (HTTPS)
   ▼
FastAPI backend (/app/backend)
   │  MavlinkAdapter (sim | live)
   ▼
MAVProxy / mavros_node on Jetson Orin NX
   │  MAVLink v2 over UART / USB
   ▼
Pixhawk Cube+ — ArduCopter / ArduPlane (VTOL)
   ├─ ESC / Servos / VTOL tilt
   ├─ GPS RTK · IMU · Compass
   └─ Telemetry radio  ←  GCS
Jetson Orin NX also:
   ├─ CSI front camera  → RT-DETR
   └─ EO/IR gimbal cam  → RT-DETR`}
                    </CodeBlock>
                </Section>

                <Section id="mavlink" title="03 · MAVLink / MAVROS Integration">
                    <p>
                        The backend ships in <code className="text-cyan-300">sim</code> mode by
                        default. To bind to a real autopilot, flip the adapter to live:
                    </p>
                    <CodeBlock>{`# backend/.env
MAVLINK_MODE=live
MAVLINK_DEVICE=/dev/ttyTHS1
MAVLINK_BAUD=921600`}</CodeBlock>
                    <p>
                        Then implement the methods in{" "}
                        <code className="text-cyan-300">backend/mavlink_adapter.py</code> using{" "}
                        <code className="text-cyan-300">pymavlink</code> or{" "}
                        <code className="text-cyan-300">mavros_msgs</code> (ROS&nbsp;2):
                    </p>
                    <CodeBlock lang="python">{`from pymavlink import mavutil

class MavlinkAdapter:
    def __init__(self):
        self.conn = mavutil.mavlink_connection(
            os.environ["MAVLINK_DEVICE"],
            baud=int(os.environ.get("MAVLINK_BAUD", 921600)),
        )
        self.conn.wait_heartbeat()

    def list_drones(self):
        # Iterate connected systems, request:
        # HEARTBEAT, SYS_STATUS, GLOBAL_POSITION_INT,
        # VFR_HUD, ATTITUDE, GPS_RAW_INT, BATTERY_STATUS
        ...

    def send_command(self, drone_id, cmd, params=None):
        # MAV_CMD_COMPONENT_ARM_DISARM
        # MAV_CMD_NAV_RETURN_TO_LAUNCH
        # MAV_CMD_DO_SET_MODE
        ...`}</CodeBlock>
                    <p>
                        Standard MAVROS topics used by the UI mapping layer:
                    </p>
                    <CodeBlock>{`/mavros/state               → arm / mode
/mavros/global_position/global   → lat / lon / alt (AMSL)
/mavros/local_position/pose      → pose
/mavros/battery                  → battery %
/mavros/gpsstatus/gps1/raw       → fix type, satellites
/mavros/setpoint_position/global → command setpoint
/mavros/mission/push             → upload waypoints
/mavros/cmd/arming               → arm/disarm srv
/mavros/cmd/command              → MAV_CMD_*`}</CodeBlock>
                </Section>

                <Section id="rtdetr" title="04 · RT-DETR Object Recognition">
                    <p>
                        RT-DETR (Real-Time DEtection TRansformer,{" "}
                        <a
                            href="https://github.com/lyuwenyu/RT-DETR"
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-300 underline inline-flex items-center gap-1"
                        >
                            <Github className="h-3 w-3" /> lyuwenyu/RT-DETR
                        </a>
                        ) is the on-device detector. The dashboard ships with a stub at{" "}
                        <code className="text-cyan-300">backend/rt_detr_stub.py</code> that returns
                        synthetic detections compatible with the real model output shape.
                    </p>
                    <p>To wire in the real model on the Jetson:</p>
                    <CodeBlock>{`# On the Jetson (JetPack 6.x):
sudo apt install -y python3-pip libopenblas-dev
pip3 install torch torchvision  # NVIDIA-built wheels
pip3 install onnxruntime-gpu opencv-python

git clone https://github.com/lyuwenyu/RT-DETR
cd RT-DETR/rtdetr_pytorch

# Download weights, e.g. rtdetr_r50vd_6x_coco
wget https://github.com/lyuwenyu/storage/releases/download/v0.1/rtdetr_r50vd_6x_coco_from_paddle.pth`}</CodeBlock>
                    <CodeBlock lang="python">{`# Replace rt_detr_stub.py "detect()" with a real inferencer:

import cv2, torch
from rtdetr_pytorch.tools.infer import build_model

model = build_model(
    "configs/rtdetr/rtdetr_r50vd_6x_coco.yml",
    weights="rtdetr_r50vd_6x_coco_from_paddle.pth",
    device="cuda:0",
)

ALLOWED = {"car", "truck", "bus", "boat", "airplane",
           "helicopter", "person"}

def detect(frame_bgr, source="front"):
    outputs = model(frame_bgr)
    return [
        {"class": name, "confidence": float(score),
         "bbox": bbox.tolist(), "source": source}
        for name, score, bbox in outputs
        if name in ALLOWED and score > 0.5
    ]`}</CodeBlock>
                    <p>
                        The HTTP contract (<code className="text-cyan-300">POST /api/detect</code>)
                        stays identical — the UI requires no changes.
                    </p>
                </Section>

                <Section id="api" title="05 · REST API Reference">
                    <CodeBlock>{`GET    /api/fleet                       list all drones + telemetry
GET    /api/fleet/{id}                  single vehicle telemetry
POST   /api/fleet/{id}/command          { "command": "ARM|DISARM|RTL|LOITER|AUTO|GUIDED" }

POST   /api/swarm/formation             { "formation": "LINE|WEDGE|DIAMOND|V|FOLLOW", "spacing": 30 }
POST   /api/swarm/abort                 RTL all units

GET    /api/system/status               pixhawk + jetson + mavlink + rt-detr health
POST   /api/detect                      { "source": "front|gimbal", "max_objects": 4 }

GET    /api/mission                     get waypoints
POST   /api/mission                     { "waypoints": [...] }  upload
POST   /api/mission/clear               drop all waypoints`}</CodeBlock>
                </Section>

                <Section id="ops" title="06 · Operating Procedure">
                    <ol className="list-decimal pl-6 space-y-1">
                        <li>Power-on Pixhawk &amp; Jetson; confirm GPS RTK lock and EKF healthy.</li>
                        <li>Open MINERVA → verify all 6 VTOLs visible in <em>Swarm Roster</em>.</li>
                        <li>Open <em>Mission</em> → upload waypoints (TAKEOFF → WAYPOINTS → LAND).</li>
                        <li>Set swarm <em>Formation</em>, execute.</li>
                        <li>Arm vehicles, switch to <em>AUTO</em>.</li>
                        <li>Monitor surveillance feeds &amp; RT-DETR detections.</li>
                        <li>Use <em>ABORT ALL</em> for immediate RTL of the entire flight.</li>
                    </ol>
                </Section>

                <Section id="safety" title="07 · Safety &amp; Geofence">
                    <p>
                        The map shows the active geofence polygon (dashed green). Vehicles breaching
                        the fence trigger a fence action defined by{" "}
                        <code className="text-cyan-300">FENCE_ACTION</code> (RTL by default). Hostile
                        and radar zones are visualised in red and amber respectively, sourced from
                        the threat database.
                    </p>
                </Section>

                <footer className="mt-12 border-t border-[#1E2430] pt-4 font-mono text-[10px] uppercase tracking-widest text-slate-600">
                    classification · unclassified ·· ofc use only ·· build 1.0.0 ·· minerva c2
                </footer>
            </div>
        </div>
    );
}
