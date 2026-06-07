use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Device {
    pub id: String,
    pub ip: String,
    pub hostname: Option<String>,
    pub mac_address: Option<String>,
    pub vendor: Option<String>,
    pub device_type: String,
    pub first_seen: String,
    pub last_seen: String,
    pub source: String,
    pub confidence: f64,
    pub open_ports: Vec<u16>,
    pub trusted: bool,
    pub notes: Option<String>,
    pub label: Option<String>,
    pub online: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Risk {
    pub id: String,
    pub severity: String,
    pub title: String,
    pub explanation: String,
    pub why_it_matters: String,
    pub suggested_action: String,
    pub related_device_ids: Vec<String>,
    pub confidence: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ScanSession {
    pub id: String,
    pub started_at: String,
    pub completed_at: Option<String>,
    pub mode: String,
    pub status: String,
    pub summary: String,
    pub devices: Vec<Device>,
    pub risks: Vec<Risk>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub demo_mode: bool,
    pub scan_mode: String,
    pub port_checks: bool,
    pub include_trusted_in_reports: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            demo_mode: true,
            scan_mode: "demo".to_string(),
            port_checks: false,
            include_trusted_in_reports: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    pub settings: AppSettings,
    pub current_session: ScanSession,
    pub history: Vec<ScanSession>,
}
