mod db;
mod demo;
mod models;
mod risk;
mod scanner;

use db::Store;
use models::{AppSettings, AppState, Device, ScanSession};
use std::sync::Mutex;
use tauri::Manager;

struct AppStore(Mutex<Store>);

#[tauri::command]
fn get_app_state(store: tauri::State<'_, AppStore>) -> Result<AppState, String> {
    store
        .0
        .lock()
        .map_err(|_| "Store lock failed".to_string())?
        .load_state()
}

#[tauri::command]
async fn start_scan(
    settings: AppSettings,
    store: tauri::State<'_, AppStore>,
) -> Result<ScanSession, String> {
    let previous_devices = store
        .0
        .lock()
        .map_err(|_| "Store lock failed".to_string())?
        .latest_devices()
        .unwrap_or_default();

    let mut session = if settings.scan_mode == "demo" || settings.demo_mode {
        demo::demo_session()
    } else {
        match scanner::safe_scan(settings.port_checks).await {
            Ok(session) if !session.devices.is_empty() => session,
            Ok(_) => demo::demo_session_with_message(
                "Safe scan found no devices. Demo data is shown so the app remains usable.",
            ),
            Err(error) => demo::demo_session_with_message(&format!(
                "Safe scan could not complete: {error}. Demo data is shown instead."
            )),
        }
    };

    session.risks = risk::evaluate_risks(&session.devices, &previous_devices);
    store
        .0
        .lock()
        .map_err(|_| "Store lock failed".to_string())?
        .save_session(&session, &settings)?;
    Ok(session)
}

#[tauri::command]
fn update_device(device: Device, store: tauri::State<'_, AppStore>) -> Result<AppState, String> {
    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Store lock failed".to_string())?;
    guard.update_device(&device)?;
    guard.load_state()
}

#[tauri::command]
fn save_settings(
    settings: AppSettings,
    store: tauri::State<'_, AppStore>,
) -> Result<AppState, String> {
    let guard = store
        .0
        .lock()
        .map_err(|_| "Store lock failed".to_string())?;
    guard.save_settings(&settings)?;
    guard.load_state()
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let store = Store::new(data_dir.join("netscope.sqlite"))?;
            app.manage(AppStore(Mutex::new(store)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_app_state,
            start_scan,
            update_device,
            save_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running NetScope Studio");
}
