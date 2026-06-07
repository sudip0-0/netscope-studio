import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { DeviceIcon } from "../components/DeviceIcon";
import { SeverityBadge, StatusBadge } from "../components/Badge";
import { displayName } from "../lib/riskEngine";
import type { Device, Risk } from "../types";

type Filter = "all" | "online" | "new" | "unknown" | "risky";

export function DevicesView({ devices, risks, selectedDevice, onSelectDevice, onDeviceChange }: { devices: Device[]; risks: Risk[]; selectedDevice: Device | null; onSelectDevice: (id: string) => void; onDeviceChange: (device: Device) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const riskyIds = useMemo(() => new Set(risks.flatMap((risk) => risk.relatedDeviceIds)), [risks]);
  const newestDate = devices.reduce((latest, device) => Math.max(latest, Date.parse(device.firstSeen)), 0);
  const filtered = useMemo(() => {
    return devices.filter((device) => {
      const text = `${displayName(device)} ${device.ip} ${device.vendor ?? ""}`.toLowerCase();
      const matchesQuery = text.includes(query.toLowerCase());
      const matchesFilter =
        filter === "all" ||
        (filter === "online" && device.online) ||
        (filter === "new" && Date.parse(device.firstSeen) === newestDate) ||
        (filter === "unknown" && (device.deviceType === "unknown" || !device.vendor)) ||
        (filter === "risky" && riskyIds.has(device.id));
      return matchesQuery && matchesFilter;
    });
  }, [devices, filter, newestDate, query, riskyIds]);

  return (
    <div className="grid h-[calc(100vh-112px)] grid-cols-[1fr_360px] gap-4">
      <section className="min-h-0 rounded-md border border-line bg-surface shadow-soft">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2">
            <Search className="h-4 w-4 text-muted" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search devices" className="w-64 border-0 bg-transparent text-sm outline-none" />
          </div>
          <div className="flex rounded-md border border-line p-1">
            {(["all", "online", "new", "unknown", "risky"] as Filter[]).map((item) => (
              <button key={item} onClick={() => setFilter(item)} className={`h-8 rounded px-3 text-xs font-semibold capitalize ${filter === item ? "bg-teal text-white" : "text-muted hover:bg-slate-50"}`}>{item}</button>
            ))}
          </div>
        </div>
        <div className="max-h-[calc(100%-4rem)] overflow-auto scrollbar-thin">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Risk</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((device) => {
                const deviceRisks = risks.filter((risk) => risk.relatedDeviceIds.includes(device.id));
                const topRisk = deviceRisks[0];
                return (
                  <tr key={device.id} onClick={() => onSelectDevice(device.id)} className={`cursor-pointer border-t border-line hover:bg-slate-50 ${selectedDevice?.id === device.id ? "bg-teal/5" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <DeviceIcon type={device.deviceType} className="h-5 w-5 text-teal" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{displayName(device)}</p>
                          <p className="truncate text-xs text-muted">{device.hostname || "Hostname unknown"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{device.ip}</td>
                    <td className="px-4 py-3">{device.vendor || "Unknown"}</td>
                    <td className="px-4 py-3"><StatusBadge active={device.online} label={device.online ? "Online" : "Absent"} /></td>
                    <td className="px-4 py-3">{topRisk ? <SeverityBadge severity={topRisk.severity} /> : <span className="text-xs text-muted">None</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <DeviceEditor device={selectedDevice} risks={risks} onChange={onDeviceChange} />
    </div>
  );
}

function DeviceEditor({ device, risks, onChange }: { device: Device | null; risks: Risk[]; onChange: (device: Device) => void }) {
  const [draft, setDraft] = useState<Device | null>(device);
  if (device?.id !== draft?.id) setDraft(device);

  if (!draft) {
    return <aside className="grid rounded-md border border-line bg-surface p-5 text-center text-sm text-muted shadow-soft place-items-center">Select a device to edit labels, notes, and trust status.</aside>;
  }

  function patch(next: Partial<Device>) {
    setDraft({ ...draft!, ...next });
  }

  return (
    <aside className="rounded-md border border-line bg-surface p-5 shadow-soft">
      <h2 className="text-lg font-semibold">{displayName(draft)}</h2>
      <p className="mb-5 text-sm text-muted">{draft.ip}</p>
      <div className="space-y-4">
        <label className="block text-sm font-medium">
          Manual name
          <input value={draft.label ?? ""} onChange={(event) => patch({ label: event.target.value })} className="mt-1 w-full rounded-md border border-line px-3 py-2 outline-none focus:border-teal" />
        </label>
        <label className="block text-sm font-medium">
          Notes
          <textarea value={draft.notes ?? ""} onChange={(event) => patch({ notes: event.target.value })} rows={4} className="mt-1 w-full resize-none rounded-md border border-line px-3 py-2 outline-none focus:border-teal" />
        </label>
        <label className="flex items-center justify-between rounded-md border border-line px-3 py-3 text-sm font-medium">
          Trusted device
          <input type="checkbox" checked={draft.trusted} onChange={(event) => patch({ trusted: event.target.checked })} />
        </label>
        <button onClick={() => onChange(draft)} className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-teal px-4 text-sm font-semibold text-white">
          <Check className="h-4 w-4" />
          Save Device
        </button>
      </div>
      <div className="mt-6">
        <h3 className="mb-2 text-sm font-semibold">Risk history</h3>
        <div className="space-y-2">
          {risks.filter((risk) => risk.relatedDeviceIds.includes(draft.id)).map((risk) => (
            <div key={risk.id} className="rounded-md border border-line p-3">
              <div className="mb-1 flex items-center justify-between">
                <p className="text-sm font-medium">{risk.title}</p>
                <SeverityBadge severity={risk.severity} />
              </div>
              <p className="text-xs text-muted">{risk.suggestedAction}</p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
