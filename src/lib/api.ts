import { invoke } from "@tauri-apps/api/core";
import type { AppSettings, AppState, Device, ScanSession } from "../types";
import { createDemoSession } from "./demoData";

const defaultState: AppState = {
  settings: {
    demoMode: true,
    scanMode: "demo",
    portChecks: false,
    includeTrustedInReports: true,
  },
  currentSession: createDemoSession(),
  history: [createDemoSession()],
};

const isTauri = "__TAURI_INTERNALS__" in window;

export async function loadState(): Promise<AppState> {
  if (!isTauri) return restoreBrowserState();
  return invoke<AppState>("get_app_state");
}

export async function startScan(settings: AppSettings): Promise<ScanSession> {
  if (!isTauri) {
    const session = createDemoSession();
    persistBrowserState({ ...restoreBrowserState(), settings, currentSession: session, history: [session, ...restoreBrowserState().history.filter((item) => item.id !== session.id)] });
    return session;
  }
  return invoke<ScanSession>("start_scan", { settings });
}

export async function updateDevice(device: Device): Promise<AppState> {
  if (!isTauri) {
    const state = restoreBrowserState();
    const devices = state.currentSession.devices.map((item) => (item.id === device.id ? device : item));
    const currentSession = { ...state.currentSession, devices };
    const next = { ...state, currentSession };
    persistBrowserState(next);
    return next;
  }
  return invoke<AppState>("update_device", { device });
}

export async function saveSettings(settings: AppSettings): Promise<AppState> {
  if (!isTauri) {
    const next = { ...restoreBrowserState(), settings };
    persistBrowserState(next);
    return next;
  }
  return invoke<AppState>("save_settings", { settings });
}

function restoreBrowserState(): AppState {
  const raw = localStorage.getItem("netscope-state");
  if (!raw) return defaultState;
  try {
    return JSON.parse(raw) as AppState;
  } catch {
    return defaultState;
  }
}

function persistBrowserState(state: AppState): void {
  localStorage.setItem("netscope-state", JSON.stringify(state));
}
