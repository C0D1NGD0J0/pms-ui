import React from "react";
import type { MRTechnician } from "@interfaces/maintenanceRequest.interface";

export interface SRTechnicianCardProps {
  technician: MRTechnician;
  headerLabel?: string;
}

export function SRTechnicianCard({
  technician,
  headerLabel = "Assigned Technician",
}: SRTechnicianCardProps) {
  return (
    <div className="mr-technician-card">
      <div className="mr-technician-card__header">
        <i className="bx bx-hard-hat" />
        <span>{headerLabel}</span>
      </div>
      <div className="mr-technician-card__body">
        <p className="mr-technician-card__name">{technician.name}</p>
        {technician.phone && (
          <p className="mr-technician-card__detail">
            <i className="bx bx-phone" /> {technician.phone}
          </p>
        )}
        {technician.email && (
          <p className="mr-technician-card__detail">
            <i className="bx bx-envelope" /> {technician.email}
          </p>
        )}
      </div>
    </div>
  );
}
