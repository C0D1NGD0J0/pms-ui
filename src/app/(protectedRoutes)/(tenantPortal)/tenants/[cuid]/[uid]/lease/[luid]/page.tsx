"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantLeaseDetailView } from "./view";
import { useTenantLeaseDetailLogic } from "./hooks";

interface TenantLeaseDetailPageProps {
  params: Promise<{ cuid: string; uid: string; luid: string }>;
}

function TenantLeaseDetailPage({ params }: TenantLeaseDetailPageProps) {
  const logic = useTenantLeaseDetailLogic({ params });

  return (
    <TenantLeaseDetailView
      cuid={logic.cuid}
      uid={logic.uid}
      isLoading={logic.isLoading}
      isError={logic.isError}
      lease={logic.lease}
      property={logic.property}
      unit={logic.unit}
      financialSummary={logic.financialSummary}
      leasePayments={logic.leasePayments}
      currentRent={logic.currentRent}
      canPayNow={logic.canPayNow}
      isInGracePeriod={logic.isInGracePeriod}
      gracePeriodDaysRemaining={logic.gracePeriodDaysRemaining}
      paymentMethod={logic.paymentMethod}
      confirmPayment={logic.confirmPayment}
      setConfirmPayment={logic.setConfirmPayment}
      isPayingCharge={logic.isPayingCharge}
      isRedirecting={logic.isRedirecting}
      handlePayNow={logic.handlePayNow}
      handleConfirmPay={logic.handleConfirmPay}
      handlePayWithCard={logic.handlePayWithCard}
      onSubmitVacateRequest={logic.handleSubmitVacateRequest}
      isSubmittingVacateRequest={logic.isSubmittingVacateRequest}
      offboardingStatus={logic.offboardingStatus}
    />
  );
}

export default withTenantAccess(TenantLeaseDetailPage);
