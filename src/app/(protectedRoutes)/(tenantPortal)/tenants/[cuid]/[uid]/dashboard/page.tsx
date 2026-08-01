"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantDashboardView } from "./view";
import { useTenantDashboardLogic } from "./hooks";

interface TenantDashboardPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantDashboardPage({ params }: TenantDashboardPageProps) {
  const logic = useTenantDashboardLogic({ params });

  return (
    <TenantDashboardView
      isLoading={logic.isLoading}
      firstName={logic.firstName}
      cuid={logic.cuid}
      uid={logic.uid}
      activeLease={logic.activeLease}
      totalMonthlyRent={logic.totalMonthlyRent}
      financialSummary={logic.financialSummary}
      metrics={logic.metrics}
      firstActionablePayment={logic.firstActionablePayment}
      paymentMethod={logic.paymentMethod}
      confirmPayment={logic.confirmPayment}
      setConfirmPayment={logic.setConfirmPayment}
      isPayingFirst={logic.isPayingFirst}
      isDashboardRedirecting={logic.isDashboardRedirecting}
      handleDashboardPayNow={logic.handleDashboardPayNow}
      handleDashboardConfirmPay={logic.handleDashboardConfirmPay}
      handleDashboardPayWithCard={logic.handleDashboardPayWithCard}
      actionablePaymentBannerType={logic.actionablePaymentBannerType}
      showUpcomingBanner={logic.showUpcomingBanner}
      nextDueDate={logic.nextDueDate}
      vacateRequest={logic.vacateRequest}
    />
  );
}

export default withTenantAccess(TenantDashboardPage);
