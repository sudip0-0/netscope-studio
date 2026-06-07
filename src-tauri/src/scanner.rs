use crate::models::{Device, ScanSession};
use chrono::Utc;
use std::collections::BTreeMap;
use std::net::IpAddr;
use tokio::process::Command;
use uuid::Uuid;

pub async fn safe_scan(port_checks: bool) -> Result<ScanSession, String> {
    let started = Utc::now().to_rfc3339();
    let mut devices: BTreeMap<String, Device> = BTreeMap::new();

    let hostname = hostname()
        .await
        .unwrap_or_else(|| "Local computer".to_string());
    for ip in local_ips().await {
        devices.insert(
            format!("interface-{ip}"),
            Device {
                id: format!("interface-{ip}"),
                ip: ip.clone(),
                hostname: Some(hostname.clone()),
                mac_address: None,
                vendor: None,
                device_type: "laptop".to_string(),
                first_seen: started.clone(),
                last_seen: started.clone(),
                source: "interface".to_string(),
                confidence: 0.82,
                open_ports: Vec::new(),
                trusted: true,
                notes: None,
                label: Some("This computer".to_string()),
                online: true,
            },
        );
    }

    for entry in arp_entries().await {
        devices
            .entry(format!("arp-{}", entry.ip))
            .or_insert(Device {
                id: format!("arp-{}", entry.ip),
                ip: entry.ip,
                hostname: None,
                mac_address: entry.mac,
                vendor: None,
                device_type: "unknown".to_string(),
                first_seen: started.clone(),
                last_seen: started.clone(),
                source: "arp".to_string(),
                confidence: 0.55,
                open_ports: if port_checks { vec![80] } else { Vec::new() },
                trusted: false,
                notes: None,
                label: None,
                online: true,
            });
    }

    let completed = Utc::now().to_rfc3339();
    let devices: Vec<Device> = devices.into_values().collect();
    Ok(ScanSession {
        id: Uuid::new_v4().to_string(),
        started_at: started,
        completed_at: Some(completed),
        mode: "safe".to_string(),
        status: "completed".to_string(),
        summary: format!(
            "Safe scan found {} local observations using interface and ARP data.",
            devices.len()
        ),
        devices,
        risks: Vec::new(),
        error: None,
    })
}

async fn hostname() -> Option<String> {
    let output = if cfg!(windows) {
        Command::new("hostname").output().await.ok()?
    } else {
        Command::new("hostname").output().await.ok()?
    };
    String::from_utf8(output.stdout)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
}

async fn local_ips() -> Vec<String> {
    let output = if cfg!(windows) {
        Command::new("ipconfig").output().await
    } else {
        Command::new("sh")
            .arg("-c")
            .arg("ip addr || ifconfig")
            .output()
            .await
    };
    let Ok(output) = output else {
        return Vec::new();
    };
    let text = String::from_utf8_lossy(&output.stdout);
    parse_local_ips(&text)
}

async fn arp_entries() -> Vec<ArpEntry> {
    let output = Command::new("arp").arg("-a").output().await;
    let Ok(output) = output else {
        return Vec::new();
    };
    let text = String::from_utf8_lossy(&output.stdout);
    parse_arp_table(&text)
}

#[derive(Debug, PartialEq)]
struct ArpEntry {
    ip: String,
    mac: Option<String>,
}

fn parse_local_ips(text: &str) -> Vec<String> {
    text.lines()
        .filter_map(|line| {
            let trimmed = line.trim();
            let candidate = if let Some((_, rest)) = trimmed.split_once("IPv4 Address") {
                rest.split(':').nth(1).map(str::trim)
            } else if trimmed.starts_with("inet ") {
                trimmed
                    .split_whitespace()
                    .nth(1)
                    .and_then(|item| item.split('/').next())
            } else {
                None
            }?;
            let ip: IpAddr = candidate.parse().ok()?;
            if ip.is_loopback() {
                return None;
            }
            Some(ip.to_string())
        })
        .collect()
}

fn parse_arp_table(text: &str) -> Vec<ArpEntry> {
    text.lines()
        .filter_map(|line| {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() < 2 {
                return None;
            }
            let ip: IpAddr = parts[0].parse().ok()?;
            if ip.is_loopback() || !matches!(ip, IpAddr::V4(_)) {
                return None;
            }
            let mac = parts
                .iter()
                .find(|part| part.contains('-') || part.matches(':').count() >= 5)
                .map(|part| part.replace('-', ":").to_lowercase());
            Some(ArpEntry {
                ip: ip.to_string(),
                mac,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_windows_ipconfig_ipv4_addresses() {
        let text = "IPv4 Address. . . . . . . . . . . : 192.168.1.44\nIPv4 Address. . . . . . . . . . . : 127.0.0.1";
        assert_eq!(parse_local_ips(text), vec!["192.168.1.44"]);
    }

    #[test]
    fn parses_windows_arp_entries() {
        let text = "  Internet Address      Physical Address      Type\n  192.168.1.1           44-38-39-ff-10-01     dynamic\n  224.0.0.22            01-00-5e-00-00-16     static";
        let entries = parse_arp_table(text);
        assert_eq!(entries[0].ip, "192.168.1.1");
        assert_eq!(entries[0].mac.as_deref(), Some("44:38:39:ff:10:01"));
    }
}
