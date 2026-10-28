import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_UI } from "@utils/constants";

interface StatusBannerProps {
  status: string;
  planName: string;
  expiredDate?: string;
  onReactivate: () => void;
  isReactivating?: boolean;
}

export function StatusBanner({
  status,
  planName,
  expiredDate,
  onReactivate,
  isReactivating = false,
}: StatusBannerProps) {
  if (
    status === SUBSCRIPTION_STATUS.ACTIVE ||
    status === SUBSCRIPTION_STATUS.PAST_DUE
  ) {
    return null;
  }

  const isInactive =
    status === SUBSCRIPTION_STATUS.INACTIVE ||
    status === SUBSCRIPTION_STATUS.EXPIRED;

  return (
    <div
      className={`status-banner status-banner--${isInactive ? "danger" : "warning"}`}
    >
      <Icon
        name={isInactive ? "bx-error-circle" : "bx-time-five"}
        className="icon"
      />
      <div className="status-banner__content">
        <div className="status-banner__title">
          {SUBSCRIPTION_UI.INACTIVE_TITLE}
        </div>
        <div className="status-banner__desc">
          Your {planName} plan
          {expiredDate ? ` expired on ${expiredDate}` : " is inactive"}.{" "}
          {SUBSCRIPTION_UI.REQUIRED_DESCRIPTION}
        </div>
      </div>
      <Button
        className="btn btn-primary"
        label="Reactivate Now"
        onClick={onReactivate}
        loading={isReactivating}
      />
    </div>
  );
}
