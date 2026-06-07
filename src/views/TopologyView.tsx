import { useMemo, useState } from "react";
import ReactFlow, { Background, Controls, type Edge, type Node } from "reactflow";
import { DeviceIcon } from "../components/DeviceIcon";
import { SeverityBadge, StatusBadge } from "../components/Badge";
import { displayName } from "../lib/riskEngine";
import type { Device, ScanSession } from "../types";

export function TopologyView({ session, selectedDevice, onSelectDevice }: { session: ScanSession; selectedDevice: Device | null; onSelectDevice: (id: string) => void }) {
  const [riskyOnly, setRiskyOnly] = useState(false);
  const [unknownOnly, setUnknownOnly] = useState(false);
  const riskyIds = useMemo(() => new Set(session.risks.flatMap((risk) => risk.relatedDeviceIds)), [session.risks]);
  const filtered = session.devices.filter((device) => (!riskyOnly || riskyIds.has(device.id)) && (!unknownOnly || device.deviceType === "unknown" || !device.vendor));
  const router = session.devices.find((device) => device.deviceType === "router") ?? session.devices[0];

  const { nodes, edges } = useMemo(() => buildGraph(filtered, router?.id, riskyIds), [filtered, router?.id, riskyIds]);

  return (
    <div className="grid h-[calc(100vh-112px)] grid-cols-[1fr_340px] gap-4">
      <section className="min-h-0 rounded-md border border-line bg-surface shadow-soft">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <div>
            <h2 className="font-semibold">Live Topology</h2>
            <p className="text-xs text-muted">{filtered.length} devices visible</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={riskyOnly} onChange={(event) => setRiskyOnly(event.target.checked)} /> Risky only</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unknownOnly} onChange={(event) => setUnknownOnly(event.target.checked)} /> Unknown only</label>
          </div>
        </div>
        <div className="h-[calc(100%-3.5rem)]">
          <ReactFlow nodes={nodes} edges={edges} fitView onNodeClick={(_, node) => onSelectDevice(node.id)}>
            <Background gap={24} color="#d8dee9" />
            <Controls />
          </ReactFlow>
        </div>
      </section>

      <aside className="rounded-md border border-line bg-surface p-5 shadow-soft">
        {selectedDevice ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{displayName(selectedDevice)}</h2>
                <p className="text-sm text-muted">{selectedDevice.ip}</p>
              </div>
              <DeviceIcon type={selectedDevice.deviceType} className="h-6 w-6 text-teal" />
            </div>
            <StatusBadge active={selectedDevice.online} label={selectedDevice.online ? "Online" : "Absent"} />
            <dl className="space-y-3 text-sm">
              <Row label="Hostname" value={selectedDevice.hostname || "Unknown"} />
              <Row label="Vendor" value={selectedDevice.vendor || "Unknown"} />
              <Row label="MAC" value={selectedDevice.macAddress || "Unavailable"} />
              <Row label="Confidence" value={`${Math.round(selectedDevice.confidence * 100)}%`} />
              <Row label="Open ports" value={selectedDevice.openPorts.length ? selectedDevice.openPorts.join(", ") : "None detected"} />
            </dl>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Related risks</h3>
              <div className="space-y-2">
                {session.risks.filter((risk) => risk.relatedDeviceIds.includes(selectedDevice.id)).map((risk) => (
                  <div key={risk.id} className="rounded-md border border-line p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{risk.title}</p>
                      <SeverityBadge severity={risk.severity} />
                    </div>
                    <p className="text-xs text-muted">{risk.suggestedAction}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid h-full place-items-center text-center text-sm text-muted">Select a node to inspect device details.</div>
        )}
      </aside>
    </div>
  );
}

function buildGraph(devices: Device[], routerId: string | undefined, riskyIds: Set<string>): { nodes: Node[]; edges: Edge[] } {
  const centerX = 420;
  const centerY = 250;
  const radius = 270;
  const nodes = devices.map((device, index) => {
    const isRouter = device.id === routerId;
    const angle = (index / Math.max(devices.length - 1, 1)) * Math.PI * 2;
    return {
      id: device.id,
      position: isRouter ? { x: centerX, y: centerY } : { x: centerX + Math.cos(angle) * radius, y: centerY + Math.sin(angle) * radius },
      data: { label: <NodeLabel device={device} risky={riskyIds.has(device.id)} /> },
      style: {
        width: 168,
        minHeight: 70,
        borderRadius: 8,
        border: `2px solid ${riskyIds.has(device.id) ? "#d95f4c" : device.deviceType === "unknown" ? "#c47a15" : "#d8dee9"}`,
        background: "#fff",
        boxShadow: "0 8px 18px rgba(23, 32, 51, 0.08)",
      },
    };
  });
  const edges = devices.filter((device) => device.id !== routerId && routerId).map((device) => ({ id: `${routerId}-${device.id}`, source: routerId!, target: device.id, animated: riskyIds.has(device.id), style: { stroke: riskyIds.has(device.id) ? "#d95f4c" : "#aab4c3" } }));
  return { nodes, edges };
}

function NodeLabel({ device, risky }: { device: Device; risky: boolean }) {
  return (
    <div className="flex items-center gap-2 overflow-hidden text-left">
      <DeviceIcon type={device.deviceType} className={`h-5 w-5 shrink-0 ${risky ? "text-coral" : "text-teal"}`} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{displayName(device)}</p>
        <p className="truncate text-xs text-muted">{device.ip}</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line pb-2">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-right font-medium">{value}</dd>
    </div>
  );
}
