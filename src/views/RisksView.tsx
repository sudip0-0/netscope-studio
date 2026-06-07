import { ShieldAlert } from "lucide-react";
import { SeverityBadge } from "../components/Badge";
import { displayName } from "../lib/riskEngine";
import type { Device, Risk } from "../types";

export function RisksView({ risks, devices }: { risks: Risk[]; devices: Device[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Risk Review</h2>
        <p className="text-sm text-muted">Deterministic findings with practical, non-sensational guidance.</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {(["high", "medium", "low"] as const).map((severity) => (
          <div key={severity} className="rounded-md border border-line bg-surface p-4 shadow-soft">
            <p className="text-sm font-medium capitalize text-muted">{severity}</p>
            <p className="mt-2 text-3xl font-semibold">{risks.filter((risk) => risk.severity === severity).length}</p>
          </div>
        ))}
      </div>
      <div className="space-y-3">
        {risks.map((risk) => (
          <article key={risk.id} className="rounded-md border border-line bg-surface p-5 shadow-soft">
            <div className="mb-3 flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <ShieldAlert className="mt-1 h-5 w-5 text-teal" />
                <div>
                  <h3 className="font-semibold">{risk.title}</h3>
                  <p className="text-sm text-muted">{risk.explanation}</p>
                </div>
              </div>
              <SeverityBadge severity={risk.severity} />
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <Block label="Why it matters" value={risk.whyItMatters} />
              <Block label="Suggested action" value={risk.suggestedAction} />
              <Block label="Related devices" value={risk.relatedDeviceIds.map((id) => displayName(devices.find((device) => device.id === id) ?? ({ id, ip: id, deviceType: "unknown", firstSeen: "", lastSeen: "", source: "manual", confidence: 0, openPorts: [], trusted: false, online: false } as Device))).join(", ") || "Network"} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <p className="mb-1 text-xs font-semibold uppercase text-muted">{label}</p>
      <p>{value}</p>
    </div>
  );
}
