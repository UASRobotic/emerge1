import { useEffect, useRef, useState } from "react";
import { detectApi } from "../../lib/api";
import { Pill } from "../common/Panel";
import { Crosshair, Video, Lock, Unlock } from "lucide-react";
import { cn } from "../../lib/utils";

const FALLBACK_IMAGE = {
    front: "https://images.unsplash.com/photo-1506146332240-5e638ce8e938?auto=format&fit=crop&q=80&w=1200",
    gimbal: "https://images.unsplash.com/photo-1494522855954-71bc1f4bbd06?auto=format&fit=crop&q=80&w=1200",
};

const COLOR_BY_CLASS = {
    car: "#FFAB00",
    truck: "#FFAB00",
    bus: "#FFAB00",
    boat: "#00F0FF",
    airplane: "#FF2A2A",
    helicopter: "#FF2A2A",
    person: "#00FF66",
};

export function CameraFeed({
    label,
    source = "front",
    useWebcam = false,
    droneId,
    onDetections,
    detectionInterval = 1500,
}) {
    const videoRef = useRef(null);
    const imgRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [streamErr, setStreamErr] = useState(null);
    const [detections, setDetections] = useState([]);
    const [locked, setLocked] = useState(false);

    // Webcam
    useEffect(() => {
        if (!useWebcam) return;
        let active = true;
        (async () => {
            try {
                const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                if (!active) {
                    s.getTracks().forEach((t) => t.stop());
                    return;
                }
                setStream(s);
                if (videoRef.current) {
                    videoRef.current.srcObject = s;
                }
            } catch (e) {
                setStreamErr(e?.message || "no_webcam");
            }
        })();
        return () => {
            active = false;
            if (stream) stream.getTracks().forEach((t) => t.stop());
        };
    }, [useWebcam]);

    // RT-DETR detection polling
    useEffect(() => {
        let id;
        const run = async () => {
            try {
                const res = await detectApi.run(source, 4);
                setDetections(res.detections);
                onDetections?.(res.detections);
            } catch (e) {
                /* ignore */
            }
        };
        run();
        id = setInterval(run, detectionInterval);
        return () => clearInterval(id);
    }, [source, detectionInterval, onDetections]);

    const showWebcam = useWebcam && !streamErr;
    const fallback = FALLBACK_IMAGE[source] || FALLBACK_IMAGE.front;

    return (
        <div
            data-testid={`camera-${source}`}
            className="panel relative h-full flex flex-col overflow-hidden"
        >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#1E2430] px-3 py-2">
                <div className="flex items-center gap-2">
                    <Video className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="font-display text-[11px] uppercase tracking-[0.2em] text-slate-200">
                        {label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                        {droneId} · {source.toUpperCase()}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Pill accent="green">REC</Pill>
                    <Pill accent="cyan">1080p · 30 FPS</Pill>
                    <button
                        data-testid={`lock-${source}`}
                        onClick={() => setLocked((v) => !v)}
                        className={cn(
                            "flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest",
                            locked
                                ? "border-amber-400 bg-amber-400/10 text-amber-300"
                                : "border-slate-600 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300"
                        )}
                    >
                        {locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                        {locked ? "LOCKED" : "FREE"}
                    </button>
                </div>
            </div>

            {/* Feed */}
            <div className="relative flex-1 scanlines bg-black overflow-hidden">
                {showWebcam ? (
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                ) : (
                    <img
                        ref={imgRef}
                        src={fallback}
                        alt={label}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                )}

                {/* Detection overlays */}
                <div className="absolute inset-0">
                    {detections.map((d) => {
                        const [x, y, w, h] = d.bbox;
                        const color = COLOR_BY_CLASS[d.class] || "#00F0FF";
                        return (
                            <div
                                key={d.id}
                                data-testid={`bbox-${d.id}`}
                                className="absolute"
                                style={{
                                    left: `${x * 100}%`,
                                    top: `${y * 100}%`,
                                    width: `${w * 100}%`,
                                    height: `${h * 100}%`,
                                    border: `1px solid ${color}`,
                                    boxShadow: `0 0 8px ${color}80`,
                                }}
                            >
                                {/* corner brackets */}
                                {["tl", "tr", "bl", "br"].map((c) => (
                                    <span
                                        key={c}
                                        className="absolute h-2 w-2"
                                        style={{
                                            borderColor: color,
                                            borderStyle: "solid",
                                            ...(c === "tl" && { top: -1, left: -1, borderWidth: "2px 0 0 2px" }),
                                            ...(c === "tr" && { top: -1, right: -1, borderWidth: "2px 2px 0 0" }),
                                            ...(c === "bl" && { bottom: -1, left: -1, borderWidth: "0 0 2px 2px" }),
                                            ...(c === "br" && { bottom: -1, right: -1, borderWidth: "0 2px 2px 0" }),
                                        }}
                                    />
                                ))}
                                <span
                                    className="absolute -top-4 left-0 px-1 font-mono text-[9px] uppercase tracking-widest"
                                    style={{ backgroundColor: color, color: "#050608" }}
                                >
                                    {d.class} {Math.round(d.confidence * 100)}%
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Crosshair */}
                <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                >
                    <line x1={0} y1={50} x2={42} y2={50} stroke="#00F0FF" strokeWidth="0.2" opacity="0.7" />
                    <line x1={58} y1={50} x2={100} y2={50} stroke="#00F0FF" strokeWidth="0.2" opacity="0.7" />
                    <line x1={50} y1={0} x2={50} y2={42} stroke="#00F0FF" strokeWidth="0.2" opacity="0.7" />
                    <line x1={50} y1={58} x2={50} y2={100} stroke="#00F0FF" strokeWidth="0.2" opacity="0.7" />
                    <circle cx={50} cy={50} r={4} fill="none" stroke="#00F0FF" strokeWidth="0.2" />
                    <circle cx={50} cy={50} r={0.4} fill="#FFAB00" />
                </svg>

                {/* HUD readouts */}
                <div className="pointer-events-none absolute inset-0 p-2 font-mono text-[10px] text-cyan-300">
                    <div className="absolute left-2 top-2 flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                        REC · {new Date().toISOString().slice(11, 19)}
                    </div>
                    <div className="absolute right-2 top-2">
                        RT-DETR · {detections.length} TGT
                    </div>
                    <div className="absolute bottom-2 left-2">
                        ZOOM 1.0x · F/2.8
                    </div>
                    <div className="absolute bottom-2 right-2">
                        {streamErr && useWebcam ? "FALLBACK · NO CAM" : showWebcam ? "WEBCAM" : "SAMPLE FEED"}
                    </div>
                </div>
            </div>
        </div>
    );
}
