use crate::demo;
use crate::models::{AppSettings, AppState, Device, ScanSession};
use crate::risk;
use rusqlite::{params, Connection, OptionalExtension};
use std::path::PathBuf;

pub struct Store {
    conn: Connection,
}

impl Store {
    pub fn new(path: PathBuf) -> Result<Self, String> {
        let conn = Connection::open(path).map_err(|error| error.to_string())?;
        let store = Self { conn };
        store.migrate()?;
        Ok(store)
    }

    pub fn load_state(&self) -> Result<AppState, String> {
        let settings = self.load_settings()?;
        let mut history = self.load_sessions()?;
        if history.is_empty() {
            let mut session = demo::demo_session();
            session.risks = risk::evaluate_risks(&session.devices, &[]);
            self.save_session(&session, &settings)?;
            history = self.load_sessions()?;
        }
        let current_session = history.first().cloned().unwrap_or_else(demo::demo_session);
        Ok(AppState {
            settings,
            current_session,
            history,
        })
    }

    pub fn latest_devices(&self) -> Result<Vec<Device>, String> {
        let session = self.load_sessions()?.into_iter().next();
        Ok(session.map(|item| item.devices).unwrap_or_default())
    }

    pub fn save_session(
        &self,
        session: &ScanSession,
        settings: &AppSettings,
    ) -> Result<(), String> {
        self.save_settings(settings)?;
        let payload = serde_json::to_string(session).map_err(|error| error.to_string())?;
        self.conn
            .execute(
                "insert or replace into scan_sessions (id, started_at, completed_at, mode, status, summary, payload) values (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![session.id, session.started_at, session.completed_at, session.mode, session.status, session.summary, payload],
            )
            .map_err(|error| error.to_string())?;
        for device in &session.devices {
            self.upsert_device(device)?;
        }
        Ok(())
    }

    pub fn update_device(&mut self, device: &Device) -> Result<(), String> {
        self.upsert_device(device)?;
        let Some(mut session) = self.load_sessions()?.into_iter().next() else {
            return Ok(());
        };
        for item in &mut session.devices {
            if item.id == device.id {
                *item = device.clone();
            }
        }
        let previous: Vec<Device> = Vec::new();
        session.risks = risk::evaluate_risks(&session.devices, &previous);
        let settings = self.load_settings()?;
        self.save_session(&session, &settings)
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), String> {
        let payload = serde_json::to_string(settings).map_err(|error| error.to_string())?;
        self.conn
            .execute(
                "insert or replace into settings (id, payload) values ('default', ?1)",
                params![payload],
            )
            .map_err(|error| error.to_string())?;
        Ok(())
    }

    fn migrate(&self) -> Result<(), String> {
        self.conn
            .execute_batch(
                "
                create table if not exists settings (
                    id text primary key,
                    payload text not null
                );
                create table if not exists scan_sessions (
                    id text primary key,
                    started_at text not null,
                    completed_at text,
                    mode text not null,
                    status text not null,
                    summary text not null,
                    payload text not null
                );
                create table if not exists devices (
                    id text primary key,
                    ip text not null,
                    payload text not null,
                    updated_at text not null
                );
                ",
            )
            .map_err(|error| error.to_string())
    }

    fn load_settings(&self) -> Result<AppSettings, String> {
        let payload: Option<String> = self
            .conn
            .query_row(
                "select payload from settings where id = 'default'",
                [],
                |row| row.get(0),
            )
            .optional()
            .map_err(|error| error.to_string())?;
        match payload {
            Some(payload) => serde_json::from_str(&payload).map_err(|error| error.to_string()),
            None => Ok(AppSettings::default()),
        }
    }

    fn load_sessions(&self) -> Result<Vec<ScanSession>, String> {
        let mut stmt = self
            .conn
            .prepare("select payload from scan_sessions order by started_at desc limit 20")
            .map_err(|error| error.to_string())?;
        let rows = stmt
            .query_map([], |row| row.get::<_, String>(0))
            .map_err(|error| error.to_string())?;
        let mut sessions = Vec::new();
        for row in rows {
            let payload = row.map_err(|error| error.to_string())?;
            sessions.push(serde_json::from_str(&payload).map_err(|error| error.to_string())?);
        }
        Ok(sessions)
    }

    fn upsert_device(&self, device: &Device) -> Result<(), String> {
        let payload = serde_json::to_string(device).map_err(|error| error.to_string())?;
        self.conn
            .execute(
                "insert or replace into devices (id, ip, payload, updated_at) values (?1, ?2, ?3, ?4)",
                params![device.id, device.ip, payload, device.last_seen],
            )
            .map_err(|error| error.to_string())?;
        Ok(())
    }
}
