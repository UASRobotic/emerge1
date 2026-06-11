import { NavLink } from "react-router-dom";
import {
    Map,
    Crosshair,
    Layers,
    Route,
    BookOpen,
    Cpu,
    Radar,
} from "lucide-react";
import { cn } from "../../lib/utils";

const items = [
    { to: "/", icon: Map, label: "Console", testid: "nav-console" },
    { to: "/surveillance", icon: Crosshair, label: "Surveillance", testid: "nav-surveillance" },
    { to: "/swarm", icon: Layers, label: "Swarm", testid: "nav-swarm" },
    { to: "/mission", icon: Route, label: "Mission", testid: "nav-mission" },
    { to: "/system", icon: Cpu, label: "System", testid: "nav-system" },
    { to: "/docs", icon: BookOpen, label: "Docs", testid: "nav-docs" },
];

export function SideToolbar() {
    return (
        <nav
            data-testid="side-toolbar"
            className="panel flex w-14 shrink-0 flex-col items-stretch border-t-0 border-b-0 border-l-0"
        >
            <div className="flex h-12 items-center justify-center border-b border-[#1E2430]">
                <Radar className="h-5 w-5 text-cyan-400 animate-sweep" />
            </div>
            {items.map(({ to, icon: Icon, label, testid }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    data-testid={testid}
                    className={({ isActive }) =>
                        cn(
                            "group relative flex flex-col items-center justify-center gap-0.5 py-3 text-slate-500 hover:text-cyan-300 transition-colors",
                            isActive && "text-cyan-300 bg-cyan-400/5"
                        )
                    }
                >
                    {({ isActive }) => (
                        <>
                            <span
                                className={cn(
                                    "absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-transparent",
                                    isActive && "bg-cyan-400"
                                )}
                            />
                            <Icon className="h-4 w-4" />
                            <span className="font-mono text-[9px] uppercase tracking-widest">
                                {label}
                            </span>
                        </>
                    )}
                </NavLink>
            ))}
            <div className="flex-1" />
            <div className="border-t border-[#1E2430] py-2 text-center">
                <div className="font-mono text-[8px] tracking-widest text-slate-600">v1.0.0</div>
            </div>
        </nav>
    );
}
