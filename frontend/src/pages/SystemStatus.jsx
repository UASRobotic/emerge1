import { useFleet } from "../store/fleet";
import { Panel, Stat, Pill } from "../components/common/Panel";
import { Cpu, HardDrive, Thermometer, Radio, Activity } from "lucide-react";

export default function SystemStatus() {
    const { system } = useFleet();

    if (!system) {
        return (
            <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
                ESTABLISHING TELEMETRY…
            </div>
        );
    }

    const { pixhawk, jetson, mavlink, rt_detr, mode } = system;

    return (
        <div className="grid h-full min-h-0 grid-cols-12 gap-2 p-2 overflow-auto">
            {/* Architecture diagram */}
            <div className="col-span-12 lg:col-span-7">
                <Panel title="System Architecture" accent="cyan" testid="sys-arch">
                    <svg viewBox="0 0 800 360" className="w-full">
                        {/* GCS */}
                        <g>
                            <rect x={30} y={30} width={150} height={70} fill="#0E1116" stroke="#00F0FF" />
                            <text x={105} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">GCS · MINERVA</text>
                            <text x={105} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">Web Dashboard</text>
                            <text x={105} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">REST · WebSocket</text>
                        </g>
                        {/* MAVLink */}
                        <line x1={180} y1={65} x2={310} y2={65} stroke="#FFAB00" strokeWidth={1.5} strokeDasharray="4 4"/>
                        <text x={245} y={55} textAnchor="middle" fill="#FFAB00" fontFamily="JetBrains Mono" fontSize="10">MAVLink · 433/915 MHz</text>
                        {/* Pixhawk */}
                        <g>
                            <rect x={310} y={30} width={170} height={70} fill="#0E1116" stroke="#00F0FF" />
                            <text x={395} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">PIXHAWK CUBE+</text>
                            <text x={395} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">{pixhawk.fw}</text>
                            <text x={395} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">EKF: {pixhawk.ekf}</text>
                        </g>
                        {/* Bus */}
                        <line x1={480} y1={65} x2={580} y2={65} stroke="#00F0FF" strokeWidth={1.5}/>
                        <text x={530} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="JetBrains Mono" fontSize="10">UART / USB</text>
                        {/* Jetson */}
                        <g>
                            <rect x={580} y={30} width={190} height={70} fill="#0E1116" stroke="#00FF66" />
                            <text x={675} y={55} textAnchor="middle" fill="#00FF66" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">JETSON ORIN NX</text>
                            <text x={675} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">MAVROS · ROS 2 Humble</text>
                            <text x={675} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">RT-DETR Inference</text>
                        </g>
                        {/* Cameras */}
                        <line x1={620} y1={100} x2={620} y2={170} stroke="#00FF66" strokeWidth={1}/>
                        <line x1={720} y1={100} x2={720} y2={170} stroke="#00FF66" strokeWidth={1}/>
                        <g>
                            <rect x={560} y={170} width={120} height={50} fill="#0E1116" stroke="#FFAB00" />
                            <text x={620} y={195} textAnchor="middle" fill="#FFAB00" fontFamily="Chakra Petch" fontSize="12">FRONT CAM</text>
                            <text x={620} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">CSI · 1080p30</text>
                        </g>
                        <g>
                            <rect x={680} y={170} width={120} height={50} fill="#0E1116" stroke="#FFAB00" />
                            <text x={740} y={195} textAnchor="middle" fill="#FFAB00" fontFamily="Chakra Petch" fontSize="12">GIMBAL EO/IR</text>
                            <text x={740} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">USB · 30x Zoom</text>
                        </g>
                        {/* Servo */}
                        <line x1={395} y1={100} x2={395} y2={170} stroke="#00F0FF" strokeWidth={1}/>
                        <g>
                            <rect x={310} y={170} width={170} height={50} fill="#0E1116" stroke="#00F0FF" />
                            <text x={395} y={195} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="12">ESC · SERVOS · VTOL TILT</text>
                            <text x={395} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">PWM · DShot600</text>
                        </g>
                        {/* GPS */}
                        <line x1={350} y1={30} x2={350} y2={5} stroke="#00FF66" strokeWidth={1}/>
                        <g>
                            <rect x={290} y={250} width={210} height={50} fill="#0E1116" stroke="#00FF66" />
                            <text x={395} y={275} textAnchor="middle" fill="#00FF66" fontFamily="Chakra Petch" fontSize="12">GPS RTK · COMPASS · IMU</text>
                            <text x={395} y={290} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">u-blox F9P · LIS3MDL · ICM-20689</text>
                        </g>
                        <line x1={395} y1={220} x2={395} y2={250} stroke="#00FF66" strokeWidth={1}/>
                        {/* Mode badge */}
                        <rect x={30} y={310} width={200} height={28} fill="#0E1116" stroke="#FFAB00"/>
                        <text x={130} y={329} textAnchor="middle" fill="#FFAB00" fontFamily="JetBrains Mono" fontSize="11">ADAPTER MODE: {mode.toUpperCase()}</text>
                    </svg>
                </Panel>
            </div>

            {/* Jetson */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-2">
                <Panel title="Pixhawk Cube+" accent="cyan" testid="sys-pixhawk">
                    <div className="p-3">
                        <Stat label="Firmware" value={pixhawk.fw} />
                        <Stat label="Board" value={pixhawk.board} />
                        <Stat label="EKF" value={pixhawk.ekf} accent="green" />
                        <Stat label="Armed Count" value={`${pixhawk.armed_count}`} accent="cyan" />
                    </div>
                </Panel>
                <Panel title="Jetson Orin NX" accent="green" testid="sys-jetson">
                    <div className="p-3">
                        <Stat label="Model" value={jetson.model} />
                        <Stat label="CPU" value={jetson.cpu.toFixed(1)} unit="%" accent={jetson.cpu > 80 ? "red" : "cyan"} />
                        <Stat label="GPU" value={jetson.gpu.toFixed(1)} unit="%" accent={jetson.gpu > 80 ? "red" : "cyan"} />
                        <Stat label="RAM" value={jetson.ram.toFixed(1)} unit="%" />
                        <Stat label="Temp" value={jetson.temp_c.toFixed(1)} unit="°C" accent={jetson.temp_c > 70 ? "red" : "amber"} />
                    </div>
                </Panel>
                <Panel title="MAVLink Datalink" accent="amber" testid="sys-mavlink">
                    <div className="p-3">
                        <Stat label="Messages /s" value={mavlink.msg_per_s} />
                        <Stat label="Latency" value={mavlink.latency_ms} unit="ms" accent={mavlink.latency_ms > 80 ? "red" : "cyan"} />
                        <Stat label="Link" value={mavlink.link_pct} unit="%" accent="cyan" />
                        <Stat label="Topic" value={mavlink.topic} />
                    </div>
                </Panel>
                <Panel title="RT-DETR" accent="red" testid="sys-detr">
                    <div className="p-3">
                        <Stat label="Model" value={rt_detr.model} />
                        <Stat label="Device" value={rt_detr.device} />
                        <Stat label="Inference" value={`${rt_detr.fps}`} unit="FPS" accent="cyan" />
                    </div>
                </Panel>
            </div>
        </div>
    );
}
