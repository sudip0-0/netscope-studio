import { Activity, FileText, LayoutDashboard, Network, Radar, Settings, ShieldAlert, Smartphone } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadState, saveSettings, startScan, updateDevice } from "./lib/api";
import { severityRank } from "./lib/riskEngine";
import { DevicesView } from "./views/DevicesView";
import { OverviewView } from "./views/OverviewView";
import { ReportsView } from "./views/ReportsView";
import { RisksView } from "./views/RisksView";
import { SettingsView } from "./views/SettingsView";
import { TopologyView } from "./views/TopologyView";
import type { AppSettings, AppState, Device } from "./types";

type View = "overview" | "topology" | "devices" | "risks" | "reports" | "settings";

const navigation: Array<{ id: View; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "topology", label: "Topology", icon: Network },
  { id: "devices", label: "Devices", icon: Smartphone },
  { id: "risks", label: "Risks", icon: ShieldAlert },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

export function App() {
  const [view, setView] = useState<View>("overview");
  const [state, setState] = useState<AppState | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<string>("Ready");

  useEffect(() => {
    void loadState().then(setState);
  }, []);

  const selectedDevice = useMemo(
    () => state?.currentSession.devices.find((device) => device.id === selectedDeviceId) ?? null,
    [selectedDeviceId, state],
  );

  if (!state) {
    return (
      <main className="grid h-screen place-items-center bg-background">
        <div className="flex items-center gap-3 text-sm text-muted">
          <Radar className="h-5 w-5 animate-pulse text-teal" />
          Loading NetScope Studio
        </div>
      </main>
    );
  }

  const session = state.currentSession;
  const highRisks = session.risks.filter((risk) => risk.severity === "high").length;
  const unknownDevices = session.devices.filter((device) => device.deviceType === "unknown" || !device.vendor).length;
  const sortedRisks = [...session.risks].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));

  async function handleScan() {
    if (!state) return;
    setScanStatus("Scanning local network");
    try {
      const session = await startScan(state.settings);
      setState({ ...state, currentSession: session, history: [session, ...state.history.filter((item) => item.id !== session.id)] });
      setScanStatus(session.mode === "demo" ? "Demo scan loaded" : "Safe scan complete");
    } catch (error) {
      setScanStatus(error instanceof Error ? error.message : "Scan failed");
    }
  }

  async function handleDeviceChange(device: Device) {
    const next = await updateDevice(device);
    setState(next);
  }

  async function handleSettingsChange(settings: AppSettings) {
    const next = await saveSettings(settings);
    setState(next);
  }

  return (
    <div className="flex h-screen bg-background text-ink">
      <aside className="flex w-64 shrink-0 flex-col border-r border-line bg-surface">
        <div className="border-b border-line px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-teal text-white">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">NetScope Studio</h1>
              <p className="text-xs text-muted">Local network hygiene</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition ${
                  active ? "bg-teal text-white shadow-soft" : "text-ink hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-line p-4 text-xs text-muted">
          <div className="mb-2 flex items-center justify-between">
            <span>Privacy</span>
            <span className="rounded bg-forest/10 px-2 py-1 font-medium text-forest">On-device</span>
          </div>
          <p>Scan data is stored locally. No cloud account or telemetry is used.</p>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-surface px-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{session.mode === "demo" ? "Demo network" : "Current network"}</p>
            <p className="text-sm text-muted">{session.summary}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right text-xs text-muted lg:block">
              <p>{scanStatus}</p>
              <p>{new Date(session.completedAt ?? session.startedAt).toLocaleString()}</p>
            </div>
            <button onClick={handleScan} className="flex h-10 items-center gap-2 rounded-md bg-teal px-4 text-sm font-semibold text-white shadow-soft">
              <Activity className="h-4 w-4" />
              Start Scan
            </button>
          </div>
        </header>

        <section className="min-h-0 flex-1 overflow-auto p-6 scrollbar-thin">
          {view === "overview" && <OverviewView session={session} highRisks={highRisks} unknownDevices={unknownDevices} onOpenView={setView} />}
          {view === "topology" && <TopologyView session={session} selectedDevice={selectedDevice} onSelectDevice={setSelectedDeviceId} />}
          {view === "devices" && <DevicesView devices={session.devices} risks={session.risks} onSelectDevice={setSelectedDeviceId} onDeviceChange={handleDeviceChange} selectedDevice={selectedDevice} />}
          {view === "risks" && <RisksView risks={sortedRisks} devices={session.devices} />}
          {view === "reports" && <ReportsView session={session} />}
          {view === "settings" && <SettingsView settings={state.settings} onChange={handleSettingsChange} />}
        </section>
      </main>
    </div>
  );
}
