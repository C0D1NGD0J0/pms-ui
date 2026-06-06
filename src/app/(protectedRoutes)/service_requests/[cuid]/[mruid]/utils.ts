import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";
import {
  buildServiceRequestTimeline,
  SR_PORTAL_ROLE,
} from "@utils/timelineBuilders";

export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, SR_PORTAL_ROLE.PM);

export function getScopeText(
  scope: string | { text: string; html?: string }
): string {
  return typeof scope === "object" ? scope.text : scope;
}
