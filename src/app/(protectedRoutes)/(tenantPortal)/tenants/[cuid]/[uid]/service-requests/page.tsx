"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantServiceRequestsView } from "./view";
import { useTenantServiceRequestsLogic } from "./hooks";

interface TenantServiceRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantServiceRequestsPage({ params }: TenantServiceRequestsPageProps) {
  const logic = useTenantServiceRequestsLogic({ params });

  return (
    <TenantServiceRequestsView
      cuid={logic.cuid}
      uid={logic.uid}
      requests={logic.requests}
      stats={logic.stats}
      isLoading={logic.isLoading}
      isLeaseCheckLoading={logic.isLeaseCheckLoading}
      hasActiveLease={logic.hasActiveLease}
      statusFilter={logic.statusFilter}
      searchQuery={logic.searchQuery}
      hasActiveFilters={logic.hasActiveFilters}
      handleStatusFilter={logic.handleStatusFilter}
      handleSearch={logic.handleSearch}
      handleNewRequest={logic.handleNewRequest}
      handleClearFilters={logic.handleClearFilters}
      isFormerTenant={logic.isFormerTenant}
      isPendingDeactivation={logic.isPendingDeactivation}
      maintenanceEnabled={logic.maintenanceEnabled}
    />
  );
}

export default withTenantAccess(TenantServiceRequestsPage, {
  feature: "maintenanceRequestService",
  allowOwner: true,
});
