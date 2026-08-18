import React from "react";
import { Icon } from "@components/Icon";

interface LeaseHeaderProps {
  luid: string;
  status: string;
  propertyName: string;
  propertyAddress: string;
  actions?: React.ReactNode;
  isExpiringSoon?: boolean;
  isInGracePeriod?: boolean;
  gracePeriodDaysRemaining?: number;
  daysUntilExpiry?: number | null;
}

export const LeaseHeader: React.FC<LeaseHeaderProps> = ({
  luid,
  status,
  propertyName,
  propertyAddress,
  actions,
  isExpiringSoon,
  isInGracePeriod,
  gracePeriodDaysRemaining,
  daysUntilExpiry,
}) => {
  const displayStatus = isInGracePeriod ? "grace_period" : status;
  const displayLabel = isInGracePeriod
    ? "Grace Period"
    : status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="lease-header">
      <div className="lease-header__info">
        <h1 className="lease-header__title">
          Lease #{luid}
          <span className={`lease-status-badge ${displayStatus}`}>
            <Icon name={isInGracePeriod ? "bx-time-five" : "bx-check-circle"} />
            {displayLabel}
          </span>
        </h1>
        <p className="lease-header__property">
          <Icon name="bx-building-house" /> {propertyName}
        </p>
        <p className="lease-header__address">
          <Icon name="bx-map" /> {propertyAddress}
        </p>
        {isInGracePeriod ? (
          <div className="lease-header__expiring-notice">
            <Icon name="bx-time-five" />
            <span>
              Grace period &mdash;{" "}
              {gracePeriodDaysRemaining != null && gracePeriodDaysRemaining > 0
                ? `${gracePeriodDaysRemaining} day${gracePeriodDaysRemaining !== 1 ? "s" : ""} remaining before lease is officially closed`
                : "lease will be officially closed soon"}
            </span>
          </div>
        ) : (
          isExpiringSoon && (
            <div className="lease-header__expiring-notice">
              <Icon name="bx-error" />
              <span>
                {daysUntilExpiry != null && daysUntilExpiry <= 0
                  ? "This lease has expired"
                  : `This lease expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? "" : "s"}`}
              </span>
            </div>
          )
        )}
      </div>
      {actions && <div className="lease-header__actions">{actions}</div>}
    </div>
  );
};
