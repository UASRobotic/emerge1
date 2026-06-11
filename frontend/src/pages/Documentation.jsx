import { BookOpen, Github, Cpu, Radio, Wrench, AlertTriangle } from "lucide-react";

function CodeBlock({ children }) {
    return (
        <pre className="panel-elev overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre">
            <code>{children}</code>
        </pre>
    );
}

function Section({ id, title, children }) {
    return (
        <section id={id} className="mb-10 scroll-mt-20">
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

function Toc() {
    const items = [
        ["overview", "01 · Overview"],
        ["hardware", "02 · Hardware Bill of Materials"],
        ["wiring", "03 · Pixhawk ↔ Jetson Wiring"],
        ["cameras", "04 · Camera Setup (CSI + Gimbal)"],
        ["software", "05 · Software Install (Jetson)"],
        ["sim-live", "06 · SIM ↔ LIVE Switching"],
        ["mavlink", "07 · MAVLink / MAVROS Integration"],
        ["mission", "08 · ArduPilot Mission Commands"],
        ["rtdetr", "09 · RT-DETR Object Recognition"],
        ["api", "10 · REST API Reference"],
        ["console", "11 · Command Console"],
        ["ops", "12 · Operating Procedure"],
        ["safety", "13 · Safety, Geofence, Failsafes"],
        ["troubleshooting", "14 · Troubleshooting"],
    ];
    return (
        <nav className="panel sticky top-2 max-h-[calc(100vh-120px)] overflow-y-auto p-3">
            <div className="label-tactical mb-2">Table of Contents</div>
            <ul className="space-y-1">
                {items.map(([id, label]) => (
                    <li key={id}>
                        <a
                            href={`#${id}`}
                            className="block border-l-2 border-transparent pl-2 font-mono text-[11px] text-slate-400 hover:border-cyan-400 hover:text-cyan-300"
                        >
                            {label}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

export default function Documentation() {
    return (
        <div className="h-full overflow-y-auto p-4">
            <div className="mx-auto grid max-w-7xl grid-cols-12 gap-4">
                <aside className="col-span-12 lg:col-span-3">
                    <Toc />
                </aside>

                <main className="col-span-12 lg:col-span-9">
                    <header className="mb-6">
                        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                            <BookOpen className="h-3 w-3" /> Operator &amp; Engineering Manual · v1.1
                        </div>
                        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-50">
                            IRIS <span className="text-cyan-400">OPS</span> · Documentation
                        </h1>
                        <p className="mt-2 max-w-2xl text-slate-400">
                            VTOL mission planning, dual-camera surveillance and AI object recognition
                            for ArduPilot platforms running Pixhawk Cube+ &amp; Jetson Orin NX.
                            Default AOR: Sofia, Bulgaria.
                        </p>
                    </header>

                    <Section id="overview" title="01 · Overview">
                        <p>
                            IRIS OPS is a tactical command &amp; control web dashboard for VTOL drone
                            swarms. It speaks MAVLink/MAVROS to the autopilot and runs RT-DETR on the
                            onboard Jetson for real-time recognition (cars, trucks, boats, planes,
                            helicopters, persons). The dashboard ships in <strong>SIMULATION</strong>{" "}
                            by default and is switchable to a <strong>LIVE</strong> Pixhawk connection
                            with a single click.
                        </p>
                        <ul className="list-disc pl-6 text-slate-400">
                            <li>Frontend: React 19, Leaflet (OSM tiles), Tailwind, lucide-react.</li>
                            <li>Backend: FastAPI + pluggable <code className="text-cyan-300">MavlinkAdapter</code>.</li>
                            <li>Telemetry path: GCS → REST → Adapter → MAVLink → Pixhawk → ESCs/Sensors.</li>
                            <li>Vision path: Camera → Jetson → RT-DETR → <code className="text-cyan-300">/api/detect</code> → bounding-box overlays.</li>
                        </ul>
                    </Section>

                    <Section id="hardware" title="02 · Hardware Bill of Materials">
                        <table className="w-full panel-elev font-mono text-[11px]">
                            <thead className="bg-[#0E1116] text-slate-400">
                                <tr className="border-b border-[#1E2430]">
                                    <th className="px-2 py-1 text-left">PART</th>
                                    <th className="px-2 py-1 text-left">MODEL</th>
                                    <th className="px-2 py-1 text-left">NOTES</th>
                                </tr>
                            </thead>
                            <tbody className="text-slate-300">
                                {[
                                    ["Autopilot", "Pixhawk Cube Orange+", "Triple-redundant IMU, ArduPlane VTOL FW"],
                                    ["Companion", "NVIDIA Jetson Orin NX 16GB", "JetPack 6.x, MAVROS, RT-DETR"],
                                    ["GPS / Compass", "Here3+ (u-blox F9P)", "RTK, dual-band L1/L2"],
                                    ["Telemetry Radio", "RFD900x or Holybro SiK", "57600 / 921600 baud"],
                                    ["RC Receiver", "FrSky R9 Slim+ / CRSF Nano", "Long-range failsafe"],
                                    ["ESCs", "Hobbywing X-Rotor / T-Motor Flame", "DShot600 / BLHeli32"],
                                    ["Front Camera", "Arducam IMX477 CSI", "1080p30, low-latency MIPI"],
                                    ["EO/IR Gimbal", "SIYI A8 mini / Z10F", "30× zoom, SBUS+UART control"],
                                    ["Power Module", "Mauch 200A HV", "Voltage + current logging"],
                                    ["VTOL Tilt Servos", "Volz DA22 / KST X10", "Heavy-duty digital"],
                                ].map((r) => (
                                    <tr key={r[0]} className="border-b border-[#0E1116]">
                                        {r.map((c, i) => (
                                            <td key={i} className="px-2 py-1">{c}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Section>

                    <Section id="wiring" title="03 · Pixhawk ↔ Jetson Wiring">
                        <p>Connect Pixhawk <strong>TELEM2</strong> to Jetson UART:</p>
                        <CodeBlock>{`Pixhawk TELEM2 pinout (DF13-6 / JST-GH-6):
  Pin 1   5V        →  do NOT connect (Jetson powers itself)
  Pin 2   TX (out)  →  Jetson UART RX  (e.g. /dev/ttyTHS1, pin 10)
  Pin 3   RX (in)   →  Jetson UART TX                       (pin  8)
  Pin 4   CTS       →  unused
  Pin 5   RTS       →  unused
  Pin 6   GND       →  Jetson GND                           (pin  6)

ArduPilot params (set in Mission Planner / IRIS console):
  SERIAL2_PROTOCOL = 2        # MAVLink 2
  SERIAL2_BAUD     = 921       # 921600
  BRD_SER2_RTSCTS  = 0
  LOG_BACKEND_TYPE = 3         # File + MAVLink`}</CodeBlock>

                        <p>Then on the Jetson:</p>
                        <CodeBlock>{`sudo systemctl stop nvgetty
sudo systemctl disable nvgetty
sudo usermod -aG dialout $USER
sudo chmod 666 /dev/ttyTHS1
# verify
ls -l /dev/ttyTHS1
mavproxy.py --master=/dev/ttyTHS1 --baud=921600`}</CodeBlock>
                    </Section>

                    <Section id="cameras" title="04 · Camera Setup (CSI + Gimbal)">
                        <p><strong>Front CSI (IMX477) on Jetson:</strong></p>
                        <CodeBlock>{`# verify camera detected
v4l2-ctl --list-devices
# stream via GStreamer (NVMM zero-copy)
gst-launch-1.0 nvarguscamerasrc \\
   ! 'video/x-raw(memory:NVMM),width=1920,height=1080,framerate=30/1' \\
   ! nvvidconv ! 'video/x-raw,format=BGRx' \\
   ! videoconvert ! 'video/x-raw,format=BGR' \\
   ! appsink

# Python OpenCV pipeline (used by RT-DETR worker)
import cv2
PIPE = (
  "nvarguscamerasrc sensor-id=0 ! "
  "video/x-raw(memory:NVMM),width=1920,height=1080,framerate=30/1 ! "
  "nvvidconv ! video/x-raw,format=BGRx ! videoconvert ! "
  "video/x-raw,format=BGR ! appsink"
)
cap = cv2.VideoCapture(PIPE, cv2.CAP_GSTREAMER)`}</CodeBlock>

                        <p><strong>SIYI A8 / Z10F gimbal:</strong></p>
                        <CodeBlock>{`# Power gimbal from clean 12V (BEC, not Jetson rail)
# Control: TTL UART to Pixhawk AUX-OUT or Jetson UART
# Video:   HDMI or Ethernet RTSP (rtsp://192.168.144.25:8554/main.264)

# Get RTSP video into RT-DETR:
ffmpeg -rtsp_transport tcp -i rtsp://192.168.144.25:8554/main.264 \\
       -f v4l2 /dev/video10

# MAVLink mount control (DO_MOUNT_CONTROL, MAV_CMD #205):
#   param1=pitch, param2=roll, param3=yaw, param4=mode`}</CodeBlock>
                    </Section>

                    <Section id="software" title="05 · Software Install (Jetson)">
                        <CodeBlock>{`# Base
sudo apt update && sudo apt install -y python3-pip git \\
  ros-humble-mavros ros-humble-mavros-extras
sudo geographiclib-get-geoids egm96-5

# Python deps
pip3 install pymavlink fastapi uvicorn opencv-python motor pydantic

# Bring up MAVROS
ros2 launch mavros apm.launch fcu_url:=/dev/ttyTHS1:921600

# Bring up IRIS OPS backend
cd /opt/iris-ops/backend
MAVLINK_MODE=live MAVLINK_DEVICE=/dev/ttyTHS1 MAVLINK_BAUD=921600 \\
  uvicorn server:app --host 0.0.0.0 --port 8001`}</CodeBlock>
                    </Section>

                    <Section id="sim-live" title="06 · SIM ↔ LIVE Switching">
                        <p>The adapter exposes a runtime switch — there is no need to restart the
                        backend to flip modes. From the dashboard, open the <strong>System</strong>{" "}
                        page and use <em>Datalink · Connection</em>:</p>
                        <ul className="list-disc pl-6">
                            <li><strong>SIMULATION</strong> — synthetic 6-VTOL fleet around Sofia.</li>
                            <li><strong>LIVE</strong> — bind to <code className="text-cyan-300">/dev/ttyACM0</code>, <code className="text-cyan-300">/dev/ttyUSB0</code>, <code className="text-cyan-300">/dev/ttyTHS1</code>, or a UDP/TCP endpoint (<code className="text-cyan-300">udp:127.0.0.1:14550</code> for SITL).</li>
                        </ul>
                        <p>You can also drive it from the in-app console:</p>
                        <CodeBlock>{`> ports
> connect live /dev/ttyACM0 115200
> connect sim
> disconnect`}</CodeBlock>
                        <p>Or by API:</p>
                        <CodeBlock>{`curl -X POST $API/api/connection \\
  -H 'Content-Type: application/json' \\
  -d '{"mode":"live","port":"/dev/ttyACM0","baud":115200}'`}</CodeBlock>
                    </Section>

                    <Section id="mavlink" title="07 · MAVLink / MAVROS Integration">
                        <p>Replace the body of <code className="text-cyan-300">MavlinkAdapter.connect()</code> and friends with real pymavlink calls:</p>
                        <CodeBlock>{`from pymavlink import mavutil

class MavlinkAdapter:
    def connect(self, mode, port=None, baud=None):
        if mode != "live":
            return self._sim_connect()
        self.conn = mavutil.mavlink_connection(port, baud=baud or 921600)
        self.conn.wait_heartbeat(timeout=5)
        self.connection_state = "connected"
        return {"ok": True, "state": self.state()}

    def list_drones(self):
        # Request streams once
        self.conn.mav.request_data_stream_send(
            self.conn.target_system, self.conn.target_component,
            mavutil.mavlink.MAV_DATA_STREAM_ALL, 4, 1,
        )
        # Drain & aggregate latest messages per system
        # HEARTBEAT, SYS_STATUS, GLOBAL_POSITION_INT, VFR_HUD,
        # ATTITUDE, GPS_RAW_INT, BATTERY_STATUS
        ...

    def send_command(self, drone_id, cmd, params=None):
        # MAV_CMD_COMPONENT_ARM_DISARM (400) — ARM=1, DISARM=0
        # MAV_CMD_NAV_RETURN_TO_LAUNCH (20)
        # MAV_CMD_DO_SET_MODE (176) + MAV_MODE_FLAG_CUSTOM_MODE_ENABLED
        ...`}</CodeBlock>
                        <p>Common MAVROS topics:</p>
                        <CodeBlock>{`/mavros/state                   → arm + mode
/mavros/global_position/global  → lat/lon/alt (AMSL)
/mavros/local_position/pose     → ENU pose
/mavros/battery                 → SoC, voltage
/mavros/gpsstatus/gps1/raw      → fix type, satellites
/mavros/imu/data                → quaternion + ang vel
/mavros/setpoint_position/global → command setpoint
/mavros/mission/push (srv)      → upload waypoints
/mavros/cmd/arming (srv)        → arm/disarm
/mavros/cmd/command (srv)       → any MAV_CMD_*`}</CodeBlock>
                    </Section>

                    <Section id="mission" title="08 · ArduPilot Mission Commands">
                        <p>The mission planner accepts the standard ArduPilot superset. Each item
                        has 4 generic params (P1-P4) plus lat/lon/alt:</p>
                        <table className="w-full panel-elev font-mono text-[11px]">
                            <thead className="bg-[#0E1116] text-slate-400">
                                <tr className="border-b border-[#1E2430]">
                                    <th className="px-2 py-1 text-left">GROUP</th>
                                    <th className="px-2 py-1 text-left">COMMAND</th>
                                    <th className="px-2 py-1 text-left">MAV_CMD</th>
                                    <th className="px-2 py-1 text-left">USE</th>
                                </tr>
                            </thead>
                            <tbody className="text-slate-300">
                                {[
                                    ["NAV", "TAKEOFF", "22", "VTOL/Plane takeoff to alt"],
                                    ["NAV", "WAYPOINT", "16", "Fly through point"],
                                    ["NAV", "SPLINE_WAYPOINT", "82", "Smooth spline pass"],
                                    ["NAV", "LOITER_UNLIM", "17", "Loiter forever"],
                                    ["NAV", "LOITER_TIME", "19", "Loiter N seconds"],
                                    ["NAV", "LOITER_TURNS", "18", "Loiter N turns"],
                                    ["NAV", "RTL", "20", "Return to launch"],
                                    ["NAV", "LAND", "21", "Land at point"],
                                    ["NAV", "VTOL_TAKEOFF", "84", "Quad → FW transition + climb"],
                                    ["NAV", "VTOL_LAND", "85", "FW → Quad transition + land"],
                                    ["NAV", "DO_VTOL_TRANSITION", "3000", "Force transition (3=FW, 4=MC)"],
                                    ["DO", "DO_SET_ROI", "201", "Point camera at lat/lon/alt"],
                                    ["DO", "DO_SET_SERVO", "183", "Set PWM on AUX servo"],
                                    ["DO", "DO_DIGICAM_CONTROL", "203", "Trigger camera shutter"],
                                    ["DO", "DO_MOUNT_CONTROL", "205", "Move gimbal to pitch/roll/yaw"],
                                    ["DO", "DO_CHANGE_SPEED", "178", "Change cruise airspeed"],
                                    ["DO", "DO_JUMP", "177", "Jump to mission index"],
                                    ["DO", "DO_GUIDED_LIMITS", "222", "Set guided-mode limits"],
                                    ["COND", "CONDITION_DELAY", "112", "Wait N seconds"],
                                    ["COND", "CONDITION_DISTANCE", "114", "Wait for distance"],
                                    ["COND", "CONDITION_YAW", "115", "Reach target yaw"],
                                ].map((r) => (
                                    <tr key={r[1]} className="border-b border-[#0E1116]">
                                        <td className="px-2 py-1 text-cyan-300">{r[0]}</td>
                                        <td className="px-2 py-1">{r[1]}</td>
                                        <td className="px-2 py-1 text-amber-300">{r[2]}</td>
                                        <td className="px-2 py-1 text-slate-400">{r[3]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Section>

                    <Section id="rtdetr" title="09 · RT-DETR Object Recognition">
                        <p>
                            RT-DETR (Real-Time DEtection TRansformer,{" "}
                            <a href="https://github.com/lyuwenyu/RT-DETR" target="_blank" rel="noreferrer" className="text-cyan-300 underline inline-flex items-center gap-1">
                                <Github className="h-3 w-3" /> lyuwenyu/RT-DETR
                            </a>) is the on-device detector. The dashboard&apos;s detection feed works
                            identically in SIM and LIVE — only the backing inference call changes.
                        </p>
                        <CodeBlock>{`# On the Jetson (JetPack 6.x, CUDA 12.x):
sudo apt install -y python3-pip libopenblas-dev
pip3 install --extra-index-url \\
    https://download.pytorch.org/whl/cu121 torch torchvision
pip3 install onnxruntime-gpu opencv-python pycocotools

git clone https://github.com/lyuwenyu/RT-DETR
cd RT-DETR/rtdetr_pytorch

# Download weights — pick one:
#  rtdetr_r18vd_dec3_6x_coco       (fast, 53.1 AP)
#  rtdetr_r34vd_dec4_6x_coco       (54.8 AP)
#  rtdetr_r50vd_6x_coco            (53.1 AP, default)
#  rtdetr_r101vd_6x_coco           (55.3 AP)
wget https://github.com/lyuwenyu/storage/releases/download/v0.1/rtdetr_r50vd_6x_coco_from_paddle.pth`}</CodeBlock>
                        <CodeBlock>{`# backend/rt_detr_stub.py  →  replace detect() body:
import cv2, torch
from rtdetr_pytorch.tools.infer import build_model

model = build_model(
    "configs/rtdetr/rtdetr_r50vd_6x_coco.yml",
    weights="rtdetr_r50vd_6x_coco_from_paddle.pth",
    device="cuda:0",
)

ALLOWED = {"car", "truck", "bus", "boat",
           "airplane", "helicopter", "person"}

def detect(frame_bgr, source="front"):
    outputs = model(frame_bgr)  # list[(class, score, bbox)]
    return [
        {"class": c, "confidence": float(s),
         "bbox": b.tolist(), "source": source}
        for c, s, b in outputs
        if c in ALLOWED and s > 0.5
    ]`}</CodeBlock>
                        <p>Capture pipeline tying CSI camera, RTSP gimbal and RT-DETR:</p>
                        <CodeBlock>{`# /opt/iris-ops/rt_detr_worker.py
import cv2, time, requests
from rt_detr_stub import detect

CAM_FRONT  = "nvarguscamerasrc sensor-id=0 ! ... ! appsink"
CAM_GIMBAL = "rtspsrc location=rtsp://192.168.144.25:8554/main.264 ! ... ! appsink"
sources = {"front": cv2.VideoCapture(CAM_FRONT, cv2.CAP_GSTREAMER),
           "gimbal": cv2.VideoCapture(CAM_GIMBAL, cv2.CAP_GSTREAMER)}

while True:
    for name, cap in sources.items():
        ok, frame = cap.read()
        if not ok: continue
        dets = detect(frame, source=name)
        requests.post("http://127.0.0.1:8001/api/detect/ingest",
                      json={"source": name, "detections": dets})
    time.sleep(0.04)`}</CodeBlock>
                    </Section>

                    <Section id="api" title="10 · REST API Reference">
                        <CodeBlock>{`GET    /api/                            health, mode
GET    /api/fleet                       list drones + telemetry
GET    /api/fleet/{id}                  one vehicle
POST   /api/fleet/{id}/command          {command:"ARM|DISARM|RTL|...", params:{...}}

POST   /api/swarm/formation             {formation:"LINE|WEDGE|DIAMOND|V|FOLLOW|BOX", spacing}
POST   /api/swarm/abort                 RTL all

GET    /api/system/status               pixhawk + jetson + mavlink + rt-detr
GET    /api/connection                  current adapter state
POST   /api/connection                  {mode:"sim|live", port, baud}
POST   /api/connection/disconnect       drop datalink
GET    /api/connection/ports            list available endpoints

POST   /api/detect                      {source:"front|gimbal", classes?, max_objects?}

GET    /api/mission                     list waypoints
POST   /api/mission                     {waypoints:[...]}
POST   /api/mission/clear               clear
POST   /api/mission/reset               restore default Sofia mission

POST   /api/console/execute             {cmd:"arm V-01"}
GET    /api/console/history             last 100 lines`}</CodeBlock>
                    </Section>

                    <Section id="console" title="11 · Command Console">
                        <p>The Mission Console embeds a MAVProxy-style terminal. Supported:</p>
                        <CodeBlock>{`arm <id>               arm vehicle
disarm <id>            disarm
mode <id> <MODE>       set flight mode  (AUTO/GUIDED/RTL/LOITER/QHOVER/...)
rtl <id>               return to launch
loiter <id>            LOITER
takeoff <id> <alt>     arm + GUIDED + climb
land <id>              LAND
abort_all              RTL all vehicles
formation <NAME> [s]   apply formation
select <id>            select active vehicle (UI)
connect <sim|live> [port] [baud]
disconnect
ports                  list serial / UDP / TCP endpoints
status                 connection + fleet summary
help                   show all commands`}</CodeBlock>
                        <p>Press <code>↑</code> / <code>↓</code> to walk the command history.</p>
                    </Section>

                    <Section id="ops" title="12 · Operating Procedure">
                        <ol className="list-decimal pl-6 space-y-1">
                            <li>Power up Pixhawk + Jetson; confirm GPS RTK lock + EKF HEALTHY.</li>
                            <li>Open IRIS OPS → System → confirm <em>Datalink</em> shows your mode.</li>
                            <li>Console → confirm 6 VTOLs in the fleet roster.</li>
                            <li>Mission tab → pick command (TAKEOFF, WAYPOINT, LOITER_TIME, …) → upload.</li>
                            <li>Fleet Ops → set formation (Wedge / Diamond / V) → EXECUTE.</li>
                            <li>Switch all vehicles to <em>AUTO</em>.</li>
                            <li>Monitor Front + Gimbal cameras and RT-DETR detection log.</li>
                            <li>Use <em>ABORT ALL</em> for an immediate RTL of the entire flight.</li>
                        </ol>
                    </Section>

                    <Section id="safety" title="13 · Safety, Geofence, Failsafes">
                        <p>Critical ArduPilot params for VTOL operations:</p>
                        <CodeBlock>{`# Geofence
FENCE_ENABLE       1
FENCE_TYPE         7    # alt+circle+polygon
FENCE_ACTION       1    # RTL on breach
FENCE_ALT_MAX      200  # AGL ceiling
FENCE_RADIUS       1000 # geofence radius

# Battery failsafe
BATT_FS_LOW_ACT    2    # RTL
BATT_FS_CRT_ACT    1    # LAND
BATT_LOW_VOLT     21.6  # cell-count × 3.6V
BATT_CRT_VOLT     20.4

# RC failsafe
THR_FAILSAFE       1
FS_LONG_ACTN       1    # RTL
FS_SHORT_ACTN      0    # continue

# GCS failsafe (link loss to IRIS OPS)
FS_GCS_ENABLE      1
FS_LONG_TIMEOUT    5`}</CodeBlock>
                    </Section>

                    <Section id="troubleshooting" title="14 · Troubleshooting">
                        <div className="space-y-2">
                            <div className="panel p-3">
                                <div className="flex items-center gap-2 text-amber-300">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span className="font-mono text-xs uppercase tracking-widest">No telemetry after switching to LIVE</span>
                                </div>
                                <ul className="mt-1 list-disc pl-6 text-slate-400">
                                    <li>Check <code className="text-cyan-300">ls /dev/tty*</code> on the Jetson — does the port exist?</li>
                                    <li>Confirm the baud matches Pixhawk&apos;s <code className="text-cyan-300">SERIAL2_BAUD</code>.</li>
                                    <li>If using a TELEM radio pair, verify both ends are on the same NET ID.</li>
                                    <li>Run <code className="text-cyan-300">mavproxy.py --master=/dev/ttyTHS1 --baud=921600</code> to confirm raw link.</li>
                                </ul>
                            </div>
                            <div className="panel p-3">
                                <div className="flex items-center gap-2 text-amber-300">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span className="font-mono text-xs uppercase tracking-widest">RT-DETR FPS is low</span>
                                </div>
                                <ul className="mt-1 list-disc pl-6 text-slate-400">
                                    <li>Switch to ONNX + TensorRT on Jetson: <code className="text-cyan-300">trtexec --onnx=rtdetr.onnx --saveEngine=rtdetr.plan --fp16</code>.</li>
                                    <li>Reduce input resolution to 640×640 (R18 backbone hits 60+ FPS on Orin NX).</li>
                                    <li>Verify Tegra is in MAXN mode: <code className="text-cyan-300">sudo nvpmodel -m 0 &amp;&amp; sudo jetson_clocks</code>.</li>
                                </ul>
                            </div>
                            <div className="panel p-3">
                                <div className="flex items-center gap-2 text-amber-300">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span className="font-mono text-xs uppercase tracking-widest">Gimbal not responding to DO_MOUNT_CONTROL</span>
                                </div>
                                <ul className="mt-1 list-disc pl-6 text-slate-400">
                                    <li>Set <code className="text-cyan-300">MNT1_TYPE</code> to your gimbal protocol (SIYI = 8).</li>
                                    <li>Wire SIYI A8 control line to a free Pixhawk UART (e.g. TELEM1 if free).</li>
                                    <li>In IRIS OPS console: <code className="text-cyan-300">mode V-01 GUIDED</code> first.</li>
                                </ul>
                            </div>
                        </div>
                    </Section>

                    <footer className="mt-12 border-t border-[#1E2430] pt-4 font-mono text-[10px] uppercase tracking-widest text-slate-600">
                        classification · unclassified ·· ofc use only ·· build 1.1.0 ·· iris ops · sofia aor
                    </footer>
                </main>
            </div>
        </div>
    );
}
