import { useEffect, useState } from "react";
import { TacticalMap } from "../components/map/TacticalMap";
import { TelemetryPanel } from "../components/telemetry/TelemetryPanel";
import { SwarmGrid } from "../components/swarm/SwarmGrid";
import { missionApi } from "../lib/api";

export default function MissionConsole() {
    const [waypoints, setWaypoints] = useState([]);

    useEffect(() => {
        missionApi.get().then(setWaypoints).catch(() => {});
    }, []);

    return (
        <div className="grid h-full min-h-0 grid-cols-12 grid-rows-[1fr_auto] gap-2 p-2 tactical-grid">
            {/* Map (large) */}
            <div className="col-span-12 lg:col-span-8 row-span-1 min-h-0">
                <TacticalMap waypoints={waypoints} />
            </div>

            {/* Right rail telemetry */}
            <aside className="col-span-12 lg:col-span-4 row-span-1 min-h-0 overflow-hidden">
                <TelemetryPanel />
            </aside>

            {/* Bottom swarm strip */}
            <div className="col-span-12 row-span-1">
                <SwarmGrid />
            </div>
        </div>
    );
}
