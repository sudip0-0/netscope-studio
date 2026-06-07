import { Copy, Download, Printer } from "lucide-react";
import { displayName } from "../lib/riskEngine";
import type { ScanSession } from "../types";

export function ReportsView({ session }: { session: ScanSession }) {
  const summary = buildSummary(session);

  function downloadJson() {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
    download(blob, `netscope-report-${session.id}.json`);
  }

  function downloadHtml() {
    const blob = new Blob([buildHtmlReport(session)], { type: "text/html" });
    download(blob, `netscope-report-${session.id}.html`);
  }

  return (
    <div className="grid grid-cols-[360px_1fr] gap-6">
      <aside className="space-y-3 rounded-md border border-line bg-surface p-5 shadow-soft">
        <h2 className="text-lg font-semibold">Report Generator</h2>
        <p className="text-sm text-muted">Create local artifacts from the current scan. No secrets or environment variables are included.</p>
        <button onClick={() => void navigator.clipboard.writeText(summary)} className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-line text-sm font-semibold hover:bg-slate-50"><Copy className="h-4 w-4" /> Copy Summary</button>
        <button onClick={downloadJson} className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-line text-sm font-semibold hover:bg-slate-50"><Download className="h-4 w-4" /> Export JSON</button>
        <button onClick={downloadHtml} className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-teal text-sm font-semibold text-white"><Printer className="h-4 w-4" /> Printable HTML</button>
      </aside>
      <section className="rounded-md border border-line bg-surface p-8 shadow-soft">
        <ReportPreview session={session} />
      </section>
    </div>
  );
}

function ReportPreview({ session }: { session: ScanSession }) {
  return (
    <article className="mx-auto max-w-3xl text-sm leading-6">
      <h2 className="text-2xl font-semibold">Network Health Report</h2>
      <p className="text-muted">Generated {new Date(session.completedAt ?? session.startedAt).toLocaleString()}</p>
      <hr className="my-5 border-line" />
      <h3 className="font-semibold">Summary</h3>
      <p>{session.summary}</p>
      <h3 className="mt-5 font-semibold">Recommended Actions</h3>
      <ol className="list-decimal space-y-2 pl-5">
        {session.risks.slice(0, 6).map((risk) => <li key={risk.id}>{risk.suggestedAction}</li>)}
      </ol>
      <h3 className="mt-5 font-semibold">Device Inventory</h3>
      <table className="mt-2 w-full border-collapse">
        <thead><tr className="bg-slate-100"><th className="border border-line p-2 text-left">Device</th><th className="border border-line p-2 text-left">IP</th><th className="border border-line p-2 text-left">Vendor</th><th className="border border-line p-2 text-left">Status</th></tr></thead>
        <tbody>
          {session.devices.map((device) => <tr key={device.id}><td className="border border-line p-2">{displayName(device)}</td><td className="border border-line p-2">{device.ip}</td><td className="border border-line p-2">{device.vendor || "Unknown"}</td><td className="border border-line p-2">{device.online ? "Online" : "Absent"}</td></tr>)}
        </tbody>
      </table>
    </article>
  );
}

function buildSummary(session: ScanSession): string {
  const high = session.risks.filter((risk) => risk.severity === "high").length;
  return `NetScope Studio report: ${session.devices.length} devices, ${session.risks.length} findings, ${high} high-priority findings. ${session.summary}`;
}

function buildHtmlReport(session: ScanSession): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>NetScope Report</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#172033}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d8dee9;padding:8px;text-align:left}th{background:#f1f5f9}.risk{margin:14px 0;padding:12px;border:1px solid #d8dee9;border-radius:6px}</style></head><body><h1>Network Health Report</h1><p>${new Date(session.completedAt ?? session.startedAt).toLocaleString()}</p><h2>Summary</h2><p>${session.summary}</p><h2>Risks</h2>${session.risks.map((risk) => `<div class="risk"><strong>${risk.severity.toUpperCase()}: ${risk.title}</strong><p>${risk.explanation}</p><p>${risk.suggestedAction}</p></div>`).join("")}<h2>Devices</h2><table><thead><tr><th>Device</th><th>IP</th><th>Vendor</th><th>Status</th></tr></thead><tbody>${session.devices.map((device) => `<tr><td>${displayName(device)}</td><td>${device.ip}</td><td>${device.vendor || "Unknown"}</td><td>${device.online ? "Online" : "Absent"}</td></tr>`).join("")}</tbody></table></body></html>`;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
