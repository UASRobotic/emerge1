import { useEffect, useState } from "react";
import { AlertTriangle, Radio, Activity, ShieldAlert } from "lucide-react";
import { useFleet } from "../../store/fleet";
import { Pill } from "../common/Panel";
import { swarmApi } from "../../lib/api";
import { toast } from "sonner";

function clock() {
    return new Date().toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function TopBar() {
    const { system, drones, refresh } = useFleet();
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

    return (
        <header
            data-testid="top-bar"
            className="relative h-12 shrink-0 panel border-l-0 border-r-0 border-t-0 border-b-[#1E2430] flex items-center px-4 gap-6"
        >
            {/* Brand */}
            <div className="flex items-center gap-2">
                <div className="relative h-6 w-6">
                    <div className="absolute inset-0 border-2 border-cyan-400 rotate-45" />
                    <div className="absolute inset-1 bg-cyan-400 rotate-45" />
                </div>
                <div className="leading-none">
                    <div className="font-display text-base font-bold tracking-[0.22em] text-cyan-300">
                        MINERVA
                    </div>
                    <div className="font-mono text-[9px] tracking-[0.3em] text-slate-500">
                        VTOL C2 / SWARM CMD
                    </div>
                </div>
            </div>

            <div className="h-6 w-px bg-[#1E2430]" />

            {/* Live status pills */}
            <div className="flex items-center gap-2">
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
            <div className="hidden lg:flex h-6 min-w-[260px] max-w-[420px] overflow-hidden border border-[#1E2430] bg-[#0E1116] px-2">
                <div className="animate-ticker whitespace-nowrap font-mono text-[10px] text-slate-400 leading-6">
                    SYS · EKF HEALTHY · GCS LINK NOMINAL · GEOFENCE ACTIVE · GPS RTK LOCKED · RT-DETR ONLINE · MAVROS /mavros/state · PIXHAWK CUBE+ ·
                </div>
            </div>

            {/* Clock + abort */}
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
