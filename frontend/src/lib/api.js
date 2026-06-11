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
};

export default client;
