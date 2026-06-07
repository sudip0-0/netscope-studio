import type { Device, Risk, ScanSession } from "../types";
import { evaluateRisks } from "./riskEngine";

const now = new Date("2026-05-30T09:15:00.000Z").toISOString();
const earlier = new Date("2026-05-22T14:20:00.000Z").toISOString();

export const demoDevices: Device[] = [
  device("router-1", "192.168.1.1", "Netscope-Gateway", "router", "Netgear", [80], 0.98, true),
  device("laptop-1", "192.168.1.12", "SUDIP-LAPTOP", "laptop", "Intel Corporate", [], 0.96, true),
  device("phone-1", "192.168.1.18", "Pixel-Work", "phone", "Google", [], 0.85, true),
  device("phone-2", "192.168.1.21", "iPhone", "phone", "Apple", [], 0.82, false),
  device("printer-1", "192.168.1.35", "Office-Printer", "printer", "Brother", [80, 9100], 0.87, true),
  device("nas-1", "192.168.1.44", "MediaVault", "server", "Synology", [80, 445], 0.9, true),
  device("tv-1", "192.168.1.51", "LivingRoom-TV", "iot", "Samsung", [], 0.72, false),
  device("camera-1", "192.168.1.60", "FrontDoorCam", "iot", null, [80], 0.64, false),
  device("speaker-1", "192.168.1.73", "Kitchen-Speaker", "iot", "Sonos", [], 0.73, false),
  device("unknown-1", "192.168.1.88", null, "unknown", null, [23, 80], 0.42, false),
  device("workstation-1", "192.168.1.95", "DESKTOP", "laptop", "Dell", [3389], 0.78, false),
  device("stale-1", "192.168.1.110", "Guest-Tablet", "unknown", null, [], 0.48, false, false),
];

function device(
  id: string,
  ip: string,
  hostname: string | null,
  deviceType: Device["deviceType"],
  vendor: string | null,
  openPorts: number[],
  confidence: number,
  trusted: boolean,
  online = true,
): Device {
  return {
    id,
    ip,
    hostname,
    macAddress: id === "router-1" ? "44:38:39:ff:10:01" : null,
    vendor,
    deviceType,
    firstSeen: earlier,
    lastSeen: online ? now : earlier,
    source: "demo",
    confidence,
    openPorts,
    trusted,
    notes: id === "unknown-1" ? "Investigate before trusting." : "",
    label: null,
    online,
  };
}

export function createDemoSession(): ScanSession {
  const risks: Risk[] = evaluateRisks(demoDevices, []);
  return {
    id: "demo-session",
    startedAt: now,
    completedAt: now,
    mode: "demo",
    status: "completed",
    summary: "Demo network: 12 devices, 4 unknown or weakly identified, 1 high-priority finding.",
    devices: demoDevices,
    risks,
  };
}
