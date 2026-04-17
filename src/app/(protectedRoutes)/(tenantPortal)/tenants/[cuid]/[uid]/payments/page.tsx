"use client";

import { TenantPaymentsView } from "./view";
import { useTenantPaymentsLogic } from "./hooks";

interface TenantPaymentsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantPaymentsPage({
  params,
}: TenantPaymentsPageProps) {
  const logic = useTenantPaymentsLogic({ params });

  return (
    <TenantPaymentsView
      isLoading={logic.isLoading}
      payments={logic.payments}
      stats={logic.stats}
      statusFilter={logic.statusFilter}
      handleStatusFilter={logic.handleStatusFilter}
      payingPytuid={logic.payingPytuid}
      handlePay={logic.handlePay}
      isFormerTenant={logic.isFormerTenant}
      onlinePaymentsEnabled={logic.onlinePaymentsEnabled}
    />
  );
}
