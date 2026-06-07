import { describe, expect, it } from "vitest";
import { evaluateRisks } from "../src/lib/riskEngine";
import type { Device } from "../src/types";

const baseDevice: Device = {
  id: "device-1",
  ip: "192.168.1.20",
  hostname: null,
  macAddress: null,
  vendor: null,
  deviceType: "unknown",
  firstSeen: "2026-05-30T00:00:00.000Z",
  lastSeen: "2026-05-30T00:00:00.000Z",
  source: "demo",
  confidence: 0.45,
  openPorts: [23],
  trusted: false,
  online: true,
};

describe("evaluateRisks", () => {
  it("flags unknown devices and risky services", () => {
    const risks = evaluateRisks([baseDevice]);
    expect(risks.some((risk) => risk.title.includes("Unknown device"))).toBe(true);
    expect(risks.some((risk) => risk.title.includes("Telnet"))).toBe(true);
  });

  it("does not flag trusted unknown devices for identity review", () => {
    const risks = evaluateRisks([{ ...baseDevice, trusted: true, openPorts: [] }]);
    expect(risks.some((risk) => risk.id.startsWith("unknown-device"))).toBe(false);
  });
});
