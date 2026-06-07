import type { Severity } from "../types";

export function SeverityBadge({ severity }: { severity: Severity }) {
  const classes = {
    high: "bg-coral/10 text-coral border-coral/30",
    medium: "bg-amber/10 text-amber border-amber/30",
    low: "bg-forest/10 text-forest border-forest/30",
  };
  return <span className={`rounded border px-2 py-1 text-xs font-semibold capitalize ${classes[severity]}`}>{severity}</span>;
}

export function StatusBadge({ active, label }: { active: boolean; label: string }) {
  return <span className={`rounded px-2 py-1 text-xs font-semibold ${active ? "bg-forest/10 text-forest" : "bg-slate-200 text-muted"}`}>{label}</span>;
}
