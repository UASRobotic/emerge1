import { useEffect, useState } from "react";
import { AlertTriangle, Radio, Activity, ShieldAlert, Cable } from "lucide-react";
import { useFleet } from "../../store/fleet";
import { Pill } from "../common/Panel";
import { swarmApi } from "../../lib/api";
import { toast } from "sonner";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "../ui/dropdown-menu";

function clock() {
    return new Date().toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function TopBar() {
    const { system, connection, drones, refresh, selected, selectedId, setSelectedId } = useFleet();
    const [now, setNow] = useState(clock());

    useEffect(() => {
        const id = setInterval(() => setNow(clock()), 1000);
        return () => clearInterval(id);
    }, []);

    const armed = drones.filter((d) => d.armed).length;
    const warn = drones.filter((d) => d.status !== "OK").length;

    const onAbort = async () => {
        if (!window.confirm("ABORT ALL: route every active VTOL to RTL?")) return;
        await swarmApi.abortAll();
        toast("RTL DISPATCHED", { description: `${drones.length} units returning to launch` });
        refresh();
    };

    const connColor =
        connection?.state === "connected"
            ? "green"
            : connection?.state === "live_simulated"
            ? "amber"
            : connection?.state === "disconnected"
            ? "red"
            : "slate";

    return (
        <header
            data-testid="top-bar"
            className="relative h-12 shrink-0 panel border-l-0 border-r-0 border-t-0 border-b-[#1E2430] flex items-center px-4 gap-4"
        >
            {/* Brand */}
            <div className="flex items-center gap-2">
                <div className="relative h-6 w-6">
                    <div className="absolute inset-0 border-2 border-cyan-400 rotate-45" />
                    <div className="absolute inset-1 bg-cyan-400 rotate-45" />
                </div>
                <div className="leading-none">
                    <div className="font-display text-base font-bold tracking-[0.22em] text-cyan-300">
                        IRIS OPS
                    </div>
                    <div className="font-mono text-[9px] tracking-[0.3em] text-slate-500">
                        VTOL C2 · SOFIA AOR
                    </div>
                </div>
            </div>

            <div className="h-6 w-px bg-[#1E2430]" />

            {/* Vehicle selector */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        data-testid="vehicle-selector"
                        className="flex items-center gap-2 border border-[#2D3748] bg-[#0E1116] px-2 py-1 hover:border-cyan-400/60"
                    >
                        <span className="label-tactical">ACTIVE</span>
                        <span className="font-display text-xs font-bold tracking-widest text-cyan-300">
                            {selected ? `${selected.id} ${selected.callsign}` : "—"}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">▾</span>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-[260px] bg-[#0E1116] border-[#2D3748] text-slate-200">
                    <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                        Select active vehicle
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-[#1E2430]" />
                    {drones.map((d) => (
                        <DropdownMenuItem
                            key={d.id}
                            data-testid={`vehicle-option-${d.id}`}
                            onSelect={() => setSelectedId(d.id)}
                            className="font-mono text-xs"
                        >
                            <span className="text-cyan-300">{d.id}</span>
                            <span className="ml-2 text-slate-300">{d.callsign}</span>
                            <span className="ml-auto text-slate-500">{d.mode} · {d.battery.toFixed(0)}%</span>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="h-6 w-px bg-[#1E2430]" />

            {/* Status pills */}
            <div className="flex items-center gap-2 overflow-x-auto">
                <Pill accent={connColor} testid="pill-conn">
                    <Cable className="h-3 w-3" />
                    {connection ? `${connection.mode.toUpperCase()} · ${connection.state}` : "INIT"}
                </Pill>
                <Pill accent="cyan" testid="pill-link">
                    <Radio className="h-3 w-3" />
                    MAVLINK {system?.mavlink?.link_pct ?? "--"}%
                </Pill>
                <Pill accent={warn ? "amber" : "green"} testid="pill-fleet">
                    <Activity className="h-3 w-3" />
                    FLEET {armed}/{drones.length}
                </Pill>
                <Pill accent={(system?.jetson?.temp_c ?? 0) > 70 ? "red" : "slate"} testid="pill-jetson">
                    JETSON {system?.jetson?.cpu ?? "--"}% · {system?.jetson?.temp_c ?? "--"}°C
                </Pill>
                <Pill accent="slate" testid="pill-detr">
                    RT-DETR {system?.rt_detr?.fps ?? "--"} FPS
                </Pill>
            </div>

            <div className="flex-1" />

            {/* Live ticker */}
            <div className="hidden xl:flex h-6 min-w-[260px] max-w-[420px] overflow-hidden border border-[#1E2430] bg-[#0E1116] px-2">
                <div className="animate-ticker whitespace-nowrap font-mono text-[10px] text-slate-400 leading-6">
                    SYS · SOFIA AOR · EKF HEALTHY · GCS LINK NOMINAL · GEOFENCE ACTIVE · GPS RTK · RT-DETR ONLINE · MAVROS /mavros/state · CUBE+ · JETSON ORIN ·
                </div>
            </div>

            <div className="font-mono text-xs text-slate-300 tabular-nums" data-testid="utc-clock">
                {now}
            </div>
            <button
                data-testid="abort-all-btn"
                onClick={onAbort}
                className="group flex items-center gap-1.5 border border-red-500/60 bg-red-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-red-400 hover:bg-red-500 hover:text-black transition-colors"
            >
                <ShieldAlert className="h-3.5 w-3.5" />
                ABORT ALL
            </button>
        </header>
    );
}
