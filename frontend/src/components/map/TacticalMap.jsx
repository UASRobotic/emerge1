import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, Tooltip, Polygon, useMap } from "react-leaflet";
import L from "leaflet";
import { useFleet } from "../../store/fleet";

// Tactical SVG marker — colored chevron arrow that rotates with heading
function makeIcon({ color = "#00F0FF", heading = 0, selected = false, label = "" }) {
    const ring = selected ? `<circle cx="20" cy="20" r="18" fill="none" stroke="${color}" stroke-width="1" opacity="0.6"/>` : "";
    const pulse = selected
        ? `<circle cx="20" cy="20" r="9" fill="none" stroke="${color}" stroke-width="1" opacity="0.8"><animate attributeName="r" from="9" to="18" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" from="0.8" to="0" dur="1.4s" repeatCount="indefinite"/></circle>`
        : "";
    return L.divIcon({
        className: "tactical-marker",
        html: `<div style="position:relative;width:40px;height:40px;transform:translate(-50%,-50%);">
            <svg viewBox="0 0 40 40" width="40" height="40">
                ${ring}${pulse}
                <g transform="rotate(${heading} 20 20)">
                    <polygon points="20,4 28,28 20,22 12,28" fill="${color}" stroke="#050608" stroke-width="1"/>
                </g>
                <text x="20" y="38" font-family="JetBrains Mono" font-size="8" fill="${color}" text-anchor="middle">${label}</text>
            </svg>
        </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
    });
}

function FlyToSelected({ selected }) {
    const map = useMap();
    useEffect(() => {
        if (selected) map.flyTo([selected.lat, selected.lon], map.getZoom(), { duration: 0.6 });
    }, [selected?.id, map]);
    return null;
}

const colorFor = (status) => (status === "OK" ? "#00F0FF" : status === "WARN" ? "#FFAB00" : "#FF2A2A");

export function TacticalMap({ waypoints = [] }) {
    const { drones, selected, selectedId, setSelectedId } = useFleet();

    const center = useMemo(
        () => (selected ? [selected.lat, selected.lon] : [42.6977, 23.3219]),
        [selected?.id]
    );

    const path = waypoints.map((w) => [w.lat, w.lon]);

    // Sofia AOR geofence
    const geofence = [
        [42.6800, 23.3000],
        [42.6800, 23.3500],
        [42.7150, 23.3500],
        [42.7150, 23.3000],
    ];

    // Threat / detection zones (Sofia)
    const threats = [
        { center: [42.7060, 23.3340], radius: 220, color: "#FF2A2A", label: "HOSTILE" },
        { center: [42.6920, 23.3100], radius: 160, color: "#FFAB00", label: "RADAR" },
    ];

    return (
        <div className="relative h-full w-full" data-testid="tactical-map">
            <MapContainer
                center={center}
                zoom={15}
                scrollWheelZoom
                style={{ height: "100%", width: "100%" }}
                zoomControl
                attributionControl
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; OpenStreetMap'
                />

                {/* Geofence */}
                <Polygon
                    positions={geofence}
                    pathOptions={{ color: "#00FF66", weight: 1, fillOpacity: 0.04, dashArray: "6 6" }}
                />

                {/* Mission path */}
                {path.length > 1 && (
                    <Polyline positions={path} pathOptions={{ color: "#00F0FF", weight: 2, dashArray: "2 4" }} />
                )}
                {waypoints.map((w) => (
                    <CircleMarker
                        key={w.seq}
                        center={[w.lat, w.lon]}
                        radius={5}
                        pathOptions={{ color: "#00F0FF", fillColor: "#050608", weight: 2, fillOpacity: 1 }}
                    >
                        <Tooltip direction="top" offset={[0, -5]} opacity={0.9}>
                            <span className="font-mono text-[10px]">WP{w.seq} · {w.action} · {w.alt}m</span>
                        </Tooltip>
                    </CircleMarker>
                ))}

                {/* Threat zones */}
                {threats.map((t, i) => (
                    <CircleMarker
                        key={i}
                        center={t.center}
                        radius={40}
                        pathOptions={{ color: t.color, fillColor: t.color, fillOpacity: 0.12, weight: 1, dashArray: "3 3" }}
                    >
                        <Tooltip direction="center" permanent={false}>
                            <span className="font-mono text-[10px]">{t.label}</span>
                        </Tooltip>
                    </CircleMarker>
                ))}

                {/* Drone markers */}
                {drones.map((d) => (
                    <Marker
                        key={d.id}
                        position={[d.lat, d.lon]}
                        icon={makeIcon({
                            color: colorFor(d.status),
                            heading: d.heading,
                            selected: d.id === selectedId,
                            label: d.id,
                        })}
                        eventHandlers={{ click: () => setSelectedId(d.id) }}
                    >
                        <Tooltip direction="top" offset={[0, -18]}>
                            <div className="font-mono text-[10px]">
                                <div className="text-cyan-300">{d.id} {d.callsign}</div>
                                <div>{d.mode} · {d.alt.toFixed(0)}m · {d.battery.toFixed(0)}%</div>
                            </div>
                        </Tooltip>
                    </Marker>
                ))}

                <FlyToSelected selected={selected} />
            </MapContainer>

            {/* Tactical overlay - corner readouts */}
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute left-2 top-2 panel px-2 py-1 font-mono text-[10px] text-cyan-300">
                    LAT {selected?.lat.toFixed(5) ?? "--"}°  LON {selected?.lon.toFixed(5) ?? "--"}°
                </div>
                <div className="absolute right-2 top-2 panel px-2 py-1 font-mono text-[10px] text-slate-300">
                    UTM · WGS84 · ZOOM 15
                </div>
                <div className="absolute left-2 bottom-6 panel px-2 py-1 font-mono text-[10px] text-emerald-300">
                    GEOFENCE: ACTIVE
                </div>
            </div>
        </div>
    );
}
