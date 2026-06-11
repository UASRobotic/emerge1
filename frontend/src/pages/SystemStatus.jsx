import { useFleet } from "../store/fleet";
import { Panel, Stat, Pill } from "../components/common/Panel";
import { ConnectionPanel } from "../components/system/ConnectionPanel";
import { ScrollArea } from "../components/ui/scroll-area";

function StatusRow({ label, value, accent = "white" }) {
    return <Stat label={label} value={value} accent={accent} />;
}

export default function SystemStatus() {
    const { system, drones } = useFleet();

    const pixhawk = system?.pixhawk;
    const jetson = system?.jetson;
    const mavlink = system?.mavlink;
    const rt_detr = system?.rt_detr;
    const fleet = system?.fleet;
    const mode = system?.mode ?? "—";

    return (
        <div className="grid h-full min-h-0 grid-cols-12 gap-2 overflow-auto p-2">
            {/* Connection panel (always-on, even before first telemetry tick) */}
            <div className="col-span-12">
                <ConnectionPanel />
            </div>

            {/* Architecture diagram */}
            <div className="col-span-12 lg:col-span-7">
                <Panel title="System Architecture" accent="cyan" testid="sys-arch">
                    <svg viewBox="0 0 800 380" className="w-full">
                        {/* GCS */}
                        <rect x={30} y={30} width={160} height={70} fill="#0E1116" stroke="#00F0FF" />
                        <text x={110} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">GCS · IRIS OPS</text>
                        <text x={110} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">Web Dashboard</text>
                        <text x={110} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">REST + WebSocket</text>

                        {/* Datalink */}
                        <line x1={190} y1={65} x2={320} y2={65} stroke="#FFAB00" strokeWidth={1.5} strokeDasharray="4 4" />
                        <text x={255} y={55} textAnchor="middle" fill="#FFAB00" fontFamily="JetBrains Mono" fontSize="10">MAVLink · 433/915 MHz</text>

                        {/* Pixhawk */}
                        <rect x={320} y={30} width={170} height={70} fill="#0E1116" stroke="#00F0FF" />
                        <text x={405} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">PIXHAWK CUBE+</text>
                        <text x={405} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">{pixhawk?.fw || "ArduPlane VTOL"}</text>
                        <text x={405} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">EKF: {pixhawk?.ekf || "HEALTHY"}</text>

                        <line x1={490} y1={65} x2={590} y2={65} stroke="#00F0FF" strokeWidth={1.5} />
                        <text x={540} y={55} textAnchor="middle" fill="#00F0FF" fontFamily="JetBrains Mono" fontSize="10">UART / USB</text>

                        {/* Jetson */}
                        <rect x={590} y={30} width={190} height={70} fill="#0E1116" stroke="#00FF66" />
                        <text x={685} y={55} textAnchor="middle" fill="#00FF66" fontFamily="Chakra Petch" fontSize="14" fontWeight="bold">JETSON ORIN NX</text>
                        <text x={685} y={75} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">MAVROS · ROS 2 Humble</text>
                        <text x={685} y={90} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="10">RT-DETR · CUDA</text>

                        <line x1={630} y1={100} x2={630} y2={170} stroke="#00FF66" strokeWidth={1} />
                        <line x1={730} y1={100} x2={730} y2={170} stroke="#00FF66" strokeWidth={1} />
                        <rect x={570} y={170} width={120} height={50} fill="#0E1116" stroke="#FFAB00" />
                        <text x={630} y={195} textAnchor="middle" fill="#FFAB00" fontFamily="Chakra Petch" fontSize="12">FRONT CSI</text>
                        <text x={630} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">IMX477 · 1080p30</text>
                        <rect x={690} y={170} width={120} height={50} fill="#0E1116" stroke="#FFAB00" />
                        <text x={750} y={195} textAnchor="middle" fill="#FFAB00" fontFamily="Chakra Petch" fontSize="12">GIMBAL EO/IR</text>
                        <text x={750} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">SIYI A8 · 30× zoom</text>

                        <line x1={405} y1={100} x2={405} y2={170} stroke="#00F0FF" strokeWidth={1} />
                        <rect x={320} y={170} width={170} height={50} fill="#0E1116" stroke="#00F0FF" />
                        <text x={405} y={195} textAnchor="middle" fill="#00F0FF" fontFamily="Chakra Petch" fontSize="12">ESC · TILT SERVOS</text>
                        <text x={405} y={210} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">DShot600 · BLHeli32</text>

                        <rect x={290} y={250} width={210} height={50} fill="#0E1116" stroke="#00FF66" />
                        <text x={395} y={275} textAnchor="middle" fill="#00FF66" fontFamily="Chakra Petch" fontSize="12">GPS RTK · MAG · IMU</text>
                        <text x={395} y={290} textAnchor="middle" fill="#8B949E" fontFamily="JetBrains Mono" fontSize="9">u-blox F9P · LIS3MDL · ICM-20689</text>
                        <line x1={395} y1={220} x2={395} y2={250} stroke="#00FF66" strokeWidth={1} />

                        <rect x={30} y={320} width={760} height={28} fill="#0E1116" stroke={mode === "live" ? "#FFAB00" : "#00F0FF"} />
                        <text x={410} y={339} textAnchor="middle" fill={mode === "live" ? "#FFAB00" : "#00F0FF"} fontFamily="JetBrains Mono" fontSize="11">
                            {`ADAPTER: ${String(mode).toUpperCase()} · STATE: ${(system?.connection?.state || "—").toUpperCase()} · PORT: ${system?.connection?.port || "—"} @ ${system?.connection?.baud || "—"}`}
                        </text>
                    </svg>
                </Panel>
            </div>

            {/* Right side: pixhawk + jetson + counters */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-2">
                <Panel title="Pixhawk Cube+" accent="cyan" testid="sys-pixhawk">
                    <div className="p-3">
                        <StatusRow label="Firmware" value={pixhawk?.fw || "—"} />
                        <StatusRow label="Board" value={pixhawk?.board || "—"} />
                        <StatusRow label="EKF" value={pixhawk?.ekf || "—"} accent="green" />
                        <StatusRow label="Armed" value={pixhawk?.armed_count ?? "—"} accent="cyan" />
                        <StatusRow label="Vibration X/Y/Z" value={`${pixhawk?.vibration_x ?? "—"} / ${pixhawk?.vibration_y ?? "—"} / ${pixhawk?.vibration_z ?? "—"}`} />
                        <StatusRow label="Accel Clipping" value={pixhawk?.clipping ?? "—"} accent={pixhawk?.clipping > 0 ? "amber" : "green"} />
                    </div>
                </Panel>

                <Panel title="Jetson Orin NX" accent="green" testid="sys-jetson">
                    <div className="p-3">
                        <StatusRow label="Model" value={jetson?.model || "—"} />
                        <StatusRow label="CPU" value={jetson?.cpu != null ? `${jetson.cpu.toFixed(1)}%` : "—"} accent={(jetson?.cpu ?? 0) > 80 ? "red" : "cyan"} />
                        <StatusRow label="GPU" value={jetson?.gpu != null ? `${jetson.gpu.toFixed(1)}%` : "—"} accent={(jetson?.gpu ?? 0) > 80 ? "red" : "cyan"} />
                        <StatusRow label="RAM" value={jetson?.ram != null ? `${jetson.ram.toFixed(1)}%` : "—"} />
                        <StatusRow label="Temp" value={jetson?.temp_c != null ? `${jetson.temp_c.toFixed(1)} °C` : "—"} accent={(jetson?.temp_c ?? 0) > 70 ? "red" : "amber"} />
                        <StatusRow label="Tegra Power" value={jetson?.tegra_power_w ? `${jetson.tegra_power_w} W` : "—"} />
                        <StatusRow label="Uptime" value={jetson?.uptime_h ? `${jetson.uptime_h} h` : "—"} />
                    </div>
                </Panel>

                <Panel title="Fleet Summary" accent="cyan" testid="sys-fleet">
                    <div className="p-3">
                        <StatusRow label="Size" value={fleet?.size ?? drones.length} />
                        <StatusRow label="OK / Warn / Crit" value={`${fleet?.ok ?? "—"} / ${fleet?.warn ?? "—"} / ${fleet?.crit ?? "—"}`} accent={fleet?.crit > 0 ? "red" : "cyan"} />
                        <StatusRow label="Avg Battery" value={fleet?.avg_battery != null ? `${fleet.avg_battery.toFixed(1)}%` : "—"} accent={(fleet?.avg_battery ?? 100) < 40 ? "amber" : "green"} />
                        <StatusRow label="AOR" value={system?.geo?.region || "Sofia, Bulgaria"} />
                    </div>
                </Panel>
            </div>

            {/* MAVLink datalink + counters + log */}
            <div className="col-span-12 lg:col-span-7">
                <Panel title="MAVLink Datalink" accent="amber" testid="sys-mavlink">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-3">
                        <div>
                            <StatusRow label="Messages / s" value={mavlink?.msg_per_s ?? "—"} />
                            <StatusRow label="Latency" value={mavlink?.latency_ms != null ? `${mavlink.latency_ms} ms` : "—"} accent={(mavlink?.latency_ms ?? 0) > 80 ? "red" : "cyan"} />
                            <StatusRow label="Link" value={mavlink?.link_pct != null ? `${mavlink.link_pct}%` : "—"} accent="cyan" />
                            <StatusRow label="Topic" value={mavlink?.topic || "—"} />
                        </div>
                        <div>
                            <div className="label-tactical mb-1">Message Counters</div>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px]">
                                {Object.entries(mavlink?.counters || {}).map(([k, v]) => (
                                    <div key={k} className="flex justify-between border-b border-[#1E2430] py-0.5">
                                        <span className="text-slate-500">{k}</span>
                                        <span className="text-cyan-300 tabular-nums">{v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Panel>
            </div>

            <div className="col-span-12 lg:col-span-5">
                <Panel title="MAVLink Stream · Last 15" accent="cyan" testid="sys-stream-log">
                    <ScrollArea className="h-[230px]">
                        <table className="w-full font-mono text-[10px]">
                            <thead className="sticky top-0 bg-[#0E1116] text-slate-500">
                                <tr className="border-b border-[#1E2430]">
                                    <th className="px-2 py-1 text-left">TIME</th>
                                    <th className="px-2 py-1 text-left">MESSAGE</th>
                                    <th className="px-2 py-1 text-left">SRC</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(mavlink?.recent || []).length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="py-6 text-center text-slate-600">
                                            {mavlink ? "WAITING FOR TRAFFIC…" : "ESTABLISHING TELEMETRY…"}
                                        </td>
                                    </tr>
                                ) : (
                                    (mavlink.recent || []).map((m, i) => (
                                        <tr key={i} className="border-b border-[#0E1116] hover:bg-cyan-400/5">
                                            <td className="px-2 py-1 text-slate-400">
                                                {new Date(m.t * 1000).toISOString().slice(11, 19)}
                                            </td>
                                            <td className="px-2 py-1 text-cyan-300">{m.msg}</td>
                                            <td className="px-2 py-1 text-slate-500">{m.src}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </ScrollArea>
                </Panel>
            </div>

            {/* RT-DETR card */}
            <div className="col-span-12 lg:col-span-6">
                <Panel title="RT-DETR · On-Device Vision" accent="red" testid="sys-detr">
                    <div className="grid grid-cols-2 gap-3 p-3">
                        <div>
                            <StatusRow label="Model" value={rt_detr?.model || "—"} />
                            <StatusRow label="Device" value={rt_detr?.device || "—"} />
                            <StatusRow label="Inference" value={rt_detr?.fps != null ? `${rt_detr.fps} FPS` : "—"} accent="cyan" />
                            <StatusRow label="Inference Latency" value={rt_detr?.inference_ms != null ? `${rt_detr.inference_ms} ms` : "—"} />
                        </div>
                        <div>
                            <div className="label-tactical mb-1">Classes Enabled</div>
                            <div className="flex flex-wrap gap-1">
                                {(rt_detr?.classes_enabled || []).map((c) => (
                                    <Pill key={c} accent="amber">
                                        {c}
                                    </Pill>
                                ))}
                            </div>
                        </div>
                    </div>
                </Panel>
            </div>

            <div className="col-span-12 lg:col-span-6">
                <Panel title="Geographic AOR" accent="green" testid="sys-geo">
                    <div className="p-3">
                        <StatusRow label="Region" value={system?.geo?.region || "Sofia, Bulgaria"} accent="green" />
                        <StatusRow label="Home Lat" value={system?.geo?.home_lat?.toFixed(6) || "42.697700"} />
                        <StatusRow label="Home Lon" value={system?.geo?.home_lon?.toFixed(6) || "23.321900"} />
                        <StatusRow label="Reference Datum" value="WGS84" />
                        <StatusRow label="Map Source" value="OpenStreetMap (dark filter)" />
                    </div>
                </Panel>
            </div>
        </div>
    );
}
