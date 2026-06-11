import { useFleet } from "../../store/fleet";
import { Panel, Stat, Pill, StatusDot } from "../common/Panel";
import { Gauge, Battery, Satellite, Compass, Plane, MapPin } from "lucide-react";

function ArtificialHorizon({ pitch = 0, roll = 0 }) {
    // SVG horizon — sky/ground reverse based on pitch, rotate by roll
    const pitchOffset = Math.max(-30, Math.min(30, pitch)) * 1.5;
    return (
        <div className="relative flex h-32 w-full items-center justify-center overflow-hidden border border-[#1E2430] bg-[#050608]">
            <svg viewBox="-50 -50 100 100" className="h-full w-full">
                <g transform={`rotate(${-roll})`}>
                    <rect x={-100} y={-100 + pitchOffset} width={200} height={100} fill="#0b3a4d" />
                    <rect x={-100} y={0 + pitchOffset} width={200} height={100} fill="#3a2a14" />
                    <line x1={-50} y1={pitchOffset} x2={50} y2={pitchOffset} stroke="#FFFFFF" strokeWidth={0.6} />
                    {[-20, -10, 10, 20].map((p) => (
                        <line key={p} x1={-10} y1={pitchOffset + p} x2={10} y2={pitchOffset + p} stroke="#ffffff80" strokeWidth={0.3} />
                    ))}
                </g>
                {/* Aircraft reference */}
                <g>
                    <line x1={-20} y1={0} x2={-6} y2={0} stroke="#FFAB00" strokeWidth={1.2} />
                    <line x1={6} y1={0} x2={20} y2={0} stroke="#FFAB00" strokeWidth={1.2} />
                    <circle cx={0} cy={0} r={1.4} fill="#FFAB00" />
                </g>
                {/* Roll indicator */}
                <g>
                    <polygon points="0,-40 -3,-34 3,-34" fill="#00F0FF" />
                </g>
            </svg>
            <div className="absolute bottom-1 left-1 font-mono text-[9px] text-slate-400">
                PITCH {pitch.toFixed(1)}° / ROLL {roll.toFixed(1)}°
            </div>
        </div>
    );
}

function Tape({ label, value, unit, range = [0, 200] }) {
    const pct = Math.max(0, Math.min(100, ((value - range[0]) / (range[1] - range[0])) * 100));
    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between">
                <span className="label-tactical">{label}</span>
                <span className="font-mono text-sm font-semibold text-cyan-300">
                    {Number(value).toFixed(1)}
                    <span className="ml-1 text-[10px] text-slate-500">{unit}</span>
                </span>
            </div>
            <div className="relative h-1 bg-[#1E2430]">
                <div className="absolute inset-y-0 left-0 bg-cyan-400" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

function HeadingRose({ heading }) {
    return (
        <div className="relative h-20 w-20 mx-auto">
            <svg viewBox="-50 -50 100 100" className="h-full w-full">
                <circle cx={0} cy={0} r={45} stroke="#2D3748" strokeWidth={1} fill="#050608" />
                <g transform={`rotate(${-heading})`}>
                    {["N", "E", "S", "W"].map((d, i) => (
                        <text
                            key={d}
                            x={0}
                            y={-37 + i * 0}
                            transform={`rotate(${i * 90}) translate(0 -34)`}
                            fontSize="8"
                            fill={d === "N" ? "#00F0FF" : "#8B949E"}
                            textAnchor="middle"
                            fontFamily="JetBrains Mono"
                        >
                            {d}
                        </text>
                    ))}
                    {[...Array(36)].map((_, i) => (
                        <line
                            key={i}
                            x1={0}
                            y1={-43}
                            x2={0}
                            y2={i % 3 === 0 ? -39 : -41}
                            stroke="#4B5563"
                            strokeWidth={0.5}
                            transform={`rotate(${i * 10})`}
                        />
                    ))}
                </g>
                <polygon points="0,-30 -4,-20 4,-20" fill="#FFAB00" />
                <text x={0} y={4} fontSize="10" fill="#F8FAFC" textAnchor="middle" fontFamily="JetBrains Mono">
                    {Math.round(heading)}°
                </text>
            </svg>
        </div>
    );
}

export function TelemetryPanel() {
    const { selected, sendCommand } = useFleet();
    if (!selected) {
        return (
            <Panel title="Vehicle Telemetry" testid="telemetry-empty">
                <div className="p-6 text-center font-mono text-xs text-slate-500">
                    NO VEHICLE SELECTED
                </div>
            </Panel>
        );
    }

    const batteryAccent =
        selected.battery < 25 ? "red" : selected.battery < 45 ? "amber" : "green";

    return (
        <div data-testid="telemetry-panel" className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
            {/* Vehicle header */}
            <Panel
                accent={selected.status === "OK" ? "cyan" : selected.status === "WARN" ? "amber" : "red"}
                testid="telemetry-header"
            >
                <div className="p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <StatusDot status={selected.status} />
                            <div>
                                <div className="font-display text-lg font-bold tracking-wider text-cyan-300">
                                    {selected.id} · {selected.callsign}
                                </div>
                                <div className="font-mono text-[10px] text-slate-500">
                                    PIXHAWK CUBE+ / JETSON ORIN NX
                                </div>
                            </div>
                        </div>
                        <Pill accent={selected.armed ? "red" : "slate"} testid="armed-pill">
                            {selected.armed ? "ARMED" : "DISARMED"}
                        </Pill>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <Pill accent="cyan">MODE {selected.mode}</Pill>
                        <Pill accent="amber">GPS {selected.gps_fix} · {selected.satellites} SV</Pill>
                    </div>
                </div>
            </Panel>

            {/* Horizon */}
            <Panel title="Attitude" testid="attitude-panel">
                <div className="p-3 space-y-3">
                    <ArtificialHorizon pitch={selected.pitch} roll={selected.roll} />
                    <HeadingRose heading={selected.heading} />
                </div>
            </Panel>

            {/* Tapes */}
            <Panel title="Flight Data" testid="flight-data">
                <div className="p-3 space-y-3">
                    <Tape label="ALTITUDE" value={selected.alt} unit="m" range={[0, 300]} />
                    <Tape label="AIRSPEED" value={selected.airspeed} unit="m/s" range={[0, 30]} />
                    <Tape label="GROUND SPEED" value={selected.groundspeed} unit="m/s" range={[0, 30]} />
                </div>
            </Panel>

            {/* Power & link */}
            <Panel title="Power · Link" testid="power-link">
                <div className="p-3">
                    <Stat label="Battery" value={`${selected.battery.toFixed(1)}`} unit="%" accent={batteryAccent} testid="stat-battery" />
                    <Stat label="Voltage" value={`${selected.battery_v.toFixed(2)}`} unit="V" testid="stat-voltage" />
                    <Stat label="Link" value={`${selected.link}`} unit="%" accent="cyan" testid="stat-link" />
                    <Stat label="RSSI" value={`${selected.rssi}`} unit="dBm" testid="stat-rssi" />
                </div>
            </Panel>

            {/* Position */}
            <Panel title="Position" testid="position-panel">
                <div className="p-3">
                    <Stat label="Lat" value={selected.lat.toFixed(6)} unit="°" testid="stat-lat" />
                    <Stat label="Lon" value={selected.lon.toFixed(6)} unit="°" testid="stat-lon" />
                    <Stat label="Hdg" value={`${Math.round(selected.heading)}`} unit="°" testid="stat-hdg" />
                </div>
            </Panel>

            {/* Quick commands */}
            <Panel title="Vehicle Commands" testid="cmd-panel">
                <div className="grid grid-cols-2 gap-2 p-3">
                    {[
                        ["ARM", "cyan", "cmd-arm"],
                        ["DISARM", "slate", "cmd-disarm"],
                        ["RTL", "amber", "cmd-rtl"],
                        ["LOITER", "cyan", "cmd-loiter"],
                        ["AUTO", "cyan", "cmd-auto"],
                        ["GUIDED", "cyan", "cmd-guided"],
                    ].map(([cmd, accent, id]) => (
                        <button
                            key={cmd}
                            data-testid={id}
                            onClick={() => sendCommand(selected.id, cmd)}
                            className={`border px-2 py-1.5 font-mono text-[11px] uppercase tracking-widest transition-colors ${
                                accent === "amber"
                                    ? "border-amber-400/60 text-amber-300 hover:bg-amber-400 hover:text-black"
                                    : accent === "slate"
                                    ? "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    : "border-cyan-400/60 text-cyan-300 hover:bg-cyan-400 hover:text-black"
                            }`}
                        >
                            {cmd}
                        </button>
                    ))}
                </div>
            </Panel>
        </div>
    );
}
