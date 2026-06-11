import { useFleet } from "../../store/fleet";
import { Panel, Stat, Pill, StatusDot } from "../common/Panel";

function PrimaryFlightDisplay({ d }) {
    const pitch = d.pitch || 0;
    const roll = d.roll || 0;
    const pitchOffset = Math.max(-30, Math.min(30, pitch)) * 1.5;
    const heading = d.heading || 0;

    return (
        <div className="relative h-[180px] overflow-hidden border-y border-[#1E2430] bg-[#050608]">
            {/* Artificial horizon */}
            <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
                <g transform={`rotate(${-roll})`}>
                    <rect x={-120} y={-120 + pitchOffset} width={240} height={120} fill="#0b3a4d" />
                    <rect x={-120} y={0 + pitchOffset} width={240} height={120} fill="#3a2a14" />
                    <line x1={-60} y1={pitchOffset} x2={60} y2={pitchOffset} stroke="#FFFFFF" strokeWidth={0.5} />
                    {[-20, -10, 10, 20].map((p) => (
                        <line key={p} x1={-8} y1={pitchOffset + p} x2={8} y2={pitchOffset + p}
                              stroke="#ffffff80" strokeWidth={0.3} />
                    ))}
                </g>
                <g>
                    <line x1={-22} y1={0} x2={-6} y2={0} stroke="#FFAB00" strokeWidth={1.4} />
                    <line x1={6} y1={0} x2={22} y2={0} stroke="#FFAB00" strokeWidth={1.4} />
                    <circle cx={0} cy={0} r={1.2} fill="#FFAB00" />
                </g>
                <polygon points="0,-44 -3,-38 3,-38" fill="#00F0FF" />
            </svg>

            {/* Tapes overlay */}
            <div className="absolute left-1 top-1 bottom-1 flex w-12 flex-col justify-between font-mono text-[10px] text-cyan-300">
                <div className="border border-cyan-400/40 bg-black/70 px-1 py-0.5 text-center">
                    <div className="text-slate-500 text-[8px]">SPD m/s</div>
                    <div className="text-sm tabular-nums">{d.groundspeed.toFixed(0)}</div>
                </div>
            </div>
            <div className="absolute right-1 top-1 bottom-1 flex w-12 flex-col justify-between font-mono text-[10px] text-cyan-300">
                <div className="border border-cyan-400/40 bg-black/70 px-1 py-0.5 text-center">
                    <div className="text-slate-500 text-[8px]">ALT m</div>
                    <div className="text-sm tabular-nums">{d.alt.toFixed(0)}</div>
                </div>
            </div>

            {/* Heading tape (bottom) */}
            <div className="absolute left-14 right-14 bottom-1 flex justify-between border border-cyan-400/40 bg-black/70 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                <span className="text-slate-500 text-[8px]">HDG</span>
                <span className="text-sm tabular-nums">{Math.round(heading).toString().padStart(3, "0")}°</span>
                <span className="text-slate-500 text-[8px]">{d.gps_fix}</span>
            </div>

            {/* PFD labels */}
            <div className="pointer-events-none absolute left-14 top-1 right-14 flex justify-between font-mono text-[9px] text-slate-300">
                <span>PIT {pitch.toFixed(1)}°</span>
                <span>ROL {roll.toFixed(1)}°</span>
            </div>
        </div>
    );
}

export function TelemetryPanel() {
    const { selected, sendCommand } = useFleet();
    if (!selected) {
        return (
            <Panel title="Telemetry" testid="telemetry-empty">
                <div className="p-6 text-center font-mono text-xs text-slate-500">
                    NO VEHICLE SELECTED
                </div>
            </Panel>
        );
    }

    const batteryAccent =
        selected.battery < 25 ? "red" : selected.battery < 45 ? "amber" : "green";
    const headerAccent =
        selected.status === "OK" ? "cyan" : selected.status === "WARN" ? "amber" : "red";

    return (
        <div data-testid="telemetry-panel" className="flex h-full flex-col overflow-hidden">
            {/* Header — vehicle ID */}
            <Panel accent={headerAccent} testid="telemetry-header">
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <StatusDot status={selected.status} />
                        <div className="min-w-0">
                            <div className="font-display text-sm font-bold tracking-wider text-cyan-300 truncate">
                                {selected.id} · {selected.callsign}
                            </div>
                            <div className="font-mono text-[9px] text-slate-500 truncate">
                                {selected.mode} · GPS {selected.gps_fix}/{selected.satellites} · LINK {selected.link}%
                            </div>
                        </div>
                    </div>
                    <Pill accent={selected.armed ? "red" : "slate"} testid="armed-pill">
                        {selected.armed ? "ARMED" : "DISARMED"}
                    </Pill>
                </div>
            </Panel>

            {/* PFD */}
            <PrimaryFlightDisplay d={selected} />

            {/* Compact stats */}
            <div className="grid grid-cols-2 gap-px bg-[#1E2430] border-y border-[#1E2430]">
                <div className="bg-[#0E1116] px-2 py-1.5">
                    <Stat label="Battery" value={`${selected.battery.toFixed(0)}%`} accent={batteryAccent} testid="stat-battery" />
                    <Stat label="Voltage" value={`${selected.battery_v.toFixed(1)} V`} testid="stat-voltage" />
                </div>
                <div className="bg-[#0E1116] px-2 py-1.5">
                    <Stat label="Link" value={`${selected.link}%`} accent="cyan" testid="stat-link" />
                    <Stat label="RSSI" value={`${selected.rssi} dBm`} testid="stat-rssi" />
                </div>
                <div className="bg-[#0E1116] px-2 py-1.5 col-span-2">
                    <Stat label="Lat / Lon" value={`${selected.lat.toFixed(5)}, ${selected.lon.toFixed(5)}`} testid="stat-pos" />
                    <Stat label="Distance Home" value={`${(selected.distance_home_m || 0).toFixed(0)} m`} accent="cyan" />
                </div>
            </div>

            {/* Quick commands — compact grid */}
            <div className="grid grid-cols-3 gap-px bg-[#1E2430] mt-auto">
                {[
                    ["ARM", "cyan", "cmd-arm"],
                    ["RTL", "amber", "cmd-rtl"],
                    ["LOITER", "cyan", "cmd-loiter"],
                    ["AUTO", "cyan", "cmd-auto"],
                    ["GUIDED", "cyan", "cmd-guided"],
                    ["DISARM", "slate", "cmd-disarm"],
                ].map(([cmd, accent, id]) => (
                    <button
                        key={cmd}
                        data-testid={id}
                        onClick={() => sendCommand(selected.id, cmd)}
                        className={
                            "bg-[#0E1116] px-2 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors " +
                            (accent === "amber"
                                ? "text-amber-300 hover:bg-amber-400 hover:text-black"
                                : accent === "slate"
                                ? "text-slate-300 hover:bg-slate-600 hover:text-white"
                                : "text-cyan-300 hover:bg-cyan-400 hover:text-black")
                        }
                    >
                        {cmd}
                    </button>
                ))}
            </div>
        </div>
    );
}
