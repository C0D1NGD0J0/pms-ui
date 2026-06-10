import React from "react";
import { Icon } from "@components/Icon";

interface LeaseHeaderProps {
  luid: string;
  status: string;
  propertyName: string;
  propertyAddress: string;
  actions?: React.ReactNode;
}

export const LeaseHeader: React.FC<LeaseHeaderProps> = ({
  luid,
  status,
  propertyName,
  propertyAddress,
  actions,
}) => {
  return (
    <div className="lease-header">
      <div className="lease-header__info">
        <h1 className="lease-header__title">
          Lease #{luid}
          <span className={`lease-status-badge ${status}`}>
            <Icon name="bx-check-circle" />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </h1>
        <p className="lease-header__property">
          <Icon name="bx-building-house" /> {propertyName}
        </p>
        <p className="lease-header__address">
          <Icon name="bx-map" /> {propertyAddress}
        </p>
      </div>
      {actions && <div className="lease-header__actions">{actions}</div>}
    </div>
  );
};
