export type Severity = "low" | "medium" | "high";
export type DeviceType = "router" | "laptop" | "phone" | "server" | "printer" | "iot" | "unknown";
export type DeviceSource = "demo" | "interface" | "arp" | "manual";

export interface Device {
  id: string;
  ip: string;
  hostname?: string | null;
  macAddress?: string | null;
  vendor?: string | null;
  deviceType: DeviceType;
  firstSeen: string;
  lastSeen: string;
  source: DeviceSource;
  confidence: number;
  openPorts: number[];
  trusted: boolean;
  notes?: string | null;
  label?: string | null;
  online: boolean;
}

export interface Risk {
  id: string;
  severity: Severity;
  title: string;
  explanation: string;
  whyItMatters: string;
  suggestedAction: string;
  relatedDeviceIds: string[];
  confidence: number;
}

export interface ScanSession {
  id: string;
  startedAt: string;
  completedAt?: string | null;
  mode: "demo" | "safe";
  status: "idle" | "running" | "completed" | "failed";
  summary: string;
  devices: Device[];
  risks: Risk[];
  error?: string | null;
}

export interface AppSettings {
  demoMode: boolean;
  scanMode: "demo" | "safe";
  portChecks: boolean;
  includeTrustedInReports: boolean;
}

export interface AppState {
  settings: AppSettings;
  currentSession: ScanSession;
  history: ScanSession[];
}
