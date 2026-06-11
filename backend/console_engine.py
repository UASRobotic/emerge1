"""
Console / Terminal command engine for IRIS.

Accepts simple MAVLink/MAVProxy-like commands and dispatches them
against the MavlinkAdapter. Supports:

    arm <id>                e.g. arm V-01
    disarm <id>
    mode <id> <MODE>        e.g. mode V-02 RTL
    rtl <id>
    loiter <id>
    takeoff <id> <alt>      e.g. takeoff V-01 80
    land <id>
    abort_all
    formation <name> [spacing]   e.g. formation WEDGE 40
    select <id>             (handled client-side too)
    connect <sim|live> [port] [baud]
    disconnect
    status
    help
"""
from __future__ import annotations

from typing import Tuple, List

from mavlink_adapter import adapter


HELP_LINES = [
    "arm <id>                       arm vehicle (e.g. arm V-01)",
    "disarm <id>                    disarm vehicle",
    "mode <id> <MODE>               set flight mode (AUTO/GUIDED/RTL/LOITER/...)",
    "rtl <id>                       return to launch",
    "loiter <id>                    set LOITER mode",
    "takeoff <id> <alt>             arm + GUIDED + alt target",
    "land <id>                      LAND",
    "abort_all                      ABORT — RTL all",
    "formation <FOLLOW|WEDGE|V> [s] apply formation (3 supported)",
    "grid [lat lon w h]             distribute swarm into search lanes",
    "orbit [lat lon r]              every drone orbits a point",
    "rally [lat lon]                assemble swarm at point",
    "perimeter [radius_m]           patrol a perimeter around home",
    "hold                           every drone LOITER in place",
    "select <id>                    select active vehicle (UI-only)",
    "connect <sim|live> [port] [baud]   switch adapter mode",
    "disconnect                     drop datalink",
    "status                         show connection + fleet summary",
    "ports                          list available serial ports / endpoints",
    "clear                          clear console history",
    "help                           show this help",
]


def _ok(out: str, **extra) -> dict:
    return {"ok": True, "out": out, **extra}


def _err(out: str) -> dict:
    return {"ok": False, "out": out}


def execute(line: str) -> dict:
    """Execute a single console command and return a result dict."""
    line = (line or "").strip()
    if not line:
        return _err("empty command")
    parts = line.split()
    cmd = parts[0].lower()
    args = parts[1:]

    if cmd in ("help", "?"):
        return _ok("\n".join(HELP_LINES))

    if cmd == "status":
        st = adapter.state()
        drones = adapter.list_drones()
        return _ok(
            f"adapter: mode={st['mode']} state={st['state']} port={st['port']} baud={st['baud']}\n"
            f"fleet: {len(drones)} drones — armed={sum(1 for d in drones if d['armed'])}",
            data={"state": st, "fleet_count": len(drones)},
        )

    if cmd == "ports":
        ports = adapter.list_ports()
        lines = [f"  {p['device']:<35} {p['desc']}" for p in ports]
        return _ok("available endpoints:\n" + "\n".join(lines), data=ports)

    if cmd == "connect":
        if not args:
            return _err("usage: connect <sim|live> [port] [baud]")
        mode = args[0]
        port = args[1] if len(args) > 1 else None
        baud = int(args[2]) if len(args) > 2 and args[2].isdigit() else None
        res = adapter.connect(mode, port, baud)
        if not res.get("ok"):
            return _err(f"connect failed: {res.get('error')}")
        st = res["state"]
        return _ok(f"connected → mode={st['mode']} state={st['state']} port={st['port']}@{st['baud']}", data=st)

    if cmd == "disconnect":
        adapter.disconnect()
        return _ok("datalink dropped")

    if cmd == "abort_all":
        n = 0
        for d in adapter.list_drones():
            adapter.send_command(d["id"], "RTL")
            n += 1
        return _ok(f"ABORT — {n} vehicles routed to RTL")

    if cmd == "formation":
        if not args:
            return _err("usage: formation <FOLLOW|WEDGE|V> [spacing]")
        name = args[0].upper()
        spacing = float(args[1]) if len(args) > 1 else 30.0
        res = adapter.apply_formation(name, spacing)
        if not res.get("ok"):
            return _err(f"formation failed: {res.get('error')}")
        return _ok(f"formation {name} @ {spacing} m applied")

    if cmd in ("grid", "grid_search"):
        params = {}
        if len(args) >= 2:
            params["lat"] = float(args[0])
            params["lon"] = float(args[1])
        if len(args) >= 4:
            params["width_m"] = float(args[2])
            params["height_m"] = float(args[3])
        res = adapter.swarm_action("GRID_SEARCH", params)
        return _ok(f"grid search assigned · {res.get('lanes')} lanes") if res.get("ok") else _err(res.get("error", "fail"))

    if cmd == "orbit":
        params = {}
        if len(args) >= 2:
            params["lat"] = float(args[0])
            params["lon"] = float(args[1])
        if len(args) >= 3:
            params["radius_m"] = float(args[2])
        res = adapter.swarm_action("ORBIT", params)
        return _ok(f"orbit @ {params.get('radius_m', 80)} m") if res.get("ok") else _err(res.get("error", "fail"))

    if cmd == "rally":
        params = {}
        if len(args) >= 2:
            params["lat"] = float(args[0])
            params["lon"] = float(args[1])
        res = adapter.swarm_action("RALLY", params)
        return _ok("rally — swarm assembling") if res.get("ok") else _err(res.get("error", "fail"))

    if cmd in ("perimeter", "patrol"):
        params = {}
        if len(args) >= 1:
            params["radius_m"] = float(args[0])
        res = adapter.swarm_action("PERIMETER", params)
        return _ok(f"perimeter patrol @ {res.get('radius_m')} m") if res.get("ok") else _err(res.get("error", "fail"))

    if cmd == "hold":
        res = adapter.swarm_action("HOLD")
        return _ok("swarm holding position (LOITER)") if res.get("ok") else _err(res.get("error", "fail"))

    if cmd == "select":
        if not args:
            return _err("usage: select <id>")
        return _ok(f"selected {args[0].upper()}", select=args[0].upper())

    # Per-vehicle commands  (need id as first arg)
    PER_VEHICLE = {
        "arm": ("ARM", None),
        "disarm": ("DISARM", None),
        "rtl": ("RTL", None),
        "loiter": ("LOITER", None),
        "land": ("LAND", None),
    }
    if cmd in PER_VEHICLE:
        if not args:
            return _err(f"usage: {cmd} <id>")
        drone_id = args[0].upper()
        mav_cmd, _ = PER_VEHICLE[cmd]
        res = adapter.send_command(drone_id, mav_cmd)
        if not res.get("ok"):
            return _err(res.get("error", "command failed"))
        d = res["drone"]
        return _ok(f"{drone_id} → {mav_cmd} ack  (mode={d['mode']} armed={d['armed']})")

    if cmd == "takeoff":
        if len(args) < 2:
            return _err("usage: takeoff <id> <alt>")
        drone_id = args[0].upper()
        try:
            alt = float(args[1])
        except ValueError:
            return _err("alt must be numeric")
        res = adapter.send_command(drone_id, "TAKEOFF", {"alt": alt})
        if not res.get("ok"):
            return _err(res.get("error", "command failed"))
        return _ok(f"{drone_id} TAKEOFF → alt={alt} m  (GUIDED, armed)")

    if cmd == "mode":
        if len(args) < 2:
            return _err("usage: mode <id> <MODE>")
        drone_id = args[0].upper()
        mode = args[1].upper()
        res = adapter.send_command(drone_id, "SET_MODE", {"mode": mode})
        if not res.get("ok"):
            return _err(res.get("error", "command failed"))
        return _ok(f"{drone_id} mode → {mode}")

    if cmd == "clear":
        return _ok("__clear__", clear=True)

    return _err(f"unknown command: {cmd}  (try `help`)")
