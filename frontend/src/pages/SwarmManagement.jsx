import { FormationControl } from "../components/swarm/FormationControl";
import { SwarmGrid } from "../components/swarm/SwarmGrid";
import { Panel, Stat, Pill } from "../components/common/Panel";
import { useFleet } from "../store/fleet";

export default function SwarmManagement() {
    const { drones, system } = useFleet();
    const armed = drones.filter((d) => d.armed).length;
    const warn = drones.filter((d) => d.status === "WARN").length;
    const crit = drones.filter((d) => d.status === "CRIT").length;
    const avgBat = drones.length
        ? drones.reduce((s, d) => s + d.battery, 0) / drones.length
        : 0;

    return (
        <div className="grid h-full min-h-0 grid-rows-[auto_auto_1fr] gap-2 p-2 overflow-y-auto">
            {/* KPI strip */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-2">
                <Panel title="Fleet Size" accent="cyan" testid="kpi-fleet">
                    <div className="p-3 font-display text-3xl font-bold text-cyan-300">{drones.length}</div>
                </Panel>
                <Panel title="Armed" accent="red" testid="kpi-armed">
                    <div className="p-3 font-display text-3xl font-bold text-red-400">{armed}</div>
                </Panel>
                <Panel title="Avg Battery" accent={avgBat < 40 ? "amber" : "cyan"} testid="kpi-bat">
                    <div className="p-3 font-display text-3xl font-bold text-slate-100">
                        {avgBat.toFixed(0)}%
                    </div>
                </Panel>
                <Panel title="Warnings" accent="amber" testid="kpi-warn">
                    <div className="p-3 font-display text-3xl font-bold text-amber-300">{warn}</div>
                </Panel>
                <Panel title="Critical" accent="red" testid="kpi-crit">
                    <div className="p-3 font-display text-3xl font-bold text-red-400">{crit}</div>
                </Panel>
                <Panel title="Link" accent="cyan" testid="kpi-link">
                    <div className="p-3 font-display text-3xl font-bold text-cyan-300">
                        {system?.mavlink?.link_pct ?? "--"}%
                    </div>
                </Panel>
            </div>

            <FormationControl />

            <SwarmGrid />
        </div>
    );
}
