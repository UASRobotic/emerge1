import { useState } from "react";
import { useFleet } from "../store/fleet";
import { Panel, Pill, StatusDot } from "../components/common/Panel";
import { CameraFeed } from "../components/camera/CameraFeed";
import { GimbalControl } from "../components/camera/GimbalControl";
import { DetectionFeed } from "../components/camera/DetectionFeed";
import { FormationControl } from "../components/swarm/FormationControl";
import { cn } from "../lib/utils";

function MiniBar({ pct, accent }) {
    const color =
        accent === "red" ? "bg-red-500" : accent === "amber" ? "bg-amber-400" : "bg-emerald-400";
    return (
        <div className="relative h-1 w-full bg-[#1E2430]">
            <div className={cn("absolute inset-y-0 left-0", color)} style={{ width: `${pct}%` }} />
        </div>
    );
}

function FleetRosterRow({ d, active, onSelect, onCommand }) {
    const batAccent = d.battery < 25 ? "red" : d.battery < 45 ? "amber" : "green";
    return (
        <button
            data-testid={`fleet-row-${d.id}`}
            type="button"
            onClick={() => onSelect(d.id)}
            className={cn(
                "group relative w-full border-l-2 border-y border-r border-y-[#1E2430] border-r-[#1E2430] text-left transition-colors",
                active
                    ? "border-l-cyan-400 bg-cyan-400/5"
                    : "border-l-transparent hover:border-l-cyan-400/40 hover:bg-cyan-400/[0.03]"
            )}
        >
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 px-2 py-1.5">
                <StatusDot status={d.status} />
                <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                        <span className="font-display text-sm font-bold tracking-widest text-slate-100">
                            {d.id}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-slate-500">
                            {d.callsign}
                        </span>
                        <Pill accent={d.armed ? "red" : "slate"}>{d.armed ? "ARM" : "SAFE"}</Pill>
                        <Pill accent="cyan">{d.mode}</Pill>
                    </div>
                    <div className="mt-1 grid grid-cols-4 gap-x-2 font-mono text-[10px] text-slate-400">
                        <span>ALT <span className="text-slate-100">{d.alt.toFixed(0)}m</span></span>
                        <span>SPD <span className="text-slate-100">{d.groundspeed.toFixed(1)}m/s</span></span>
                        <span>GPS <span className="text-slate-100">{d.gps_fix}·{d.satellites}</span></span>
                        <span>LINK <span className="text-slate-100">{d.link}%</span></span>
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                        <span className="font-mono text-[10px] text-slate-500 w-8">BAT</span>
                        <MiniBar pct={d.battery} accent={batAccent} />
                        <span className="font-mono text-[10px] text-slate-200 w-8 text-right">
                            {d.battery.toFixed(0)}%
                        </span>
                    </div>
                </div>
                <div className="flex flex-col gap-px">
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
                                onCommand(d.id, cmd);
                            }}
                            className="bg-[#0E1116] px-1.5 py-0.5 text-center font-mono text-[9px] uppercase tracking-widest text-slate-400 hover:bg-cyan-400 hover:text-black cursor-pointer border border-[#1E2430]"
                        >
                            {label}
                        </span>
                    ))}
                </div>
            </div>
        </button>
    );
}

export default function OpsDeck() {
    const { drones, selected, selectedId, setSelectedId, sendCommand } = useFleet();
    const [frontDets, setFrontDets] = useState([]);
    const [gimbalDets, setGimbalDets] = useState([]);

    const armed = drones.filter((d) => d.armed).length;
    const warn = drones.filter((d) => d.status !== "OK").length;
    const totalTargets = frontDets.length + gimbalDets.length;

    return (
        <div className="grid h-full min-h-0 grid-cols-12 grid-rows-[auto_1fr_auto] gap-2 p-2">
            {/* KPI strip */}
            <div className="col-span-12 grid grid-cols-2 md:grid-cols-6 gap-2">
                <Panel title="Fleet" accent="cyan" testid="kpi-fleet">
                    <div className="p-3 font-display text-3xl font-bold text-cyan-300">
                        {drones.length}
                    </div>
                </Panel>
                <Panel title="Armed" accent="red" testid="kpi-armed">
                    <div className="p-3 font-display text-3xl font-bold text-red-400">{armed}</div>
                </Panel>
                <Panel title="Warnings" accent="amber" testid="kpi-warn">
                    <div className="p-3 font-display text-3xl font-bold text-amber-300">{warn}</div>
                </Panel>
                <Panel title="Active Targets" accent="amber" testid="kpi-targets">
                    <div className="p-3 font-display text-3xl font-bold text-amber-300">
                        {totalTargets}
                    </div>
                </Panel>
                <Panel title="Selected" accent="cyan" testid="kpi-selected">
                    <div className="p-3 font-display text-2xl font-bold text-cyan-300 truncate">
                        {selected ? `${selected.id}` : "—"}
                    </div>
                    <div className="px-3 pb-2 font-mono text-[10px] uppercase text-slate-500 truncate">
                        {selected?.callsign}
                    </div>
                </Panel>
                <Panel title="AOR" accent="green" testid="kpi-aor">
                    <div className="p-3 font-display text-base font-bold text-emerald-300">SOFIA</div>
                    <div className="px-3 pb-2 font-mono text-[10px] uppercase text-slate-500">BG</div>
                </Panel>
            </div>

            {/* Main split */}
            <div className="col-span-12 lg:col-span-4 min-h-0 overflow-hidden">
                <Panel title={`Fleet Roster · ${drones.length}`} testid="fleet-roster">
                    <div className="flex h-full flex-col gap-1 overflow-y-auto p-1">
                        {drones.map((d) => (
                            <FleetRosterRow
                                key={d.id}
                                d={d}
                                active={d.id === selectedId}
                                onSelect={setSelectedId}
                                onCommand={sendCommand}
                            />
                        ))}
                    </div>
                </Panel>
            </div>

            <div className="col-span-12 lg:col-span-8 grid min-h-0 grid-rows-2 gap-2">
                <div className="grid min-h-0 grid-cols-2 gap-2">
                    <CameraFeed
                        label="Front Cam · POV"
                        source="front"
                        initialSourceKey="swarm"
                        droneId={selected?.id}
                        onDetections={setFrontDets}
                    />
                    <CameraFeed
                        label="Gimbal · EO/IR"
                        source="gimbal"
                        initialSourceKey="boats"
                        droneId={selected?.id}
                        onDetections={setGimbalDets}
                    />
                </div>
                <div className="grid min-h-0 grid-cols-2 gap-2">
                    <GimbalControl />
                    <DetectionFeed feeds={[frontDets, gimbalDets]} />
                </div>
            </div>

            {/* Formation control at the bottom — full width */}
            <div className="col-span-12">
                <FormationControl />
            </div>
        </div>
    );
}
