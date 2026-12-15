"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantPaymentsView } from "./view";
import { useTenantPaymentsLogic } from "./hooks";

interface TenantPaymentsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantPaymentsPage({ params }: TenantPaymentsPageProps) {
  const logic = useTenantPaymentsLogic({ params });

  return (
    <TenantPaymentsView
      cuid={logic.cuid}
      uid={logic.uid}
      isLoading={logic.isLoading}
      payments={logic.payments}
      stats={logic.stats}
      statusFilter={logic.statusFilter}
      handleStatusFilter={logic.handleStatusFilter}
      payingPytuid={logic.payingPytuid}
      handlePay={logic.handlePay}
      isFormerTenant={logic.isFormerTenant}
      isPendingDeactivation={logic.isPendingDeactivation}
      hasActiveLease={logic.hasActiveLease}
      onlinePaymentsEnabled={logic.onlinePaymentsEnabled}
      confirmPayment={logic.confirmPayment}
      setConfirmPayment={logic.setConfirmPayment}
      handleConfirmPay={logic.handleConfirmPay}
      handlePayWithCard={logic.handlePayWithCard}
      isPaying={logic.isPaying}
      isRedirecting={logic.isRedirecting}
      paymentMethod={logic.paymentMethod}
      isLoadingMethod={logic.isLoadingMethod}
      handleUpdateMethod={logic.handleUpdateMethod}
      handleAddCard={logic.handleAddCard}
      handleRemoveMethod={logic.handleRemoveMethod}
      isUpdatingMethod={logic.isUpdatingMethod}
      isRemoving={logic.isRemoving}
      pmName={logic.pmName}
      gracePeriodDays={logic.gracePeriodDays}
    />
  );
}

export default withTenantAccess(TenantPaymentsPage, { allowOwner: true });
