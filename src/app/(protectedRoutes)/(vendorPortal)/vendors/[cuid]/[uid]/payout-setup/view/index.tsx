import React from "react";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { PageHeader } from "@components/PageElements/Header";

import type { PageStatus } from "../hooks/useVendorPayoutSetupLogic";

interface VendorPayoutSetupViewProps {
  status: PageStatus;
  message: string;
  isError: boolean;
  handleBackToPayments: () => void;
}

export function VendorPayoutSetupView({
  status,
  message,
  isError,
  handleBackToPayments,
}: VendorPayoutSetupViewProps) {
  if (status === "loading") {
    return (
      <Loading description="Verifying your payout account..." size="regular" />
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={isError ? "Setup Failed" : "Account Under Review"}
        subtitle={message}
        withBreadcrumb={false}
        headerBtn={
          <Button
            className="btn btn-default"
            label="Back to Payments"
            icon={<i className="bx bx-arrow-back" />}
            onClick={handleBackToPayments}
          />
        }
      />
    </div>
  );
}
