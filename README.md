# NetScope Studio

NetScope Studio is a local-first desktop utility for understanding a home or small office network. It discovers conservative LAN observations, renders a live topology graph, explains practical security risks in plain language, and generates an exportable hardening report.

## What It Does

- Shows an immediate demo network with realistic devices and findings.
- Runs safe local discovery through the desktop app: hostname, local IPs, and ARP-table observations when available.
- Persists scan sessions, device labels, trust state, and notes in local SQLite storage.
- Visualizes routers, computers, phones, printers, servers, IoT devices, and unknown devices with React Flow.
- Calculates deterministic risks without AI or cloud calls.
- Exports JSON and printable HTML reports.

## Architecture

```mermaid
flowchart LR
  UI["React + TypeScript UI"] --> API["Tauri invoke commands"]
  API --> Rust["Rust system layer"]
  Rust --> Scan["Safe scanner modules"]
  Rust --> Risk["Deterministic risk engine"]
  Rust --> DB["SQLite local store"]
  UI --> Graph["React Flow topology"]
  UI --> Reports["JSON + printable HTML reports"]
```

## Privacy Model

NetScope Studio has no account system, hosted backend, telemetry, packet sniffing, router login automation, password auditing, exploit checks, or public internet scanning. Scan data stays on the device in the app data directory.

## Safe Scanning Policy

The MVP uses low-impact discovery only:

- local hostname
- local interface IPs
- ARP table observations via platform commands
- optional common-port hints only when explicitly enabled
- demo data fallback when discovery is blocked

See [docs/SAFE_SCANNING.md](docs/SAFE_SCANNING.md).

## Setup

```bash
npm install
npm run dev
npm run tauri:dev
```

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
cd src-tauri
cargo fmt --check
cargo test
cargo check
```

## Screenshots

Screenshot capture notes are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The app is designed for 1366x768 and 1920x1080 desktop review.

## MVP Status

Implemented:

- Tauri v2 desktop shell
- React views: Overview, Topology, Devices, Risks, Reports, Settings
- seeded demo network
- SQLite-backed sessions/settings/device updates
- conservative local discovery
- deterministic risk engine
- JSON and printable HTML report generation
- frontend and Rust unit tests

Known limits:

- ARP output depends on OS command availability and current network activity.
- Vendor enrichment is represented in demo data; real OUI lookup is not included in this MVP.
- Port checks are intentionally conservative and currently represented as limited hints.
