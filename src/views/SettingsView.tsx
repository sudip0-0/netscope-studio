import type { AppSettings } from "../types";

export function SettingsView({ settings, onChange }: { settings: AppSettings; onChange: (settings: AppSettings) => void }) {
  function patch(next: Partial<AppSettings>) {
    onChange({ ...settings, ...next });
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Settings</h2>
        <p className="text-sm text-muted">Control scanning behavior, demo mode, and report preferences.</p>
      </div>
      <section className="rounded-md border border-line bg-surface p-5 shadow-soft">
        <h3 className="font-semibold">Scan Mode</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button onClick={() => patch({ scanMode: "demo", demoMode: true })} className={`rounded-md border p-4 text-left ${settings.scanMode === "demo" ? "border-teal bg-teal/5" : "border-line"}`}>
            <p className="font-semibold">Demo</p>
            <p className="text-sm text-muted">Use seeded network data for reliable demos.</p>
          </button>
          <button onClick={() => patch({ scanMode: "safe", demoMode: false })} className={`rounded-md border p-4 text-left ${settings.scanMode === "safe" ? "border-teal bg-teal/5" : "border-line"}`}>
            <p className="font-semibold">Safe LAN</p>
            <p className="text-sm text-muted">Gather local interface and ARP-table observations.</p>
          </button>
        </div>
      </section>
      <section className="rounded-md border border-line bg-surface p-5 shadow-soft">
        <h3 className="font-semibold">Preferences</h3>
        <div className="mt-4 space-y-3">
          <label className="flex items-center justify-between rounded-md border border-line px-3 py-3">
            <span><span className="block text-sm font-medium">Common port checks</span><span className="text-xs text-muted">Reserved for conservative, explicit checks only.</span></span>
            <input type="checkbox" checked={settings.portChecks} onChange={(event) => patch({ portChecks: event.target.checked })} />
          </label>
          <label className="flex items-center justify-between rounded-md border border-line px-3 py-3">
            <span><span className="block text-sm font-medium">Include trusted devices in reports</span><span className="text-xs text-muted">Trusted labels suppress identity warnings but remain visible.</span></span>
            <input type="checkbox" checked={settings.includeTrustedInReports} onChange={(event) => patch({ includeTrustedInReports: event.target.checked })} />
          </label>
        </div>
      </section>
    </div>
  );
}
