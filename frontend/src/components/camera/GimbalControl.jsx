import { useState } from "react";
import { Panel } from "../common/Panel";
import { Slider } from "../ui/slider";
import { Switch } from "../ui/switch";
import { Target, Crosshair, RotateCcw } from "lucide-react";

export function GimbalControl() {
    const [pan, setPan] = useState(0);
    const [tilt, setTilt] = useState(-20);
    const [zoom, setZoom] = useState([1]);
    const [stab, setStab] = useState(true);
    const [trackTarget, setTrackTarget] = useState(false);

    const handleDrag = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const x = ((e.clientX - cx) / (rect.width / 2)) * 90;
        const y = ((e.clientY - cy) / (rect.height / 2)) * 60;
        setPan(Math.max(-90, Math.min(90, x)));
        setTilt(Math.max(-60, Math.min(60, -y)));
    };

    return (
        <Panel title="Gimbal · Pan/Tilt/Zoom" accent="cyan" testid="gimbal-panel">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3">
                {/* Pan/tilt pad */}
                <div
                    role="application"
                    data-testid="gimbal-pad"
                    onMouseMove={(e) => e.buttons === 1 && handleDrag(e)}
                    onClick={handleDrag}
                    className="relative aspect-square cursor-crosshair border border-cyan-400/40 bg-[#050608]"
                >
                    <svg viewBox="-100 -100 200 200" className="h-full w-full">
                        <circle cx={0} cy={0} r={95} fill="none" stroke="#1E2430" strokeWidth={1} />
                        <circle cx={0} cy={0} r={60} fill="none" stroke="#1E2430" strokeWidth={1} />
                        <circle cx={0} cy={0} r={30} fill="none" stroke="#1E2430" strokeWidth={1} />
                        <line x1={-95} y1={0} x2={95} y2={0} stroke="#1E2430" strokeWidth={0.5} />
                        <line x1={0} y1={-95} x2={0} y2={95} stroke="#1E2430" strokeWidth={0.5} />

                        {/* target dot */}
                        <g transform={`translate(${pan} ${-tilt})`}>
                            <circle r={6} fill="none" stroke="#00F0FF" strokeWidth={1.5} />
                            <line x1={-10} y1={0} x2={-4} y2={0} stroke="#00F0FF" strokeWidth={1.5} />
                            <line x1={4} y1={0} x2={10} y2={0} stroke="#00F0FF" strokeWidth={1.5} />
                            <line x1={0} y1={-10} x2={0} y2={-4} stroke="#00F0FF" strokeWidth={1.5} />
                            <line x1={0} y1={4} x2={0} y2={10} stroke="#00F0FF" strokeWidth={1.5} />
                            <circle r={1} fill="#FFAB00" />
                        </g>
                    </svg>
                    <div className="absolute left-1 top-1 font-mono text-[10px] text-cyan-300">PAN/TILT</div>
                    <div className="absolute right-1 bottom-1 font-mono text-[10px] text-slate-300">
                        {pan.toFixed(0)}° / {tilt.toFixed(0)}°
                    </div>
                </div>

                {/* Zoom + options */}
                <div className="space-y-4">
                    <div>
                        <div className="flex items-baseline justify-between">
                            <span className="label-tactical">Zoom</span>
                            <span className="font-mono text-sm text-cyan-300">{zoom[0].toFixed(1)}x</span>
                        </div>
                        <Slider min={1} max={30} step={0.5} value={zoom} onValueChange={setZoom} className="mt-2" data-testid="zoom-slider" />
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="label-tactical">Stabilization</span>
                        <Switch checked={stab} onCheckedChange={setStab} data-testid="stab-switch" />
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="label-tactical">Track Target</span>
                        <Switch checked={trackTarget} onCheckedChange={setTrackTarget} data-testid="track-switch" />
                    </div>
                    <button
                        onClick={() => {
                            setPan(0);
                            setTilt(-20);
                            setZoom([1]);
                        }}
                        data-testid="gimbal-recenter"
                        className="flex w-full items-center justify-center gap-1 border border-slate-600 px-2 py-1.5 font-mono text-[11px] uppercase tracking-widest text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                    >
                        <RotateCcw className="h-3 w-3" /> Recenter
                    </button>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col gap-2">
                    <button
                        data-testid="lock-target-btn"
                        className="flex items-center justify-center gap-2 border border-amber-400 bg-amber-400/10 px-2 py-2 font-mono text-xs uppercase tracking-widest text-amber-300 hover:bg-amber-400 hover:text-black"
                    >
                        <Target className="h-4 w-4" />
                        LOCK SELECTED TARGET
                    </button>
                    <button
                        data-testid="mark-poi-btn"
                        className="flex items-center justify-center gap-2 border border-cyan-400 bg-cyan-400/10 px-2 py-2 font-mono text-xs uppercase tracking-widest text-cyan-300 hover:bg-cyan-400 hover:text-black"
                    >
                        <Crosshair className="h-4 w-4" />
                        MARK POINT OF INTEREST
                    </button>
                    <div className="panel p-2">
                        <div className="grid grid-cols-2 gap-1 font-mono text-[10px]">
                            <span className="text-slate-500">FOV</span>
                            <span className="text-right text-slate-100">{(60 / zoom[0]).toFixed(1)}°</span>
                            <span className="text-slate-500">STAB</span>
                            <span className="text-right text-slate-100">{stab ? "ON" : "OFF"}</span>
                            <span className="text-slate-500">TRK</span>
                            <span className="text-right text-slate-100">{trackTarget ? "AUTO" : "MANUAL"}</span>
                        </div>
                    </div>
                </div>
            </div>
        </Panel>
    );
}
