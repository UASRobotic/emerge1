import { useEffect, useRef, useState } from "react";
import { detectApi } from "../../lib/api";
import { Pill } from "../common/Panel";
import { Video, Lock, Unlock } from "lucide-react";
import { cn } from "../../lib/utils";

// Curated sample sources. Each has a preferred video URL + image fallback.
export const SAMPLE_SOURCES = {
    swarm: {
        label: "Drone Swarm · Aerial",
        videos: [
            "https://assets.mixkit.co/active_storage/video_items/100451/1722262147/100451-video-720.mp4",
            "https://cdn.pixabay.com/video/2020/10/06/51810-465247228_large.mp4",
        ],
        poster: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&q=80&w=1200",
    },
    boats: {
        label: "Boats · Top-down",
        videos: [
            "https://assets.mixkit.co/active_storage/video_items/100089/1721742081/100089-video-720.mp4",
            "https://cdn.pixabay.com/video/2020/04/13/35741-409812989_large.mp4",
        ],
        poster: "https://images.unsplash.com/photo-1494522855954-71bc1f4bbd06?auto=format&fit=crop&q=80&w=1200",
    },
    road: {
        label: "Road · POV",
        videos: [
            "https://assets.mixkit.co/active_storage/video_items/82862/1714506000/82862-video-720.mp4",
            "https://cdn.pixabay.com/video/2021/10/04/91744-628568911_large.mp4",
        ],
        poster: "https://images.unsplash.com/photo-1506146332240-5e638ce8e938?auto=format&fit=crop&q=80&w=1200",
    },
    webcam: {
        label: "Webcam (live)",
        videos: [],
        poster: "https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&q=80&w=1200",
    },
};

const COLOR_BY_CLASS = {
    car: "#FFAB00", truck: "#FFAB00", bus: "#FFAB00",
    boat: "#00F0FF",
    airplane: "#FF2A2A", helicopter: "#FF2A2A",
    person: "#00FF66",
};

export function CameraFeed({
    label,
    source = "front",        // backend detection source label
    initialSourceKey = "road",
    droneId,
    onDetections,
    detectionInterval = 1500,
    showSourcePicker = true,
    compact = false,
}) {
    const [sourceKey, setSourceKey] = useState(initialSourceKey);
    const videoRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [streamErr, setStreamErr] = useState(null);
    const [videoIdx, setVideoIdx] = useState(0);
    const [videoFailed, setVideoFailed] = useState(false);
    const [detections, setDetections] = useState([]);
    const [locked, setLocked] = useState(false);

    const src = SAMPLE_SOURCES[sourceKey];
    const useWebcam = sourceKey === "webcam";

    // Reset failure state when switching sources
    useEffect(() => {
        setVideoIdx(0);
        setVideoFailed(false);
        setStreamErr(null);
    }, [sourceKey]);

    // Webcam stream
    useEffect(() => {
        if (!useWebcam) {
            if (stream) {
                stream.getTracks().forEach((t) => t.stop());
                setStream(null);
            }
            return;
        }
        let active = true;
        (async () => {
            try {
                const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                if (!active) {
                    s.getTracks().forEach((t) => t.stop());
                    return;
                }
                setStream(s);
                if (videoRef.current) videoRef.current.srcObject = s;
            } catch (e) {
                setStreamErr(e?.message || "no_webcam");
            }
        })();
        return () => {
            active = false;
        };
    }, [useWebcam, sourceKey, stream]);

    // RT-DETR polling
    useEffect(() => {
        let id;
        const run = async () => {
            try {
                const res = await detectApi.run(source, 4);
                setDetections(res.detections);
                onDetections?.(res.detections);
            } catch {
                /* ignore */
            }
        };
        run();
        id = setInterval(run, detectionInterval);
        return () => clearInterval(id);
    }, [source, detectionInterval, onDetections]);

    const onVideoErr = () => {
        if (videoIdx + 1 < (src?.videos?.length || 0)) {
            setVideoIdx((i) => i + 1);
        } else {
            setVideoFailed(true);
        }
    };

    const renderMedia = () => {
        if (useWebcam) {
            if (streamErr) {
                return (
                    <img src={src.poster} alt={label} className="absolute inset-0 h-full w-full object-cover" />
                );
            }
            return (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 h-full w-full object-cover"
                />
            );
        }
        if (videoFailed || !src?.videos?.length) {
            return (
                <img
                    src={src.poster}
                    alt={label}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            );
        }
        return (
            <video
                key={`${sourceKey}-${videoIdx}`}
                src={src.videos[videoIdx]}
                autoPlay
                loop
                muted
                playsInline
                onError={onVideoErr}
                poster={src.poster}
                className="absolute inset-0 h-full w-full object-cover"
            />
        );
    };

    return (
        <div
            data-testid={`camera-${source}`}
            className="panel relative flex h-full flex-col overflow-hidden"
        >
            <div className="flex items-center justify-between gap-2 border-b border-[#1E2430] px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                    <Video className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="font-display text-[11px] uppercase tracking-[0.2em] text-slate-200 truncate">
                        {label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 truncate">
                        {droneId} · {source.toUpperCase()}
                    </span>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                    {showSourcePicker && (
                        <select
                            data-testid={`cam-src-${source}`}
                            value={sourceKey}
                            onChange={(e) => setSourceKey(e.target.value)}
                            className="border border-[#2D3748] bg-[#0E1116] px-1 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                            {Object.entries(SAMPLE_SOURCES).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v.label}
                                </option>
                            ))}
                        </select>
                    )}
                    {!compact && <Pill accent="green">REC</Pill>}
                    {!compact && <Pill accent="cyan">30 FPS</Pill>}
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
                        {locked ? "LOCK" : "FREE"}
                    </button>
                </div>
            </div>

            <div className="relative flex-1 scanlines overflow-hidden bg-black">
                {renderMedia()}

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

                {/* HUD */}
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
                        {useWebcam && streamErr
                            ? "FALLBACK · NO CAM"
                            : useWebcam
                            ? "WEBCAM LIVE"
                            : videoFailed
                            ? "IMAGE FALLBACK"
                            : `SAMPLE · ${src.label}`}
                    </div>
                </div>
            </div>
        </div>
    );
}
