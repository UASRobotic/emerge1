import { useFleet } from "../store/fleet";
import { Panel, Pill, StatusDot } from "../components/common/Panel";
import { CameraFeed } from "../components/camera/CameraFeed";
import { DetectionLog } from "../components/camera/DetectionFeed";
import { SwarmCommandPanel } from "../components/swarm/SwarmCommandPanel";
import { cn } from "../lib/utils";

function FleetRow({ d, active, onSelect, onCommand }) {
    const batAccent = d.battery < 25 ? "red" : d.battery < 45 ? "amber" : "green";
    return (
        <button
            data-testid={`fleet-row-${d.id}`}
            type="button"
            onClick={() => onSelect(d.id)}
            className={cn(
                "w-full border-l-2 text-left transition-colors",
                active
                    ? "border-l-cyan-400 bg-cyan-400/[0.07]"
                    : "border-l-transparent hover:bg-cyan-400/[0.03]"
            )}
        >
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 px-2 py-1.5 border-b border-[#1E2430]">
                <StatusDot status={d.status} />
                <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                        <span className="font-display text-xs font-bold tracking-widest text-slate-100">
                            {d.id}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">{d.callsign}</span>
                        <Pill accent={d.armed ? "red" : "slate"}>{d.armed ? "ARM" : "SAFE"}</Pill>
                        <Pill accent="cyan">{d.mode}</Pill>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {d.alt.toFixed(0)}m · {d.groundspeed.toFixed(1)}m/s · {d.gps_fix}/{d.satellites} · {d.link}%
                    </div>
                </div>
                <div className="flex flex-col gap-px">
                    <span className={cn(
                        "font-mono text-[10px] text-right tabular-nums",
                        batAccent === "red" ? "text-red-400" : batAccent === "amber" ? "text-amber-300" : "text-emerald-300"
                    )}>{d.battery.toFixed(0)}%</span>
                    <div className="grid grid-cols-2 gap-px">
                        {[["RTL", "RTL"], ["LOI", "LOITER"]].map(([label, cmd]) => (
                            <span
                                key={cmd}
                                role="button"
                                tabIndex={0}
                                data-testid={`${d.id}-cmd-${cmd}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onCommand(d.id, cmd);
                                }}
                                className="bg-[#0E1116] px-1 py-0.5 text-center font-mono text-[9px] uppercase tracking-widest text-slate-400 hover:bg-cyan-400 hover:text-black cursor-pointer border border-[#1E2430]"
                            >
                                {label}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </button>
    );
}

export default function Surveillance() {
    const { drones, selected, selectedId, setSelectedId, sendCommand } = useFleet();

    return (
        <div className="h-full overflow-y-auto p-2">
            <div className="grid grid-cols-12 gap-2">
                {/* TOP: Dual cameras, side-by-side, big */}
                <div className="col-span-12 md:col-span-6 h-[42vh] md:h-[48vh] min-h-[260px]">
                    <CameraFeed
                        label="Front · POV"
                        source="front"
                        initialSourceKey="swarm"
                        droneId={selected?.id}
                    />
                </div>
                <div className="col-span-12 md:col-span-6 h-[42vh] md:h-[48vh] min-h-[260px]">
                    <CameraFeed
                        label="Gimbal · EO/IR"
                        source="gimbal"
                        initialSourceKey="boats"
                        droneId={selected?.id}
                    />
                </div>

                {/* MIDDLE: Fleet roster + Detection log side by side */}
                <div className="col-span-12 lg:col-span-5 min-h-[320px]">
                    <Panel title={`Fleet · ${drones.length} VTOLs`} testid="fleet-roster" accent="cyan">
                        <div className="flex flex-col">
                            {drones.map((d) => (
                                <FleetRow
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
                <div className="col-span-12 lg:col-span-7 min-h-[320px]">
                    <DetectionLog height="h-[320px]" />
                </div>

                {/* BOTTOM: Swarm tactics panel */}
                <div className="col-span-12">
                    <SwarmCommandPanel />
                </div>
            </div>
        </div>
    );
}
