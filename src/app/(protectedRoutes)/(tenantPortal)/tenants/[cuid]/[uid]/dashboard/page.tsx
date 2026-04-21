"use client";

import { TenantDashboardView } from "./view";
import { useTenantDashboardLogic } from "./hooks";

interface TenantDashboardPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantDashboardPage({ params }: TenantDashboardPageProps) {
  const logic = useTenantDashboardLogic({ params });

  return (
    <TenantDashboardView
      isLoading={logic.isLoading}
      firstName={logic.firstName}
      cuid={logic.cuid}
      uid={logic.uid}
      activeLease={logic.activeLease}
      metrics={logic.metrics}
      firstPendingPayment={logic.firstPendingPayment}
    />
  );
}
