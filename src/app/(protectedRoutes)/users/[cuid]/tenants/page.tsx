"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { TenantsView } from "./view";
import { useTenantsLogic } from "./hook";

interface TenantsPageProps {
  params: Promise<{ cuid: string }>;
}

function TenantsPage({ params }: TenantsPageProps) {
  const { cuid } = React.use(params);
  const logic = useTenantsLogic(cuid);

  return (
    <TenantsView
      tenants={logic.tenants}
      sortOptions={logic.sortOptions}
      pagination={logic.pagination}
      totalCount={logic.totalCount}
      isLoading={logic.isLoading}
      tenantStats={logic.tenantStats}
      tenantStatusDistribution={logic.tenantStatusDistribution}
      leaseDurationDistribution={logic.leaseDurationDistribution}
      legendColors={logic.legendColors}
      permission={logic.permission}
      showDeactivateModal={logic.showDeactivateModal}
      modalErrorMessage={logic.modalErrorMessage}
      selectedTenant={logic.selectedTenant}
      deactivateTenantMutation={logic.deactivateTenantMutation}
      onEditTenant={logic.handleEditTenant}
      onViewTenantDetails={logic.handleViewTenantDetails}
      onAddTenant={logic.handleAddTenant}
      onDeactivateTenant={logic.handleDeactivateTenant}
      onConfirmDeactivate={logic.handleConfirmDeactivate}
      onCancelDeactivate={logic.handleCancelDeactivate}
      onViewLeases={logic.handleViewLeases}
      onSortDirectionChange={logic.handleSortDirectionChange}
      onPageChange={logic.handlePageChange}
      onSortByChange={logic.handleSortByChange}
      onSearch={logic.handleSearch}
    />
  );
}

export default withClientAccess(TenantsPage, { navKey: "users.tenants" });
