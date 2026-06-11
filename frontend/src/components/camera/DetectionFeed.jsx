import { useEffect, useState } from "react";
import { Panel, Pill } from "../common/Panel";
import { ScrollArea } from "../ui/scroll-area";

const CLASS_COLOR = {
    car: "amber",
    truck: "amber",
    bus: "amber",
    boat: "cyan",
    airplane: "red",
    helicopter: "red",
    person: "green",
};

export function DetectionFeed({ feeds }) {
    // `feeds` is an array of latest detection batches from camera feeds, in order
    const [history, setHistory] = useState([]);

    useEffect(() => {
        if (!feeds) return;
        const flat = feeds.flat();
        if (!flat.length) return;
        setHistory((prev) => [...flat, ...prev].slice(0, 80));
    }, [feeds]);

    return (
        <Panel
            title="RT-DETR Detection Log"
            accent="amber"
            testid="detection-feed"
            actions={<Pill accent="amber">{history.length} EVENTS</Pill>}
        >
            <ScrollArea className="h-full">
                <table className="w-full font-mono text-[10px]">
                    <thead className="sticky top-0 bg-[#0E1116] text-slate-500">
                        <tr className="border-b border-[#1E2430]">
                            <th className="px-2 py-1 text-left">TIME</th>
                            <th className="px-2 py-1 text-left">SRC</th>
                            <th className="px-2 py-1 text-left">CLASS</th>
                            <th className="px-2 py-1 text-right">CONF</th>
                            <th className="px-2 py-1 text-right">TRACK</th>
                            <th className="px-2 py-1 text-right">BBOX</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-6 text-center text-slate-600">
                                    AWAITING DETECTIONS…
                                </td>
                            </tr>
                        ) : (
                            history.map((d, i) => (
                                <tr
                                    key={`${d.id}-${i}`}
                                    data-testid={`detection-row-${i}`}
                                    className="border-b border-[#0E1116] hover:bg-cyan-400/5"
                                >
                                    <td className="px-2 py-1 text-slate-400">
                                        {new Date(d.timestamp * 1000).toISOString().slice(11, 19)}
                                    </td>
                                    <td className="px-2 py-1 text-slate-300">{d.source}</td>
                                    <td className="px-2 py-1">
                                        <Pill accent={CLASS_COLOR[d.class] || "slate"}>{d.class}</Pill>
                                    </td>
                                    <td className="px-2 py-1 text-right text-slate-100">
                                        {(d.confidence * 100).toFixed(1)}%
                                    </td>
                                    <td className="px-2 py-1 text-right text-cyan-300">#{d.track_id}</td>
                                    <td className="px-2 py-1 text-right text-slate-500">
                                        {d.bbox.map((b) => b.toFixed(2)).join(" ")}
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
