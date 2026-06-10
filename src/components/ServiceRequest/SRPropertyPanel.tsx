import React from "react";
import { Icon } from "@components/Icon";

export interface SRPropertyPanelProps {
  propertyUnit?: { unitNumber?: string | null; puid?: string | null } | null;
  locationDescription?: string | null;
}

export function SRPropertyPanel({
  propertyUnit,
  locationDescription,
}: SRPropertyPanelProps) {
  return (
    <div className="sidebar-panel">
      <h4 className="sidebar-panel__header">
        <Icon name="bx-buildings" /> Property
      </h4>
      <div className="mr-sidebar-info">
        {propertyUnit?.unitNumber && (
          <div className="mr-sidebar-info__item">
            <span className="mr-sidebar-info__label">Unit</span>
            <span className="mr-sidebar-info__value">
              {propertyUnit.unitNumber}
              {propertyUnit.puid && (
                <span className="mr-sidebar-info__sub">
                  {" "}
                  · {propertyUnit.puid}
                </span>
              )}
            </span>
          </div>
        )}
        {locationDescription && (
          <div className="mr-sidebar-info__item">
            <span className="mr-sidebar-info__label">Location</span>
            <span className="mr-sidebar-info__value">
              {locationDescription}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
