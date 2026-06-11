import { useState } from "react";
import { Panel } from "../common/Panel";
import { swarmApi } from "../../lib/api";
import { useFleet } from "../../store/fleet";
import { toast } from "sonner";
import { Slider } from "../ui/slider";
import { cn } from "../../lib/utils";
import {
    GitMerge,
    Triangle,
    ArrowRight,
    Grid3x3,
    Compass,
    Target,
    Shield,
    Pause,
} from "lucide-react";

const FORMATIONS = [
    { id: "FOLLOW", label: "Follow Leader", icon: ArrowRight },
    { id: "WEDGE", label: "Wedge", icon: Triangle },
    { id: "V", label: "V-Formation", icon: GitMerge },
];

const ACTIONS = [
    {
        id: "GRID_SEARCH",
        label: "Grid Search",
        desc: "Sweep an area in parallel lanes",
        icon: Grid3x3,
        inputs: [
            ["width_m", "Width (m)", 600],
            ["height_m", "Height (m)", 400],
        ],
    },
    {
        id: "ORBIT",
        label: "Orbit Point",
        desc: "All drones loiter around a coord",
        icon: Compass,
        inputs: [["radius_m", "Radius (m)", 80]],
    },
    {
        id: "RALLY",
        label: "Rally Point",
        desc: "Assemble swarm at a single point",
        icon: Target,
        inputs: [],
    },
    {
        id: "PERIMETER",
        label: "Perimeter Patrol",
        desc: "Each drone holds a sector around home",
        icon: Shield,
        inputs: [["radius_m", "Radius (m)", 250]],
    },
    {
        id: "HOLD",
        label: "Hold Position",
        desc: "Station-keep — all drones LOITER",
        icon: Pause,
        inputs: [],
    },
];

export function SwarmCommandPanel() {
    const { refresh, selected } = useFleet();
    const [formation, setFormation] = useState("WEDGE");
    const [spacing, setSpacing] = useState([30]);
    const [activeAction, setActiveAction] = useState(null);
    const [actionParams, setActionParams] = useState({});
    const [busy, setBusy] = useState(false);

    const executeFormation = async () => {
        setBusy(true);
        try {
            await swarmApi.formation(formation, spacing[0]);
            toast(`FORMATION · ${formation}`, { description: `Spacing ${spacing[0]} m` });
            refresh();
        } catch {
            toast.error("Formation failed");
        } finally {
            setBusy(false);
        }
    };

    const executeAction = async (act) => {
        setBusy(true);
        try {
            const params = { ...actionParams };
            if (selected) {
                params.lat = params.lat ?? selected.lat;
                params.lon = params.lon ?? selected.lon;
            }
            await swarmApi.action(act.id, params);
            toast(`ACTION · ${act.label}`, { description: act.desc });
            refresh();
        } catch (e) {
            toast.error(`${act.label} failed`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Panel title="Swarm Tactics" accent="amber" testid="swarm-panel">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-3">
                {/* FORMATION column */}
                <div>
                    <div className="label-tactical mb-2">Formation</div>
                    <div className="grid grid-cols-3 gap-2">
                        {FORMATIONS.map((f) => {
                            const Icon = f.icon;
                            return (
                                <button
                                    key={f.id}
                                    data-testid={`formation-${f.id}`}
                                    onClick={() => setFormation(f.id)}
                                    className={cn(
                                        "flex flex-col items-center gap-1 border px-2 py-2 transition-colors",
                                        formation === f.id
                                            ? "border-cyan-400 bg-cyan-400/10 text-cyan-300 glow-cyan"
                                            : "border-[#2D3748] text-slate-400 hover:border-cyan-400/60 hover:text-cyan-200"
                                    )}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span className="font-mono text-[10px] uppercase tracking-widest">
                                        {f.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-3">
                        <div className="flex items-baseline justify-between">
                            <span className="label-tactical">Spacing</span>
                            <span className="font-mono text-sm text-cyan-300">{spacing[0]} m</span>
                        </div>
                        <Slider
                            data-testid="formation-spacing"
                            min={10}
                            max={120}
                            step={5}
                            value={spacing}
                            onValueChange={setSpacing}
                            className="mt-1"
                        />
                    </div>
                    <button
                        data-testid="formation-execute"
                        onClick={executeFormation}
                        disabled={busy}
                        className="mt-3 w-full border border-cyan-400 bg-cyan-400 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-black hover:bg-cyan-300 disabled:opacity-50"
                    >
                        {busy ? "TRANSMITTING…" : `EXECUTE ${formation}`}
                    </button>
                </div>

                {/* ACTIONS column */}
                <div>
                    <div className="label-tactical mb-2">Tactical Actions</div>
                    <div className="grid grid-cols-1 gap-1">
                        {ACTIONS.map((a) => {
                            const Icon = a.icon;
                            const isOpen = activeAction === a.id;
                            return (
                                <div
                                    key={a.id}
                                    className={cn(
                                        "border transition-colors",
                                        isOpen
                                            ? "border-amber-400 bg-amber-400/5"
                                            : "border-[#2D3748] hover:border-amber-400/60"
                                    )}
                                >
                                    <button
                                        data-testid={`action-${a.id}`}
                                        onClick={() => {
                                            setActiveAction(isOpen ? null : a.id);
                                            setActionParams({});
                                        }}
                                        className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                                    >
                                        <Icon className="h-4 w-4 text-amber-300" />
                                        <div className="flex-1">
                                            <div className="font-display text-xs uppercase tracking-widest text-slate-100">
                                                {a.label}
                                            </div>
                                            <div className="font-mono text-[10px] text-slate-500">
                                                {a.desc}
                                            </div>
                                        </div>
                                    </button>
                                    {isOpen && (
                                        <div className="border-t border-[#1E2430] bg-[#0E1116] p-2">
                                            {a.inputs.length > 0 && (
                                                <div className="mb-2 grid grid-cols-2 gap-1">
                                                    {a.inputs.map(([key, label, def]) => (
                                                        <label
                                                            key={key}
                                                            className="flex flex-col gap-0.5"
                                                        >
                                                            <span className="label-tactical">{label}</span>
                                                            <input
                                                                data-testid={`action-${a.id}-${key}`}
                                                                type="number"
                                                                defaultValue={def}
                                                                onChange={(e) =>
                                                                    setActionParams((p) => ({
                                                                        ...p,
                                                                        [key]: parseFloat(e.target.value) || def,
                                                                    }))
                                                                }
                                                                className="border border-[#2D3748] bg-[#050608] px-1.5 py-0.5 font-mono text-xs text-slate-100"
                                                            />
                                                        </label>
                                                    ))}
                                                </div>
                                            )}
                                            <button
                                                data-testid={`action-${a.id}-execute`}
                                                onClick={() => executeAction(a)}
                                                disabled={busy}
                                                className="w-full border border-amber-400 bg-amber-400 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-black hover:bg-amber-300 disabled:opacity-50"
                                            >
                                                EXECUTE
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </Panel>
    );
}
