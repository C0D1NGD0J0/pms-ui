import React from "react";
import { Icon } from "@components/Icon";
import { ROLES } from "@utils/constants";
import type { UserRole } from "@interfaces/common.interface";
import type { MRTechnician } from "@interfaces/maintenanceRequest.interface";

export interface SRTechnicianCardProps {
  technician: MRTechnician;
  headerLabel?: string;
  userRole?: UserRole;
}

export function SRTechnicianCard({
  technician,
  headerLabel = "Assigned Technician",
  userRole,
}: SRTechnicianCardProps) {
  return (
    <div className="mr-technician-card">
      <div className="mr-technician-card__header">
        <Icon name="bx-hard-hat" />
        <span>{headerLabel}</span>
      </div>
      <div className="mr-technician-card__body">
        <p className="mr-technician-card__name">{technician.name}</p>
        {userRole !== ROLES.TENANT && technician.phone && (
          <p className="mr-technician-card__detail">
            <Icon name="bx-phone" /> {technician.phone}
          </p>
        )}
        {userRole !== ROLES.TENANT && technician.email && (
          <p className="mr-technician-card__detail">
            <Icon name="bx-envelope" /> {technician.email}
          </p>
        )}
      </div>
    </div>
  );
}
