import { cn } from "../../lib/utils";

export function Panel({ title, accent = "cyan", actions, className, children, testid }) {
    const accentClass = {
        cyan: "border-l-cyan-400",
        amber: "border-l-amber-400",
        red: "border-l-red-500",
        green: "border-l-emerald-400",
        none: "",
    }[accent] || "";

    return (
        <section
            data-testid={testid}
            className={cn(
                "panel relative flex flex-col",
                accent !== "none" && "border-l-2",
                accentClass,
                className
            )}
        >
            {title && (
                <header className="flex items-center justify-between px-3 py-2 border-b border-[#1E2430]">
                    <h3 className="font-display text-[11px] uppercase tracking-[0.18em] text-slate-300">
                        {title}
                    </h3>
                    {actions}
                </header>
            )}
            <div className="flex-1 min-h-0">{children}</div>
        </section>
    );
}

export function Stat({ label, value, unit, accent = "white", testid }) {
    const color = {
        white: "text-slate-50",
        cyan: "text-cyan-300",
        amber: "text-amber-300",
        red: "text-red-400",
        green: "text-emerald-300",
    }[accent];
    return (
        <div data-testid={testid} className="flex items-baseline justify-between gap-2 py-1">
            <span className="label-tactical">{label}</span>
            <span className={cn("font-mono text-sm font-semibold tabular-nums", color)}>
                {value}
                {unit && <span className="ml-1 text-[10px] text-slate-500">{unit}</span>}
            </span>
        </div>
    );
}

export function Pill({ children, accent = "slate", className, testid }) {
    const map = {
        slate: "border-slate-600 text-slate-300",
        cyan: "border-cyan-400/60 text-cyan-300 bg-cyan-400/5",
        amber: "border-amber-400/60 text-amber-300 bg-amber-400/5",
        red: "border-red-500/60 text-red-400 bg-red-500/5",
        green: "border-emerald-400/60 text-emerald-300 bg-emerald-400/5",
        magenta: "border-fuchsia-400/60 text-fuchsia-300 bg-fuchsia-400/5",
    };
    return (
        <span
            data-testid={testid}
            className={cn(
                "inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest",
                map[accent],
                className
            )}
        >
            {children}
        </span>
    );
}

export function StatusDot({ status }) {
    const color =
        status === "OK"
            ? "bg-emerald-400"
            : status === "WARN"
            ? "bg-amber-400"
            : "bg-red-500";
    const pulse = status !== "OK" ? "animate-pulse-red" : "";
    return <span className={cn("inline-block h-2 w-2 rounded-full", color, pulse)} />;
}
