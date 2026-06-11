import { useEffect, useState } from "react";
import { Panel, Pill } from "../common/Panel";
import { ScrollArea } from "../ui/scroll-area";
import { detectApi } from "../../lib/api";
import { Eye, Plus, AlertCircle } from "lucide-react";
import { cn } from "../../lib/utils";

const EVENT_STYLE = {
    track_start:     { color: "cyan",  icon: Plus, label: "TRACK START" },
    class_confirmed: { color: "green", icon: Eye,  label: "ID CONFIRMED" },
    track_lost:      { color: "amber", icon: AlertCircle, label: "TRACK LOST" },
};

const CLASS_COLOR = {
    drone: "red", helicopter: "red", airplane: "red",
    boat: "cyan", ship: "cyan",
    car: "amber", truck: "amber", bus: "amber",
    person: "green",
};

export function DetectionLog({ source = null, height = "h-full" }) {
    const [events, setEvents] = useState([]);

    useEffect(() => {
        let id;
        const tick = async () => {
            try {
                const evts = await detectApi.log(source, 80);
                setEvents(evts);
            } catch {
                /* ignore */
            }
        };
        tick();
        id = setInterval(tick, 1500);
        return () => clearInterval(id);
    }, [source]);

    const startedCount = events.filter((e) => e.event === "track_start").length;
    const lostCount = events.filter((e) => e.event === "track_lost").length;
    const confirmedCount = events.filter((e) => e.event === "class_confirmed").length;

    return (
        <Panel
            title="RT-DETR · Detection Log"
            accent="amber"
            testid="detection-feed"
            actions={
                <div className="flex items-center gap-1">
                    <Pill accent="cyan">{startedCount} NEW</Pill>
                    <Pill accent="green">{confirmedCount} ID</Pill>
                    <Pill accent="amber">{lostCount} LOST</Pill>
                </div>
            }
        >
            <ScrollArea className={cn(height)}>
                <table className="w-full font-mono text-[10px]">
                    <thead className="sticky top-0 bg-[#0E1116] text-slate-500">
                        <tr className="border-b border-[#1E2430]">
                            <th className="px-2 py-1 text-left">TIME</th>
                            <th className="px-2 py-1 text-left">EVENT</th>
                            <th className="px-2 py-1 text-left">SRC</th>
                            <th className="px-2 py-1 text-left">CLASS</th>
                            <th className="px-2 py-1 text-right">TRACK</th>
                            <th className="px-2 py-1 text-right">CONF</th>
                        </tr>
                    </thead>
                    <tbody>
                        {events.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-6 text-center text-slate-600">
                                    AWAITING DETECTIONS…
                                </td>
                            </tr>
                        ) : (
                            events.map((e, i) => {
                                const style = EVENT_STYLE[e.event] || EVENT_STYLE.track_start;
                                const Icon = style.icon;
                                return (
                                    <tr
                                        key={`${e.track_id}-${e.t}-${i}`}
                                        data-testid={`detection-row-${i}`}
                                        className="border-b border-[#0E1116] hover:bg-cyan-400/5"
                                    >
                                        <td className="px-2 py-1 text-slate-400 tabular-nums">
                                            {new Date(e.t * 1000).toISOString().slice(11, 19)}
                                        </td>
                                        <td className="px-2 py-1">
                                            <span
                                                className={cn(
                                                    "inline-flex items-center gap-1 border px-1 py-0.5",
                                                    style.color === "cyan" && "border-cyan-400/60 text-cyan-300",
                                                    style.color === "green" && "border-emerald-400/60 text-emerald-300",
                                                    style.color === "amber" && "border-amber-400/60 text-amber-300"
                                                )}
                                            >
                                                <Icon className="h-2.5 w-2.5" />
                                                {style.label}
                                            </span>
                                        </td>
                                        <td className="px-2 py-1 text-slate-300 uppercase">{e.source}</td>
                                        <td className="px-2 py-1">
                                            <Pill accent={CLASS_COLOR[e.class] || "slate"}>{e.class}</Pill>
                                        </td>
                                        <td className="px-2 py-1 text-right text-cyan-300 tabular-nums">
                                            #{e.track_id}
                                        </td>
                                        <td className="px-2 py-1 text-right text-slate-200 tabular-nums">
                                            {(e.confidence * 100).toFixed(1)}%
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </ScrollArea>
        </Panel>
    );
}
