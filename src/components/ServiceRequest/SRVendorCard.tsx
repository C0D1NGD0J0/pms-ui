import React from "react";
import { Icon } from "@components/Icon";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";

import { SRTechnicianCard } from "./SRTechnicianCard";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

function vendorStatusBadge(status: string) {
  switch (status) {
    case "assigned":
      return { badge: "warning" as const, label: "Pending Acceptance" };
    case "in_progress":
      return { badge: "active" as const, label: "Accepted" };
    case "completed":
      return { badge: "completed" as const, label: "Completed" };
    default:
      return { badge: "inactive" as const, label: status };
  }
}

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export interface SRVendorCardProps {
  request: MaintenanceRequest;
}

export function SRVendorCard({ request }: SRVendorCardProps) {
  if (!request.vendorId) return null;

  const { badge, label } = vendorStatusBadge(request.status);

  return (
    <div className="sidebar-panel">
      <h4 className="sidebar-panel__header">
        <Icon name="bx-user-check" /> Assigned Vendor
      </h4>

      <div className="mr-person-card">
        <div className="mr-person-card__avatar">
          {getInitials(request.vendorName)}
        </div>
        <div className="mr-person-card__info">
          <p className="mr-person-card__name">{request.vendorName}</p>
          <StatusBadge status={badge}>{label}</StatusBadge>
        </div>
      </div>

      {request.scheduledDate && (
        <div className="mr-sidebar-info">
          <div className="mr-sidebar-info__item">
            <span className="mr-sidebar-info__label">Scheduled</span>
            <span className="mr-sidebar-info__value">
              <Icon name="bx-calendar-check" />{" "}
              {fmtDate(request.scheduledDate)}
            </span>
          </div>
        </div>
      )}

      {request.assignedTechnician && (
        <SRTechnicianCard
          technician={request.assignedTechnician}
          headerLabel="Technician on Site"
        />
      )}
    </div>
  );
}
