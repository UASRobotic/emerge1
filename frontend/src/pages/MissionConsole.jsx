import { useEffect, useState } from "react";
import { TacticalMap } from "../components/map/TacticalMap";
import { TelemetryPanel } from "../components/telemetry/TelemetryPanel";
import { CommandConsole } from "../components/console/CommandConsole";
import { missionApi } from "../lib/api";

export default function MissionConsole() {
    const [waypoints, setWaypoints] = useState([]);

    useEffect(() => {
        missionApi.get().then(setWaypoints).catch(() => {});
    }, []);

    return (
        <div className="grid h-full min-h-0 grid-cols-12 grid-rows-[1fr_240px] gap-2 p-2 tactical-grid">
            {/* Map — main view */}
            <div className="col-span-12 md:col-span-8 row-span-1 min-h-[300px]">
                <TacticalMap waypoints={waypoints} />
            </div>

            {/* Telemetry rail — full-height, no wasted space */}
            <aside className="col-span-12 md:col-span-4 row-span-2 min-h-0 overflow-hidden">
                <TelemetryPanel />
            </aside>

            {/* Terminal */}
            <div className="col-span-12 md:col-span-8 row-span-1 min-h-0">
                <CommandConsole />
            </div>
        </div>
    );
}
