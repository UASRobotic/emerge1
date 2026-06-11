import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fleetApi, systemApi } from "../lib/api";

const FleetCtx = createContext(null);

const POLL_MS = 1500;

export function FleetProvider({ children }) {
    const [drones, setDrones] = useState([]);
    const [system, setSystem] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [error, setError] = useState(null);
    const timer = useRef(null);

    const tick = useCallback(async () => {
        try {
            const [d, s] = await Promise.all([fleetApi.list(), systemApi.status()]);
            setDrones(d);
            setSystem(s);
            setError(null);
        } catch (e) {
            setError(e?.message || "telemetry_error");
        }
    }, []);

    useEffect(() => {
        tick();
        timer.current = setInterval(tick, POLL_MS);
        return () => clearInterval(timer.current);
    }, [tick]);

    const selected = useMemo(
        () => drones.find((d) => d.id === selectedId) || drones[0] || null,
        [drones, selectedId]
    );

    const sendCommand = useCallback(async (id, command, params) => {
        const res = await fleetApi.command(id, command, params);
        await tick();
        return res;
    }, [tick]);

    const value = { drones, system, selected, selectedId, setSelectedId, error, refresh: tick, sendCommand };
    return <FleetCtx.Provider value={value}>{children}</FleetCtx.Provider>;
}

export function useFleet() {
    const ctx = useContext(FleetCtx);
    if (!ctx) throw new Error("useFleet must be used inside <FleetProvider>");
    return ctx;
}
