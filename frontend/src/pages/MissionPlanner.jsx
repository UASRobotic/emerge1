import { useState } from "react";
import { WaypointPlanner } from "../components/mission/WaypointPlanner";
import { TacticalMap } from "../components/map/TacticalMap";

export default function MissionPlanner() {
    const [waypoints, setWaypoints] = useState([]);

    return (
        <div className="grid h-full min-h-0 grid-cols-12 gap-2 p-2">
            <div className="col-span-12 lg:col-span-7 min-h-[420px]">
                <TacticalMap waypoints={waypoints} />
            </div>
            <div className="col-span-12 lg:col-span-5 min-h-0 overflow-auto">
                <WaypointPlanner onChange={setWaypoints} />
            </div>
        </div>
    );
}
