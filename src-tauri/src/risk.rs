use crate::models::{Device, Risk};
use std::collections::{HashMap, HashSet};

pub fn evaluate_risks(devices: &[Device], previous_devices: &[Device]) -> Vec<Risk> {
    let previous_ids: HashSet<&str> = previous_devices
        .iter()
        .map(|device| device.id.as_str())
        .collect();
    let current_ids: HashSet<&str> = devices.iter().map(|device| device.id.as_str()).collect();
    let mut risks = Vec::new();
    let mut hostnames: HashMap<String, Vec<String>> = HashMap::new();

    for device in devices {
        if let Some(hostname) = &device.hostname {
            hostnames
                .entry(hostname.to_lowercase())
                .or_default()
                .push(device.id.clone());
        }
        if !device.trusted
            && (device.device_type == "unknown"
                || device.hostname.is_none()
                || device.vendor.is_none())
        {
            risks.push(risk("unknown-device", &device.id, "medium", "Unknown device needs review", &format!("{} could not be identified with high confidence.", display_name(device)), "Unknown devices may be guests, old hardware, or something that joined without your approval.", "Rename it if you recognize it, mark it trusted only after confirming the owner, or remove it from Wi-Fi.", vec![device.id.clone()], device.confidence));
        }
        if !previous_ids.contains(device.id.as_str()) && device.device_type != "router" {
            risks.push(risk(
                "new-device",
                &device.id,
                "low",
                "New device since last scan",
                &format!(
                    "{} was not present in the previous scan.",
                    display_name(device)
                ),
                "New devices are normal, but unexpected arrivals are worth confirming.",
                "Confirm this device belongs on your network and label it for future scans.",
                vec![device.id.clone()],
                0.78,
            ));
        }
        for port in &device.open_ports {
            if let Some((severity, service, action)) = risky_port(*port) {
                risks.push(risk("open-port", &format!("{}-{port}", device.id), severity, &format!("{service} is reachable"), &format!("{} appears to expose port {port}.", display_name(device)), "Common admin or file-sharing services should only be reachable when intentionally enabled and patched.", action, vec![device.id.clone()], 0.74));
            }
        }
    }

    for device in previous_devices {
        if !current_ids.contains(device.id.as_str()) {
            risks.push(risk("absent-device", &device.id, "low", "Previously seen device is absent", &format!("{} was seen before but is not online now.", display_name(device)), "This is usually harmless, but it can explain missing printers, cameras, or workstations.", "No action is needed unless you expected it to be online.", vec![device.id.clone()], 0.7));
        }
    }

    for ids in hostnames.values() {
        if ids.len() > 1 {
            risks.push(risk(
                "duplicate-hostname",
                &ids.join("-"),
                "medium",
                "Multiple devices share a hostname",
                &format!("{} devices report the same hostname.", ids.len()),
                "Duplicate names make it harder to recognize devices and investigate issues.",
                "Rename one of the devices in the router, operating system, or NetScope notes.",
                ids.clone(),
                0.86,
            ));
        }
    }

    let unknown: Vec<String> = devices
        .iter()
        .filter(|device| {
            !device.trusted && (device.device_type == "unknown" || device.vendor.is_none())
        })
        .map(|device| device.id.clone())
        .collect();
    if unknown.len() >= 4 {
        risks.push(risk("unknown-volume", "network", "high", "Several devices need identification", &format!("{} devices have weak or missing identity details.", unknown.len()), "A network is easier to secure when every regular device has a recognizable owner and purpose.", "Review the unknown devices, assign names, and remove anything you cannot account for.", unknown, 0.82));
    }

    risks.sort_by_key(|risk| std::cmp::Reverse(severity_rank(&risk.severity)));
    risks
}

fn risky_port(port: u16) -> Option<(&'static str, &'static str, &'static str)> {
    match port {
        21 => Some((
            "medium",
            "FTP",
            "Disable FTP or replace it with SFTP if file transfer is required.",
        )),
        23 => Some((
            "high",
            "Telnet",
            "Disable Telnet and use SSH or the vendor app instead.",
        )),
        80 => Some((
            "low",
            "HTTP admin page",
            "Confirm the page is expected and protected by a strong password.",
        )),
        445 => Some((
            "medium",
            "Windows file sharing",
            "Keep file sharing limited to trusted devices.",
        )),
        3389 => Some((
            "high",
            "Remote Desktop",
            "Disable Remote Desktop unless you actively use it on a trusted machine.",
        )),
        _ => None,
    }
}

fn risk(
    rule: &str,
    suffix: &str,
    severity: &str,
    title: &str,
    explanation: &str,
    why_it_matters: &str,
    suggested_action: &str,
    related_device_ids: Vec<String>,
    confidence: f64,
) -> Risk {
    Risk {
        id: format!("{rule}-{suffix}"),
        severity: severity.to_string(),
        title: title.to_string(),
        explanation: explanation.to_string(),
        why_it_matters: why_it_matters.to_string(),
        suggested_action: suggested_action.to_string(),
        related_device_ids,
        confidence,
    }
}

fn display_name(device: &Device) -> String {
    device
        .label
        .clone()
        .or_else(|| device.hostname.clone())
        .unwrap_or_else(|| device.ip.clone())
}

fn severity_rank(severity: &str) -> u8 {
    match severity {
        "high" => 3,
        "medium" => 2,
        _ => 1,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::demo;

    #[test]
    fn demo_contains_all_severities() {
        let session = demo::demo_session();
        let risks = evaluate_risks(&session.devices, &[]);
        assert!(risks.iter().any(|risk| risk.severity == "high"));
        assert!(risks.iter().any(|risk| risk.severity == "medium"));
        assert!(risks.iter().any(|risk| risk.severity == "low"));
    }

    #[test]
    fn trusted_unknown_suppresses_identity_warning() {
        let mut session = demo::demo_session();
        session.devices[9].trusted = true;
        session.devices[9].open_ports.clear();
        let risks = evaluate_risks(&[session.devices[9].clone()], &[]);
        assert!(!risks
            .iter()
            .any(|risk| risk.id.starts_with("unknown-device")));
    }
}
