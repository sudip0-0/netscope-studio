# Architecture

NetScope Studio is split into a desktop UI and a system layer.

## Frontend

The frontend is a React + TypeScript + Vite app. It owns navigation, visual layout, topology rendering, report preview, and browser-safe fallback behavior. The main views are:

- Overview
- Topology
- Devices
- Risks
- Reports
- Settings

React Flow renders network topology. Recharts renders summary charts. Shared TypeScript models live in `src/types.ts`.

## Tauri Boundary

The frontend calls Tauri commands through `src/lib/api.ts`:

- `get_app_state`
- `start_scan`
- `update_device`
- `save_settings`

When the app is opened outside Tauri during frontend development, the API layer falls back to seeded demo data in `localStorage`.

## Rust System Layer

Rust modules live under `src-tauri/src`:

- `scanner.rs`: conservative local discovery
- `risk.rs`: deterministic findings
- `db.rs`: SQLite persistence
- `demo.rs`: seeded network
- `models.rs`: serialized app models

SQLite stores settings, scan sessions, and device records in the Tauri app data directory.

## Data Flow

```mermaid
sequenceDiagram
  participant User
  participant UI as React UI
  participant Tauri
  participant Scanner as Rust scanner
  participant Risk as Risk engine
  participant DB as SQLite
  User->>UI: Start scan
  UI->>Tauri: start_scan(settings)
  Tauri->>Scanner: safe_scan()
  Scanner-->>Tauri: devices
  Tauri->>Risk: evaluate_risks(devices, previous)
  Tauri->>DB: save session
  Tauri-->>UI: scan session
  UI-->>User: topology, risks, report
```

## Screenshot Notes

For portfolio screenshots:

1. Run `npm run tauri:dev`.
2. Capture Overview at 1366x768.
3. Capture Topology with a risky node selected.
4. Capture Reports with the printable preview visible.

The app also runs in the browser with `npm run dev` for UI-only capture.
