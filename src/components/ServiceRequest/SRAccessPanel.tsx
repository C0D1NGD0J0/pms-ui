import React from "react";
import { Icon } from "@components/Icon";
import { MR_AVAILABILITY_LABEL } from "@utils/statusMaps";

export interface SRAccessPanelProps {
  permissionToEnter: boolean;
  hasPet: boolean;
  availabilityInfo?: { options?: string[] } | null;
}

export function SRAccessPanel({
  permissionToEnter,
  hasPet,
  availabilityInfo,
}: SRAccessPanelProps) {
  return (
    <div className="sidebar-panel">
      <h4 className="sidebar-panel__header">
        <Icon name="bx-lock-alt" /> Access
      </h4>
      <div className="mr-access-row">
        <span className="mr-access-row__label">Permission to Enter</span>
        <span
          className={`mr-access-row__value ${permissionToEnter ? "mr-access-yes" : "mr-access-no"}`}
        >
          {permissionToEnter ? "✓ Granted" : "✗ Not granted"}
        </span>
      </div>
      <div className="mr-access-row">
        <span className="mr-access-row__label">Pets on Premises</span>
        <span
          className={`mr-access-row__value ${hasPet ? "mr-pets-yes" : "mr-access-no"}`}
        >
          {hasPet ? "Yes" : "No"}
        </span>
      </div>
      {(availabilityInfo?.options?.length ?? 0) > 0 && (
        <div className="mr-availability-chips">
          {availabilityInfo!.options!.map((w) => (
            <span key={w} className="availability-chip selected display-only">
              {MR_AVAILABILITY_LABEL[w as keyof typeof MR_AVAILABILITY_LABEL] ??
                w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
