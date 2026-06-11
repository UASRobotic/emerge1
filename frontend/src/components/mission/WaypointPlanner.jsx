import { useEffect, useState } from "react";
import { missionApi } from "../../lib/api";
import { Panel, Pill } from "../common/Panel";
import { Plus, Trash2, Upload, Eraser } from "lucide-react";
import { toast } from "sonner";
import { Input } from "../ui/input";
import { ScrollArea } from "../ui/scroll-area";

const ACTIONS = ["TAKEOFF", "WAYPOINT", "LOITER", "RTL", "LAND"];

export function WaypointPlanner({ onChange }) {
    const [waypoints, setWaypoints] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const wp = await missionApi.get();
                setWaypoints(wp);
                onChange?.(wp);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const update = (i, patch) => {
        const next = waypoints.map((w, idx) => (idx === i ? { ...w, ...patch } : w));
        setWaypoints(next);
        onChange?.(next);
    };

    const addRow = () => {
        const last = waypoints[waypoints.length - 1] || { lat: 37.4275, lon: -122.1697, alt: 100, speed: 15 };
        const next = [
            ...waypoints,
            {
                seq: waypoints.length,
                lat: last.lat + 0.001,
                lon: last.lon + 0.001,
                alt: 100,
                speed: 15,
                action: "WAYPOINT",
                hold: 0,
            },
        ];
        setWaypoints(next);
        onChange?.(next);
    };

    const removeRow = (i) => {
        const next = waypoints.filter((_, idx) => idx !== i).map((w, seq) => ({ ...w, seq }));
        setWaypoints(next);
        onChange?.(next);
    };

    const upload = async () => {
        await missionApi.upload(waypoints);
        toast("MISSION UPLOADED", { description: `${waypoints.length} waypoints sent to vehicle` });
    };

    const clearAll = async () => {
        if (!window.confirm("Clear all waypoints?")) return;
        await missionApi.clear();
        setWaypoints([]);
        onChange?.([]);
        toast("MISSION CLEARED");
    };

    return (
        <Panel
            title={`Mission Waypoints · ${waypoints.length}`}
            accent="cyan"
            testid="waypoint-planner"
            actions={
                <div className="flex items-center gap-1">
                    <button
                        data-testid="wp-add-btn"
                        onClick={addRow}
                        className="flex items-center gap-1 border border-cyan-400/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-cyan-300 hover:bg-cyan-400 hover:text-black"
                    >
                        <Plus className="h-3 w-3" /> WP
                    </button>
                    <button
                        data-testid="wp-upload-btn"
                        onClick={upload}
                        className="flex items-center gap-1 border border-amber-400/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber-300 hover:bg-amber-400 hover:text-black"
                    >
                        <Upload className="h-3 w-3" /> Upload
                    </button>
                    <button
                        data-testid="wp-clear-btn"
                        onClick={clearAll}
                        className="flex items-center gap-1 border border-red-500/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-red-400 hover:bg-red-500 hover:text-black"
                    >
                        <Eraser className="h-3 w-3" /> Clear
                    </button>
                </div>
            }
        >
            <ScrollArea className="max-h-[420px]">
                <table className="w-full font-mono text-[11px]">
                    <thead className="bg-[#0E1116] text-slate-500">
                        <tr className="border-b border-[#1E2430]">
                            <th className="w-10 px-2 py-1 text-left">#</th>
                            <th className="px-2 py-1 text-left">ACTION</th>
                            <th className="px-2 py-1 text-right">LAT</th>
                            <th className="px-2 py-1 text-right">LON</th>
                            <th className="px-2 py-1 text-right">ALT</th>
                            <th className="px-2 py-1 text-right">SPD</th>
                            <th className="px-2 py-1 text-right">HOLD</th>
                            <th className="w-8 px-2 py-1"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={8} className="py-6 text-center text-slate-500">
                                    LOADING MISSION…
                                </td>
                            </tr>
                        ) : (
                            waypoints.map((w, i) => (
                                <tr
                                    key={i}
                                    data-testid={`wp-row-${i}`}
                                    className="border-b border-[#0E1116] hover:bg-cyan-400/5"
                                >
                                    <td className="px-2 py-1 text-cyan-300">{w.seq}</td>
                                    <td className="px-2 py-1">
                                        <select
                                            value={w.action}
                                            onChange={(e) => update(i, { action: e.target.value })}
                                            className="bg-[#0E1116] border border-[#2D3748] text-slate-200 text-[11px] px-1 py-0.5"
                                        >
                                            {ACTIONS.map((a) => (
                                                <option key={a} value={a}>
                                                    {a}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    {["lat", "lon", "alt", "speed", "hold"].map((k) => (
                                        <td key={k} className="px-1 py-1 text-right">
                                            <input
                                                value={w[k]}
                                                onChange={(e) => update(i, { [k]: parseFloat(e.target.value) || 0 })}
                                                className="w-20 bg-transparent border border-transparent hover:border-[#2D3748] focus:border-cyan-400 text-right text-slate-100 px-1 py-0.5 outline-none"
                                                inputMode="decimal"
                                            />
                                        </td>
                                    ))}
                                    <td className="px-1 py-1 text-right">
                                        <button
                                            data-testid={`wp-remove-${i}`}
                                            onClick={() => removeRow(i)}
                                            className="text-slate-500 hover:text-red-400"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </ScrollArea>
        </Panel>
    );
}
