import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API, timeout: 15000 });

export const fleetApi = {
    list: () => client.get("/fleet").then((r) => r.data.drones),
    get: (id) => client.get(`/fleet/${id}`).then((r) => r.data),
    command: (id, command, params = {}) =>
        client.post(`/fleet/${id}/command`, { command, params }).then((r) => r.data),
};

export const swarmApi = {
    formation: (formation, spacing) =>
        client.post("/swarm/formation", { formation, spacing }).then((r) => r.data),
    abortAll: () => client.post("/swarm/abort").then((r) => r.data),
};

export const systemApi = {
    status: () => client.get("/system/status").then((r) => r.data),
};

export const connectionApi = {
    get: () => client.get("/connection").then((r) => r.data),
    set: (mode, port, baud) =>
        client.post("/connection", { mode, port, baud }).then((r) => r.data),
    disconnect: () => client.post("/connection/disconnect").then((r) => r.data),
    ports: () => client.get("/connection/ports").then((r) => r.data.ports),
};

export const consoleApi = {
    exec: (cmd) => client.post("/console/execute", { cmd }).then((r) => r.data),
    history: () => client.get("/console/history").then((r) => r.data.history),
};

export const detectApi = {
    run: (source = "front", max_objects = 4, classes = null) =>
        client
            .post("/detect", { source, max_objects, classes })
            .then((r) => r.data),
};

export const missionApi = {
    get: () => client.get("/mission").then((r) => r.data.waypoints),
    upload: (waypoints) => client.post("/mission", { waypoints }).then((r) => r.data),
    clear: () => client.post("/mission/clear").then((r) => r.data),
    reset: () => client.post("/mission/reset").then((r) => r.data),
};

export default client;
