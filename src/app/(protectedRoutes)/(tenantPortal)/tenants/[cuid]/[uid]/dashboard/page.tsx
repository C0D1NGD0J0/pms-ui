"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { TenantDashboardView } from "./view";
import { OwnerDashboardView } from "./view/OwnerDashboardView";
import { useTenantDashboardLogic, useOwnerDashboardLogic } from "./hooks";

interface TenantDashboardPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function OwnerDashboard({ params }: TenantDashboardPageProps) {
  const logic = useOwnerDashboardLogic({ params });
  return <OwnerDashboardView {...logic} />;
}

function TenantDashboardPage({ params }: TenantDashboardPageProps) {
  // Unit owners have no lease, so they get their own dashboard
  const { isUnitOwner } = useUnifiedPermissions();
  if (isUnitOwner) return <OwnerDashboard params={params} />;
  return <TenantDashboard params={params} />;
}

function TenantDashboard({ params }: TenantDashboardPageProps) {
  const logic = useTenantDashboardLogic({ params });

  return (
    <TenantDashboardView
      isLoading={logic.isLoading}
      firstName={logic.firstName}
      cuid={logic.cuid}
      uid={logic.uid}
      activeLease={logic.activeLease}
      mostRecentExpiredLease={logic.mostRecentExpiredLease}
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
      renewalRequest={logic.renewalRequest}
      autoRenew={logic.autoRenew}
      renewalTermMonths={logic.renewalTermMonths}
      facilityStatus={logic.facilityStatus}
      hasServiceRequests={logic.hasServiceRequests}
      hasInspections={logic.hasInspections}
    />
  );
}

export default withTenantAccess(TenantDashboardPage, { allowOwner: true });
