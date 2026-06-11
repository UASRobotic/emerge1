import { useFleet } from "../../store/fleet";
import { Panel, Pill, StatusDot } from "../common/Panel";
import { cn } from "../../lib/utils";
import { Battery, Wifi, Plane } from "lucide-react";

function batteryBar(pct) {
    const color = pct < 25 ? "bg-red-500" : pct < 45 ? "bg-amber-400" : "bg-emerald-400";
    return (
        <div className="relative h-1.5 w-full bg-[#1E2430]">
            <div className={cn("absolute inset-y-0 left-0", color)} style={{ width: `${pct}%` }} />
        </div>
    );
}

export function SwarmGrid({ compact = false }) {
    const { drones, selectedId, setSelectedId, sendCommand } = useFleet();

    return (
        <Panel title={`Swarm Roster · ${drones.length} VTOLs`} testid="swarm-grid">
            <div
                className={cn(
                    "grid gap-2 p-3",
                    compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 lg:grid-cols-3"
                )}
            >
                {drones.map((d) => {
                    const active = d.id === selectedId;
                    const accent =
                        d.status === "OK" ? "border-cyan-400/70" : d.status === "WARN" ? "border-amber-400/70" : "border-red-500/70";
                    return (
                        <button
                            key={d.id}
                            type="button"
                            data-testid={`swarm-card-${d.id}`}
                            onClick={() => setSelectedId(d.id)}
                            className={cn(
                                "panel relative flex flex-col items-stretch border text-left transition-all",
                                active ? `${accent} glow-cyan` : "border-[#1E2430] hover:border-cyan-400/40"
                            )}
                        >
                            <div className="flex items-center justify-between border-b border-[#1E2430] px-2 py-1">
                                <div className="flex items-center gap-1.5">
                                    <StatusDot status={d.status} />
                                    <span className="font-display text-[12px] font-bold tracking-widest text-slate-100">
                                        {d.id}
                                    </span>
                                    <span className="font-mono text-[10px] text-slate-500">{d.callsign}</span>
                                </div>
                                <Pill accent={d.armed ? "red" : "slate"}>
                                    {d.armed ? "ARM" : "SAFE"}
                                </Pill>
                            </div>
                            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 p-2 font-mono text-[10px]">
                                <span className="text-slate-500">MODE</span>
                                <span className="text-right text-cyan-300">{d.mode}</span>
                                <span className="text-slate-500">ALT</span>
                                <span className="text-right text-slate-100">{d.alt.toFixed(0)} m</span>
                                <span className="text-slate-500">SPD</span>
                                <span className="text-right text-slate-100">{d.groundspeed.toFixed(1)} m/s</span>
                                <span className="text-slate-500">GPS</span>
                                <span className="text-right text-slate-100">{d.gps_fix} · {d.satellites}</span>
                                <span className="text-slate-500">LINK</span>
                                <span className="text-right text-slate-100">{d.link}%</span>
                            </div>
                            <div className="px-2 pb-2">
                                <div className="flex items-center justify-between">
                                    <span className="label-tactical">BAT</span>
                                    <span className="font-mono text-[10px] text-slate-200">{d.battery.toFixed(0)}%</span>
                                </div>
                                {batteryBar(d.battery)}
                            </div>
                            <div className="grid grid-cols-4 gap-px border-t border-[#1E2430] bg-[#1E2430]">
                                {[
                                    ["ARM", "ARM"],
                                    ["RTL", "RTL"],
                                    ["LOI", "LOITER"],
                                    ["DIS", "DISARM"],
                                ].map(([label, cmd]) => (
                                    <span
                                        key={cmd}
                                        role="button"
                                        tabIndex={0}
                                        data-testid={`${d.id}-cmd-${cmd}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            sendCommand(d.id, cmd);
                                        }}
                                        className="bg-[#0E1116] px-1 py-1 text-center font-mono text-[9px] uppercase tracking-widest text-slate-400 hover:bg-cyan-400 hover:text-black cursor-pointer"
                                    >
                                        {label}
                                    </span>
                                ))}
                            </div>
                        </button>
                    );
                })}
            </div>
        </Panel>
    );
}
