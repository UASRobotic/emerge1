import { useEffect, useRef, useState } from "react";
import { Panel, Pill } from "../common/Panel";
import { consoleApi } from "../../lib/api";
import { useFleet } from "../../store/fleet";
import { TerminalSquare, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

const QUICK = [
    "status",
    "help",
    "ports",
    "arm V-01",
    "takeoff V-01 80",
    "mode V-02 RTL",
    "formation WEDGE 40",
    "abort_all",
];

function colorFor(line) {
    if (line.t === "in") return "text-cyan-300";
    if (line.t === "err") return "text-red-400";
    if (line.t === "sys") return "text-amber-300";
    return "text-slate-200";
}

export function CommandConsole({ compact = false }) {
    const { setSelectedId, refresh } = useFleet();
    const [lines, setLines] = useState([
        { t: "sys", msg: "IRIS OPS console — type 'help' for command list" },
    ]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const histRef = useRef([]);
    const histIdx = useRef(-1);
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [lines]);

    const run = async (cmd) => {
        if (!cmd.trim()) return;
        setLines((L) => [...L, { t: "in", msg: `> ${cmd}` }]);
        histRef.current = [cmd, ...histRef.current].slice(0, 50);
        histIdx.current = -1;
        setBusy(true);
        try {
            const res = await consoleApi.exec(cmd);
            if (res.clear) {
                setLines([{ t: "sys", msg: "console cleared" }]);
            } else if (res.ok) {
                setLines((L) => [...L, { t: "out", msg: res.out }]);
                if (res.select) setSelectedId(res.select);
                refresh();
            } else {
                setLines((L) => [...L, { t: "err", msg: res.out || "command failed" }]);
            }
        } catch (e) {
            setLines((L) => [...L, { t: "err", msg: e?.message || "exec failed" }]);
        } finally {
            setBusy(false);
        }
    };

    const onSubmit = (e) => {
        e.preventDefault();
        const cmd = input;
        setInput("");
        run(cmd);
    };

    const onKeyDown = (e) => {
        if (e.key === "ArrowUp") {
            e.preventDefault();
            const next = Math.min(histRef.current.length - 1, histIdx.current + 1);
            histIdx.current = next;
            if (histRef.current[next]) setInput(histRef.current[next]);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            const next = Math.max(-1, histIdx.current - 1);
            histIdx.current = next;
            setInput(next === -1 ? "" : histRef.current[next] || "");
        }
    };

    return (
        <Panel
            title="Command Console"
            accent="amber"
            testid="command-console"
            actions={
                <div className="flex items-center gap-1">
                    <Pill accent="cyan">{lines.length} lines</Pill>
                </div>
            }
        >
            <div className="flex h-full flex-col">
                {/* Quick chips */}
                <div className="flex flex-wrap gap-1 border-b border-[#1E2430] p-2">
                    {QUICK.map((c) => (
                        <button
                            key={c}
                            data-testid={`console-quick-${c.replace(/\s+/g, "-")}`}
                            onClick={() => run(c)}
                            className="border border-[#2D3748] bg-[#0E1116] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                        >
                            {c}
                        </button>
                    ))}
                </div>

                {/* Output */}
                <div
                    ref={scrollRef}
                    data-testid="console-output"
                    className={cn(
                        "flex-1 min-h-0 overflow-y-auto bg-[#050608] p-2 font-mono text-[11px] leading-relaxed",
                        compact ? "max-h-[180px]" : "max-h-[260px]"
                    )}
                >
                    {lines.map((l, i) => (
                        <pre key={i} className={cn("whitespace-pre-wrap break-words", colorFor(l))}>
                            {l.msg}
                        </pre>
                    ))}
                </div>

                {/* Input */}
                <form
                    onSubmit={onSubmit}
                    className="flex items-center border-t border-[#1E2430] bg-[#0E1116] px-2"
                >
                    <ChevronRight className="h-3.5 w-3.5 text-cyan-400" />
                    <input
                        data-testid="console-input"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={onKeyDown}
                        disabled={busy}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="type a command (e.g. arm V-01) — ↑ for history"
                        className="flex-1 bg-transparent px-2 py-2 font-mono text-xs text-cyan-100 outline-none placeholder:text-slate-600"
                    />
                    <button
                        type="submit"
                        disabled={busy}
                        data-testid="console-submit"
                        className="border border-cyan-400/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-cyan-300 hover:bg-cyan-400 hover:text-black disabled:opacity-50"
                    >
                        EXEC
                    </button>
                </form>
            </div>
        </Panel>
    );
}
