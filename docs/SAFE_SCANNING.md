# Safe Scanning Policy

NetScope Studio is designed as a defensive, local-first network hygiene tool.

## Allowed In MVP

- Read the local machine hostname.
- Read local interface IP addresses.
- Parse the local ARP table.
- Detect likely gateway/router nodes when observable.
- Use seeded demo data when discovery is unavailable.
- Store local scan sessions in SQLite.
- Provide practical hardening advice based on deterministic rules.

## Not Allowed

- Exploit testing
- Password auditing
- Router login automation
- Packet sniffing
- Cloud sync
- Public internet scanning
- Aggressive port scanning
- Remote monitoring agents
- AI-generated security advice

## Platform Notes

On Windows, local discovery relies on commands such as `hostname`, `ipconfig`, and `arp -a`. These commands are low-impact, but results vary depending on network policy, permissions, sleep state of devices, and whether the ARP cache has recent entries.

If discovery returns little or no data, NetScope Studio keeps the app usable by showing demo data and explaining the limitation in the scan summary.
