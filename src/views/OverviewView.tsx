import { AlertTriangle, CheckCircle2, FileText, Network, ShieldAlert, Smartphone } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Metric } from "../components/Metric";
import { SeverityBadge } from "../components/Badge";
import type { ScanSession } from "../types";

export function OverviewView({ session, highRisks, unknownDevices, onOpenView }: { session: ScanSession; highRisks: number; unknownDevices: number; onOpenView: (view: "topology" | "devices" | "risks" | "reports") => void }) {
  const online = session.devices.filter((device) => device.online).length;
  const chartData = [
    { name: "Known", value: session.devices.length - unknownDevices, fill: "#2f7d57" },
    { name: "Unknown", value: unknownDevices, fill: "#c47a15" },
  ];
  const topRisks = session.risks.slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <Metric label="Devices" value={session.devices.length} detail={`${online} online now`} icon={<Smartphone className="h-5 w-5" />} />
        <Metric label="High Risks" value={highRisks} detail="Prioritize these first" icon={<ShieldAlert className="h-5 w-5" />} />
        <Metric label="Unknown" value={unknownDevices} detail="Need identification" icon={<AlertTriangle className="h-5 w-5" />} />
        <Metric label="Mode" value={session.mode === "demo" ? "Demo" : "Safe"} detail="Local-only scanning" icon={<Network className="h-5 w-5" />} />
      </div>

      <div className="grid grid-cols-[1.2fr_0.8fr] gap-6">
        <section className="rounded-md border border-line bg-surface p-5 shadow-soft">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Priority Findings</h2>
              <p className="text-sm text-muted">Plain-language issues produced by deterministic rules.</p>
            </div>
            <button onClick={() => onOpenView("risks")} className="rounded-md border border-line px-3 py-2 text-sm font-medium hover:bg-slate-50">Open Risks</button>
          </div>
          <div className="space-y-3">
            {topRisks.map((risk) => (
              <article key={risk.id} className="rounded-md border border-line p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{risk.title}</h3>
                  <SeverityBadge severity={risk.severity} />
                </div>
                <p className="text-sm text-muted">{risk.explanation}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-md border border-line bg-surface p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Network Identity</h2>
          <p className="text-sm text-muted">Known versus weakly identified devices.</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={chartData} dataKey="value" innerRadius={58} outerRadius={86} paddingAngle={4}>
                  {chartData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button onClick={() => onOpenView("topology")} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 hover:bg-slate-50"><Network className="h-4 w-4" /> Topology</button>
            <button onClick={() => onOpenView("reports")} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 hover:bg-slate-50"><FileText className="h-4 w-4" /> Report</button>
          </div>
        </section>
      </div>

      <section className="rounded-md border border-line bg-surface p-5 shadow-soft">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-forest" />
          <div>
            <h2 className="font-semibold">Safe scanning policy</h2>
            <p className="mt-1 text-sm text-muted">NetScope Studio uses local interface discovery, gateway detection, ARP-table parsing, and demo data fallback. It does not attempt exploit testing, password auditing, packet sniffing, or public internet scanning.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
