import { useEffect, useState } from "react";
import { Panel, Stat, Pill } from "../common/Panel";
import { connectionApi } from "../../lib/api";
import { useFleet } from "../../store/fleet";
import { toast } from "sonner";
import { Cable, Plug, PlugZap, RefreshCw } from "lucide-react";
import { cn } from "../../lib/utils";

const BAUDS = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];

export function ConnectionPanel() {
    const { connection, reconnect } = useFleet();
    const [ports, setPorts] = useState([]);
    const [mode, setMode] = useState(connection?.mode || "sim");
    const [port, setPort] = useState(connection?.port || "/dev/ttyACM0");
    const [baud, setBaud] = useState(connection?.baud || 57600);
    const [busy, setBusy] = useState(false);

    const loadPorts = async () => {
        try {
            const p = await connectionApi.ports();
            setPorts(p);
        } catch {
            /* ignore */
        }
    };

    useEffect(() => {
        loadPorts();
    }, []);

    useEffect(() => {
        if (connection) {
            setMode(connection.mode);
            setPort(connection.port);
            setBaud(connection.baud);
        }
    }, [connection]);

    const onConnect = async () => {
        setBusy(true);
        try {
            await reconnect(mode, port, Number(baud));
            toast(`Adapter → ${mode.toUpperCase()}`, {
                description: mode === "live" ? `Port ${port} @ ${baud}` : "Simulation mode",
            });
        } catch (e) {
            toast.error(`Connect failed: ${e?.response?.data?.detail || e?.message}`);
        } finally {
            setBusy(false);
        }
    };

    const onDisconnect = async () => {
        setBusy(true);
        try {
            await connectionApi.disconnect();
            toast("Datalink dropped");
        } finally {
            setBusy(false);
        }
    };

    const stateAccent =
        connection?.state === "connected"
            ? "green"
            : connection?.state === "live_simulated"
            ? "amber"
            : connection?.state === "disconnected"
            ? "red"
            : "slate";

    return (
        <Panel
            title="Datalink · Connection"
            accent={stateAccent}
            testid="connection-panel"
            actions={
                <Pill accent={stateAccent}>{connection?.state ?? "INIT"}</Pill>
            }
        >
            <div className="grid gap-3 p-3">
                {/* Mode switch */}
                <div className="grid grid-cols-2 gap-2">
                    <button
                        data-testid="conn-mode-sim"
                        onClick={() => setMode("sim")}
                        className={cn(
                            "border px-3 py-2 font-mono text-[11px] uppercase tracking-widest transition-colors",
                            mode === "sim"
                                ? "border-cyan-400 bg-cyan-400/10 text-cyan-300 glow-cyan"
                                : "border-[#2D3748] text-slate-400 hover:border-cyan-400/60"
                        )}
                    >
                        SIMULATION (SITL)
                    </button>
                    <button
                        data-testid="conn-mode-live"
                        onClick={() => setMode("live")}
                        className={cn(
                            "border px-3 py-2 font-mono text-[11px] uppercase tracking-widest transition-colors",
                            mode === "live"
                                ? "border-amber-400 bg-amber-400/10 text-amber-300 glow-amber"
                                : "border-[#2D3748] text-slate-400 hover:border-amber-400/60"
                        )}
                    >
                        LIVE (Pixhawk)
                    </button>
                </div>

                {/* Port + baud */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_140px_auto] gap-2">
                    <div className="flex">
                        <select
                            data-testid="conn-port"
                            value={port}
                            onChange={(e) => setPort(e.target.value)}
                            className="flex-1 border border-[#2D3748] bg-[#0E1116] px-2 py-1.5 font-mono text-xs text-slate-200"
                        >
                            <option value={port}>{port}</option>
                            {ports
                                .filter((p) => p.device !== port)
                                .map((p) => (
                                    <option key={p.device} value={p.device}>
                                        {p.device} — {p.desc}
                                    </option>
                                ))}
                        </select>
                        <button
                            data-testid="conn-refresh-ports"
                            onClick={loadPorts}
                            className="border border-[#2D3748] border-l-0 px-2 text-slate-400 hover:text-cyan-300"
                            title="Rescan ports"
                        >
                            <RefreshCw className="h-3 w-3" />
                        </button>
                    </div>
                    <select
                        data-testid="conn-baud"
                        value={baud}
                        onChange={(e) => setBaud(Number(e.target.value))}
                        className="border border-[#2D3748] bg-[#0E1116] px-2 py-1.5 font-mono text-xs text-slate-200"
                    >
                        {BAUDS.map((b) => (
                            <option key={b} value={b}>{b} baud</option>
                        ))}
                    </select>
                    <div className="flex gap-1">
                        <button
                            data-testid="conn-connect-btn"
                            onClick={onConnect}
                            disabled={busy}
                            className="flex items-center gap-1 border border-cyan-400 bg-cyan-400 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-black hover:bg-cyan-300 disabled:opacity-50"
                        >
                            <PlugZap className="h-3.5 w-3.5" />
                            CONNECT
                        </button>
                        <button
                            data-testid="conn-disconnect-btn"
                            onClick={onDisconnect}
                            disabled={busy}
                            className="flex items-center gap-1 border border-red-500/60 px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest text-red-400 hover:bg-red-500 hover:text-black"
                        >
                            <Plug className="h-3.5 w-3.5" />
                            DROP
                        </button>
                    </div>
                </div>

                {/* State summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                    <div className="panel p-2">
                        <Stat label="Mode" value={connection?.mode?.toUpperCase() ?? "—"} accent="cyan" />
                        <Stat label="State" value={connection?.state ?? "—"} />
                        <Stat label="Port" value={connection?.port ?? "—"} />
                        <Stat label="Baud" value={connection?.baud ?? "—"} />
                    </div>
                    <div className="panel p-2 font-mono text-[11px] leading-relaxed text-slate-400">
                        {connection?.last_error ? (
                            <span className="text-amber-300">{connection.last_error}</span>
                        ) : (
                            <>
                                <div className="text-slate-300">Connection guide</div>
                                <ul className="mt-1 list-disc pl-4 text-slate-500">
                                    <li>USB: <span className="text-cyan-300">/dev/ttyACM0 @ 115200</span></li>
                                    <li>Telemetry radio: <span className="text-cyan-300">/dev/ttyUSB0 @ 57600</span></li>
                                    <li>Jetson TELEM2: <span className="text-cyan-300">/dev/ttyTHS1 @ 921600</span></li>
                                    <li>SITL: <span className="text-cyan-300">udp:127.0.0.1:14550</span></li>
                                </ul>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </Panel>
    );
}
