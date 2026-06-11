import { useState } from "react";
import { WaypointPlanner } from "../components/mission/WaypointPlanner";
import { TacticalMap } from "../components/map/TacticalMap";
import { CameraFeed } from "../components/camera/CameraFeed";
import { useFleet } from "../store/fleet";

export default function MissionPlanner() {
    const { selected } = useFleet();
    const [waypoints, setWaypoints] = useState([]);

    return (
        <div className="grid h-full min-h-0 grid-cols-12 grid-rows-[1fr_240px] gap-2 p-2">
            {/* Top row: map (left) + waypoint planner (right) */}
            <div className="col-span-12 lg:col-span-7 min-h-0">
                <TacticalMap waypoints={waypoints} />
            </div>
            <div className="col-span-12 lg:col-span-5 min-h-0 overflow-hidden">
                <WaypointPlanner onChange={setWaypoints} />
            </div>

            {/* Bottom row: dual cameras */}
            <div className="col-span-12 lg:col-span-6 min-h-0">
                <CameraFeed
                    label="Front Cam"
                    source="front"
                    initialSourceKey="swarm"
                    droneId={selected?.id}
                    compact
                />
            </div>
            <div className="col-span-12 lg:col-span-6 min-h-0">
                <CameraFeed
                    label="Gimbal · EO/IR"
                    source="gimbal"
                    initialSourceKey="boats"
                    droneId={selected?.id}
                    compact
                />
            </div>
        </div>
    );
}
