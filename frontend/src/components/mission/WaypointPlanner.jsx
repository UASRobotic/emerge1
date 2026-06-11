import { useEffect, useState } from "react";
import { missionApi } from "../../lib/api";
import { Panel, Pill } from "../common/Panel";
import {
    Plus,
    Trash2,
    Upload,
    Eraser,
    RotateCcw,
    ChevronUp,
    ChevronDown,
    Copy,
} from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "../ui/scroll-area";
import { cn } from "../../lib/utils";

// ArduPilot mission commands grouped — superset relevant to a VTOL plane
export const ARDUPILOT_COMMANDS = [
    // NAV
    { id: "TAKEOFF",        group: "NAV", mavCmdId: 22,  desc: "Take off to altitude",
      params: [{ name: "Pitch Angle" }, { name: "—" }, { name: "—" }, { name: "Yaw" }] },
    { id: "WAYPOINT",       group: "NAV", mavCmdId: 16,  desc: "Fly to waypoint",
      params: [{ name: "Delay (s)" }, { name: "Accept Radius (m)" }, { name: "Pass Radius (m)" }, { name: "Yaw" }] },
    { id: "SPLINE_WAYPOINT",group: "NAV", mavCmdId: 82,  desc: "Spline waypoint",
      params: [{ name: "Delay (s)" }, { name: "—" }, { name: "—" }, { name: "—" }] },
    { id: "LOITER_UNLIM",   group: "NAV", mavCmdId: 17,  desc: "Loiter indefinitely",
      params: [{ name: "—" }, { name: "—" }, { name: "Radius (m)" }, { name: "Yaw" }] },
    { id: "LOITER_TIME",    group: "NAV", mavCmdId: 19,  desc: "Loiter for N seconds",
      params: [{ name: "Time (s)" }, { name: "—" }, { name: "Radius (m)" }, { name: "Yaw" }] },
    { id: "LOITER_TURNS",   group: "NAV", mavCmdId: 18,  desc: "Loiter for N turns",
      params: [{ name: "Turns" }, { name: "—" }, { name: "Radius (m)" }, { name: "Yaw" }] },
    { id: "LOITER_TO_ALT",  group: "NAV", mavCmdId: 31,  desc: "Loiter until alt reached",
      params: [{ name: "Heading Req" }, { name: "Radius (m)" }, { name: "—" }, { name: "Xtrack" }] },
    { id: "RTL",            group: "NAV", mavCmdId: 20,  desc: "Return to launch",
      params: [{ name: "—" }, { name: "—" }, { name: "—" }, { name: "—" }] },
    { id: "LAND",           group: "NAV", mavCmdId: 21,  desc: "Land at lat/lon",
      params: [{ name: "Abort Alt" }, { name: "Land Mode" }, { name: "—" }, { name: "Yaw" }] },
    { id: "VTOL_TAKEOFF",   group: "NAV", mavCmdId: 84,  desc: "VTOL transition + climb",
      params: [{ name: "Heading" }, { name: "—" }, { name: "—" }, { name: "Yaw" }] },
    { id: "VTOL_LAND",      group: "NAV", mavCmdId: 85,  desc: "VTOL transition + land",
      params: [{ name: "—" }, { name: "Approach Alt" }, { name: "—" }, { name: "Yaw" }] },
    { id: "DO_VTOL_TRANSITION", group: "NAV", mavCmdId: 3000, desc: "Force VTOL ↔ FW transition",
      params: [{ name: "State (3=FW,4=MC)" }, { name: "—" }, { name: "—" }, { name: "—" }] },
    // DO
    { id: "DO_SET_ROI",     group: "DO", mavCmdId: 201, desc: "Set region of interest",
      params: [{ name: "ROI Mode" }, { name: "WP Index" }, { name: "ROI Idx" }, { name: "—" }] },
    { id: "DO_SET_SERVO",   group: "DO", mavCmdId: 183, desc: "Set servo PWM",
      params: [{ name: "Servo #" }, { name: "PWM (us)" }, { name: "—" }, { name: "—" }] },
    { id: "DO_DIGICAM_CONTROL", group: "DO", mavCmdId: 203, desc: "Trigger camera",
      params: [{ name: "Shot" }, { name: "Cmd ID" }, { name: "Shutter" }, { name: "—" }] },
    { id: "DO_MOUNT_CONTROL", group: "DO", mavCmdId: 205, desc: "Gimbal control",
      params: [{ name: "Pitch" }, { name: "Roll" }, { name: "Yaw" }, { name: "Mode" }] },
    { id: "DO_CHANGE_SPEED",group: "DO", mavCmdId: 178, desc: "Change cruise speed",
      params: [{ name: "Type (0=AS)" }, { name: "Speed (m/s)" }, { name: "Throttle" }, { name: "—" }] },
    { id: "DO_JUMP",        group: "DO", mavCmdId: 177, desc: "Jump to mission index",
      params: [{ name: "WP Index" }, { name: "Repeat" }, { name: "—" }, { name: "—" }] },
    { id: "DO_GUIDED_LIMITS", group: "DO", mavCmdId: 222, desc: "Set guided-mode limits",
      params: [{ name: "Timeout (s)" }, { name: "Min Alt" }, { name: "Max Alt" }, { name: "Horz Radius" }] },
    // CONDITION
    { id: "CONDITION_DELAY",    group: "COND", mavCmdId: 112, desc: "Delay before next cmd",
      params: [{ name: "Time (s)" }, { name: "—" }, { name: "—" }, { name: "—" }] },
    { id: "CONDITION_DISTANCE", group: "COND", mavCmdId: 114, desc: "Wait for distance",
      params: [{ name: "Distance (m)" }, { name: "—" }, { name: "—" }, { name: "—" }] },
    { id: "CONDITION_YAW",      group: "COND", mavCmdId: 115, desc: "Reach target yaw",
      params: [{ name: "Yaw" }, { name: "Speed" }, { name: "Direction" }, { name: "Relative" }] },
];

const CMD_BY_ID = Object.fromEntries(ARDUPILOT_COMMANDS.map((c) => [c.id, c]));
const GROUP_COLOR = { NAV: "cyan", DO: "amber", COND: "magenta" };

export function WaypointPlanner({ onChange }) {
    const [waypoints, setWaypoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [groupFilter, setGroupFilter] = useState("ALL");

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

    const sync = (next) => {
        setWaypoints(next);
        onChange?.(next);
    };

    const update = (i, patch) => {
        sync(waypoints.map((w, idx) => (idx === i ? { ...w, ...patch } : w)));
    };

    const move = (i, dir) => {
        const j = i + dir;
        if (j < 0 || j >= waypoints.length) return;
        const next = [...waypoints];
        [next[i], next[j]] = [next[j], next[i]];
        sync(next.map((w, seq) => ({ ...w, seq })));
    };

    const addRow = (action = "WAYPOINT") => {
        const last = waypoints[waypoints.length - 1] || {
            lat: 42.6977,
            lon: 23.3219,
            alt: 100,
            speed: 16,
        };
        const next = [
            ...waypoints,
            {
                seq: waypoints.length,
                lat: last.lat + 0.001,
                lon: last.lon + 0.001,
                alt: last.alt || 100,
                speed: last.speed || 16,
                action,
                hold: 0,
                p1: 0,
                p2: 5,
                p3: 0,
                p4: 0,
            },
        ];
        sync(next);
    };

    const duplicate = (i) => {
        const src = waypoints[i];
        const next = [
            ...waypoints.slice(0, i + 1),
            { ...src, seq: src.seq },
            ...waypoints.slice(i + 1),
        ].map((w, seq) => ({ ...w, seq }));
        sync(next);
    };

    const removeRow = (i) => {
        sync(waypoints.filter((_, idx) => idx !== i).map((w, seq) => ({ ...w, seq })));
    };

    const upload = async () => {
        await missionApi.upload(waypoints);
        toast("MISSION UPLOADED", { description: `${waypoints.length} items sent to vehicle` });
    };

    const clearAll = async () => {
        if (!window.confirm("Clear all waypoints?")) return;
        await missionApi.clear();
        sync([]);
        toast("MISSION CLEARED");
    };

    const reset = async () => {
        const data = await missionApi.reset();
        const wp = await missionApi.get();
        sync(wp);
        toast(`MISSION RESET · ${data.count} items`);
    };

    const visibleCmds = ARDUPILOT_COMMANDS.filter(
        (c) => groupFilter === "ALL" || c.group === groupFilter
    );

    return (
        <Panel
            title={`Mission Plan · ${waypoints.length} items`}
            accent="cyan"
            testid="waypoint-planner"
            actions={
                <div className="flex items-center gap-1">
                    <button
                        data-testid="wp-add-btn"
                        onClick={() => addRow("WAYPOINT")}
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
                        data-testid="wp-reset-btn"
                        onClick={reset}
                        className="flex items-center gap-1 border border-cyan-400/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-cyan-300 hover:bg-cyan-400 hover:text-black"
                    >
                        <RotateCcw className="h-3 w-3" /> Reset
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
            <div className="flex h-full flex-col">
                {/* Command palette */}
                <div className="border-b border-[#1E2430] p-2">
                    <div className="mb-1 flex items-center gap-1">
                        <span className="label-tactical">Add Command</span>
                        <div className="ml-2 flex gap-1">
                            {["ALL", "NAV", "DO", "COND"].map((g) => (
                                <button
                                    key={g}
                                    data-testid={`cmd-filter-${g}`}
                                    onClick={() => setGroupFilter(g)}
                                    className={cn(
                                        "border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest",
                                        groupFilter === g
                                            ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                                            : "border-[#2D3748] text-slate-400 hover:border-cyan-400/60"
                                    )}
                                >
                                    {g}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {visibleCmds.map((c) => (
                            <button
                                key={c.id}
                                data-testid={`add-cmd-${c.id}`}
                                title={`${c.desc}  ·  MAV_CMD_NAV_${c.id} (${c.mavCmdId})`}
                                onClick={() => addRow(c.id)}
                                className="border border-[#2D3748] bg-[#0E1116] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300"
                            >
                                <span
                                    className={cn(
                                        "mr-1 text-[8px] font-bold",
                                        GROUP_COLOR[c.group] === "cyan" && "text-cyan-400",
                                        GROUP_COLOR[c.group] === "amber" && "text-amber-400",
                                        GROUP_COLOR[c.group] === "magenta" && "text-fuchsia-400"
                                    )}
                                >
                                    {c.group}
                                </span>
                                {c.id}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Plan table */}
                <ScrollArea className="flex-1">
                    <table className="w-full font-mono text-[11px]">
                        <thead className="bg-[#0E1116] text-slate-500 sticky top-0">
                            <tr className="border-b border-[#1E2430]">
                                <th className="w-8 px-1 py-1 text-left">#</th>
                                <th className="px-2 py-1 text-left">COMMAND</th>
                                <th className="px-2 py-1 text-right">LAT</th>
                                <th className="px-2 py-1 text-right">LON</th>
                                <th className="px-2 py-1 text-right">ALT</th>
                                <th className="px-2 py-1 text-right">P1</th>
                                <th className="px-2 py-1 text-right">P2</th>
                                <th className="px-2 py-1 text-right">P3</th>
                                <th className="px-2 py-1 text-right">P4</th>
                                <th className="w-20 px-1 py-1"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={10} className="py-6 text-center text-slate-500">
                                        LOADING MISSION…
                                    </td>
                                </tr>
                            ) : waypoints.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="py-8 text-center text-slate-600">
                                        NO MISSION · pick a command above or press RESET
                                    </td>
                                </tr>
                            ) : (
                                waypoints.map((w, i) => {
                                    const def = CMD_BY_ID[w.action];
                                    const groupColor = def ? GROUP_COLOR[def.group] : "slate";
                                    return (
                                        <tr
                                            key={i}
                                            data-testid={`wp-row-${i}`}
                                            className="border-b border-[#0E1116] hover:bg-cyan-400/5"
                                            title={def?.desc}
                                        >
                                            <td className="px-1 py-1 text-cyan-300">{w.seq}</td>
                                            <td className="px-2 py-1">
                                                <select
                                                    value={w.action}
                                                    onChange={(e) => update(i, { action: e.target.value })}
                                                    className="bg-[#0E1116] border border-[#2D3748] text-slate-200 text-[11px] px-1 py-0.5 max-w-[160px]"
                                                >
                                                    {ARDUPILOT_COMMANDS.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.group} · {c.id}
                                                        </option>
                                                    ))}
                                                </select>
                                                <div className="mt-0.5 font-mono text-[9px] text-slate-500 truncate max-w-[180px]">
                                                    {def?.params.map((p) => p.name).join(" / ")}
                                                </div>
                                            </td>
                                            {["lat", "lon", "alt", "p1", "p2", "p3", "p4"].map((k) => (
                                                <td key={k} className="px-1 py-1 text-right">
                                                    <input
                                                        value={w[k] ?? 0}
                                                        onChange={(e) =>
                                                            update(i, { [k]: parseFloat(e.target.value) || 0 })
                                                        }
                                                        className="w-20 bg-transparent border border-transparent hover:border-[#2D3748] focus:border-cyan-400 text-right text-slate-100 px-1 py-0.5 outline-none"
                                                        inputMode="decimal"
                                                    />
                                                </td>
                                            ))}
                                            <td className="px-1 py-1">
                                                <div className="flex justify-end gap-0.5">
                                                    <button
                                                        data-testid={`wp-up-${i}`}
                                                        onClick={() => move(i, -1)}
                                                        className="text-slate-500 hover:text-cyan-300"
                                                    >
                                                        <ChevronUp className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        data-testid={`wp-down-${i}`}
                                                        onClick={() => move(i, 1)}
                                                        className="text-slate-500 hover:text-cyan-300"
                                                    >
                                                        <ChevronDown className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        data-testid={`wp-dup-${i}`}
                                                        onClick={() => duplicate(i)}
                                                        className="text-slate-500 hover:text-amber-300"
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        data-testid={`wp-remove-${i}`}
                                                        onClick={() => removeRow(i)}
                                                        className="text-slate-500 hover:text-red-400"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </ScrollArea>
            </div>
        </Panel>
    );
}
