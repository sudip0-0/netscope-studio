import type { Device, Risk, Severity } from "../types";

const riskyPorts: Record<number, { severity: Severity; service: string; action: string }> = {
  21: { severity: "medium", service: "FTP", action: "Disable FTP or replace it with SFTP if file transfer is required." },
  23: { severity: "high", service: "Telnet", action: "Disable Telnet and use SSH or the vendor app instead." },
  80: { severity: "low", service: "HTTP admin page", action: "Confirm the page is expected and protected by a strong password." },
  445: { severity: "medium", service: "Windows file sharing", action: "Keep file sharing limited to trusted devices." },
  3389: { severity: "high", service: "Remote Desktop", action: "Disable Remote Desktop unless you actively use it on a trusted machine." },
};

export function evaluateRisks(devices: Device[], previousDevices: Device[] = []): Risk[] {
  const risks: Risk[] = [];
  const previousIds = new Set(previousDevices.map((device) => device.id));
  const currentIds = new Set(devices.map((device) => device.id));
  const hostnameCounts = new Map<string, Device[]>();

  for (const device of devices) {
    const name = normalizedName(device);
    if (name) hostnameCounts.set(name, [...(hostnameCounts.get(name) ?? []), device]);

    if (!device.trusted && (device.deviceType === "unknown" || !device.hostname || !device.vendor)) {
      risks.push(makeRisk("unknown-device", device.id, "medium", "Unknown device needs review", `${displayName(device)} could not be identified with high confidence.`, "Unknown devices may be guests, old hardware, or something that joined without your approval.", "Rename it if you recognize it, mark it trusted only after confirming the owner, or remove it from Wi-Fi.", [device.id], device.confidence));
    }

    if (!previousIds.has(device.id) && device.id !== "router-1") {
      risks.push(makeRisk("new-device", device.id, "low", "New device since last scan", `${displayName(device)} was not present in the previous scan.`, "New devices are normal, but unexpected arrivals are worth confirming.", "Confirm this device belongs on your network and label it for future scans.", [device.id], 0.78));
    }

    for (const port of device.openPorts) {
      const hint = riskyPorts[port];
      if (hint) {
        risks.push(makeRisk("open-port", `${device.id}-${port}`, hint.severity, `${hint.service} is reachable`, `${displayName(device)} appears to expose port ${port}.`, "Common admin or file-sharing services should only be reachable when they are intentionally enabled and patched.", hint.action, [device.id], 0.74));
      }
    }
  }

  for (const device of previousDevices) {
    if (!currentIds.has(device.id)) {
      risks.push(makeRisk("absent-device", device.id, "low", "Previously seen device is absent", `${displayName(device)} was seen before but is not online now.`, "This is usually harmless, but it can explain missing printers, cameras, or workstations.", "No action is needed unless you expected it to be online.", [device.id], 0.7));
    }
  }

  for (const matches of hostnameCounts.values()) {
    if (matches.length > 1) {
      risks.push(makeRisk("duplicate-hostname", matches.map((device) => device.id).join("-"), "medium", "Multiple devices share a hostname", `${matches.length} devices report the same hostname.`, "Duplicate names make it harder to recognize devices and investigate issues.", "Rename one of the devices in the router, operating system, or NetScope notes.", matches.map((device) => device.id), 0.86));
    }
  }

  const unknownCount = devices.filter((device) => !device.trusted && (device.deviceType === "unknown" || !device.vendor)).length;
  if (unknownCount >= 4) {
    risks.push(makeRisk("unknown-volume", "network", "high", "Several devices need identification", `${unknownCount} devices have weak or missing identity details.`, "A network is easier to secure when every regular device has a recognizable owner and purpose.", "Review the unknown devices, assign names, and remove anything you cannot account for.", devices.filter((device) => device.deviceType === "unknown" || !device.vendor).map((device) => device.id), 0.82));
  }

  return risks.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

export function severityRank(severity: Severity): number {
  return severity === "high" ? 3 : severity === "medium" ? 2 : 1;
}

export function displayName(device: Device): string {
  return device.label || device.hostname || device.ip;
}

function normalizedName(device: Device): string | null {
  return device.hostname ? device.hostname.trim().toLowerCase() : null;
}

function makeRisk(
  rule: string,
  suffix: string,
  severity: Severity,
  title: string,
  explanation: string,
  whyItMatters: string,
  suggestedAction: string,
  relatedDeviceIds: string[],
  confidence: number,
): Risk {
  return {
    id: `${rule}-${suffix}`,
    severity,
    title,
    explanation,
    whyItMatters,
    suggestedAction,
    relatedDeviceIds,
    confidence,
  };
}
