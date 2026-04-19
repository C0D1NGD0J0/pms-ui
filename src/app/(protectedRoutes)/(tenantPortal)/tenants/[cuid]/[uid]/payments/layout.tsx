"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { EmptyState } from "@components/EmptyState";

interface PaymentsLayoutProps {
  children: React.ReactNode;
}

export default function PaymentsLayout({ children }: PaymentsLayoutProps) {
  const { user } = useAuth();

  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;

  if (!onlinePaymentsEnabled) {
    return (
      <EmptyState
        type="error"
        icon={{ name: "bx-credit-card-front", variant: "boxicon" }}
        title="Online Payments Unavailable"
        description="Online payment processing has been disabled by your property manager. Please contact them to arrange alternative payment methods."
      />
    );
  }

  return <>{children}</>;
}
