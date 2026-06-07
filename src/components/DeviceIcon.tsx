import { HardDrive, Laptop, Printer, Router, Server, Smartphone, Tv } from "lucide-react";
import type { DeviceType } from "../types";

export function DeviceIcon({ type, className = "h-4 w-4" }: { type: DeviceType; className?: string }) {
  const icons = {
    router: Router,
    laptop: Laptop,
    phone: Smartphone,
    server: Server,
    printer: Printer,
    iot: Tv,
    unknown: HardDrive,
  };
  const Icon = icons[type];
  return <Icon className={className} />;
}
