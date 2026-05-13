import { buildServiceRequestTimeline } from "@utils/timelineBuilders";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, "pm");

export function getScopeText(
  scope: string | { text: string; html?: string }
): string {
  return typeof scope === "object" ? scope.text : scope;
}
