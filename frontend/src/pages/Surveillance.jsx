import { useState } from "react";
import { CameraFeed } from "../components/camera/CameraFeed";
import { GimbalControl } from "../components/camera/GimbalControl";
import { DetectionFeed } from "../components/camera/DetectionFeed";
import { useFleet } from "../store/fleet";

export default function Surveillance() {
    const { selected } = useFleet();
    const [frontDets, setFrontDets] = useState([]);
    const [gimbalDets, setGimbalDets] = useState([]);

    return (
        <div className="grid h-full min-h-0 grid-cols-12 grid-rows-[1fr_auto_auto] gap-2 p-2">
            <div className="col-span-12 lg:col-span-6 min-h-[280px]">
                <CameraFeed
                    label="Front Cam · POV"
                    source="front"
                    useWebcam
                    droneId={selected?.id}
                    onDetections={setFrontDets}
                />
            </div>
            <div className="col-span-12 lg:col-span-6 min-h-[280px]">
                <CameraFeed
                    label="Gimbal Cam · EO/IR"
                    source="gimbal"
                    droneId={selected?.id}
                    onDetections={setGimbalDets}
                />
            </div>
            <div className="col-span-12">
                <GimbalControl />
            </div>
            <div className="col-span-12 h-[280px]">
                <DetectionFeed feeds={[frontDets, gimbalDets]} />
            </div>
        </div>
    );
}
