import type { ReactNode } from "react";

export function Metric({ label, value, detail, icon }: { label: string; value: ReactNode; detail: string; icon: ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-surface p-4 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <div className="grid h-9 w-9 place-items-center rounded-md bg-slate-100 text-teal">{icon}</div>
      </div>
      <div className="text-3xl font-semibold">{value}</div>
      <p className="mt-2 text-sm text-muted">{detail}</p>
    </div>
  );
}
