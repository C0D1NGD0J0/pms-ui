import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";

import type { PageStatus } from "../hooks/useVendorPayoutSetupLogic";

interface VendorPayoutSetupViewProps {
  status: PageStatus;
  message: string;
  isSyncing: boolean;
  handleBackToPayments: () => void;
  handleRetrySync: () => void;
  handleRetryOnboarding: () => void;
}

export function VendorPayoutSetupView({
  status,
  message,
  isSyncing,
  handleBackToPayments,
  handleRetrySync,
  handleRetryOnboarding,
}: VendorPayoutSetupViewProps) {
  if (status === "loading") {
    return (
      <Loading description="Verifying your payout account..." size="regular" />
    );
  }

  if (status === "pending") {
    return (
      <EmptyState
        type="info"
        icon={<Icon name="bx-time-five" />}
        title="Stripe is reviewing your account"
        description="This usually takes a few minutes. Click below to check if your account has been approved, or come back later via the Earnings page."
        action={
          <div className="btn-group">
            <Button
              className="btn btn-primary"
              label={isSyncing ? "Checking..." : "Check Status"}
              icon={<Icon name="bx-refresh" />}
              onClick={handleRetrySync}
              disabled={isSyncing}
              loading={isSyncing}
            />
            <Button
              className="btn btn-default"
              label="Back to Payments"
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBackToPayments}
              disabled={isSyncing}
            />
          </div>
        }
      />
    );
  }

  return (
    <EmptyState
      type="error"
      icon={<Icon name="bx-error-circle" />}
      title="Something went wrong"
      description={`${message} If the problem persists, try resuming your Stripe onboarding or contact support.`}
      action={
        <div className="btn-group">
          <Button
            className="btn btn-primary"
            label={isSyncing ? "Retrying..." : "Retry Verification"}
            icon={<Icon name="bx-refresh" />}
            onClick={handleRetrySync}
            disabled={isSyncing}
            loading={isSyncing}
          />
          <Button
            className="btn btn-default"
            label="Resume Onboarding"
            icon={<Icon name="bx-link-external" />}
            onClick={handleRetryOnboarding}
            disabled={isSyncing}
          />
          <Button
            className="btn btn-ghost"
            label="Back to Payments"
            icon={<Icon name="bx-arrow-back" />}
            onClick={handleBackToPayments}
            disabled={isSyncing}
          />
        </div>
      }
    />
  );
}
