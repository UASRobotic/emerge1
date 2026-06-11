import { useState } from "react";
import { Panel } from "../common/Panel";
import { swarmApi } from "../../lib/api";
import { useFleet } from "../../store/fleet";
import { toast } from "sonner";
import { Slider } from "../ui/slider";
import { cn } from "../../lib/utils";

const FORMATIONS = [
    { id: "LINE", label: "Line", svg: "M2 12 L22 12" },
    { id: "WEDGE", label: "Wedge", svg: "M2 22 L12 4 L22 22" },
    { id: "DIAMOND", label: "Diamond", svg: "M12 3 L21 12 L12 21 L3 12 Z" },
    { id: "V", label: "V-Form", svg: "M3 4 L12 20 L21 4" },
    { id: "FOLLOW", label: "Follow", svg: "M4 4 L20 20 M4 12 L16 12" },
];

export function FormationControl() {
    const { refresh } = useFleet();
    const [selected, setSelected] = useState("WEDGE");
    const [spacing, setSpacing] = useState([30]);
    const [busy, setBusy] = useState(false);

    const execute = async () => {
        setBusy(true);
        try {
            await swarmApi.formation(selected, spacing[0]);
            toast(`FORMATION SET: ${selected}`, { description: `Spacing ${spacing[0]} m` });
            refresh();
        } catch (e) {
            toast.error("Formation command failed");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Panel title="Swarm Formation Control" accent="amber" testid="formation-panel">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3">
                <div className="grid grid-cols-5 gap-2">
                    {FORMATIONS.map((f) => (
                        <button
                            key={f.id}
                            data-testid={`formation-${f.id}`}
                            onClick={() => setSelected(f.id)}
                            className={cn(
                                "flex flex-col items-center gap-1 border p-2 transition-colors",
                                selected === f.id
                                    ? "border-cyan-400 bg-cyan-400/10 text-cyan-300 glow-cyan"
                                    : "border-[#2D3748] text-slate-400 hover:border-cyan-400/60 hover:text-cyan-200"
                            )}
                        >
                            <svg viewBox="0 0 24 24" className="h-6 w-6">
                                <path d={f.svg} fill="none" stroke="currentColor" strokeWidth="1.6" />
                            </svg>
                            <span className="font-mono text-[10px] uppercase tracking-widest">
                                {f.label}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="flex flex-col justify-between gap-3">
                    <div>
                        <div className="flex items-baseline justify-between">
                            <span className="label-tactical">Spacing</span>
                            <span className="font-mono text-sm text-cyan-300">
                                {spacing[0]} m
                            </span>
                        </div>
                        <Slider
                            data-testid="formation-spacing"
                            min={10}
                            max={120}
                            step={5}
                            value={spacing}
                            onValueChange={setSpacing}
                            className="mt-2"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 panel px-2 py-1.5 font-mono text-[11px] text-slate-300">
                            TARGET → <span className="text-cyan-300">{selected}</span> @ {spacing[0]}m
                        </div>
                        <button
                            data-testid="formation-execute"
                            onClick={execute}
                            disabled={busy}
                            className="border border-cyan-400 bg-cyan-400 px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-black hover:bg-cyan-300 disabled:opacity-50"
                        >
                            {busy ? "TRANSMITTING…" : "EXECUTE"}
                        </button>
                    </div>
                </div>
            </div>
        </Panel>
    );
}
