"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { VendorsView } from "./view";
import { useVendorsLogic } from "./hook";

interface VendorsPageProps {
  params: Promise<{ cuid: string }>;
}

function VendorsPage({ params }: VendorsPageProps) {
  const { cuid } = React.use(params);
  const logic = useVendorsLogic(cuid);

  return (
    <VendorsView
      vendors={logic.vendors}
      serviceOptions={logic.serviceOptions}
      pagination={logic.pagination}
      totalCount={logic.totalCount}
      isLoading={logic.isLoading}
      stats={logic.stats}
      businessTypeData={logic.businessTypeData}
      servicesData={logic.servicesData}
      businessTypeLegendColors={logic.businessTypeLegendColors}
      servicesLegendColors={logic.servicesLegendColors}
      permission={logic.permission}
      isAddVendorModalOpen={logic.isAddVendorModalOpen}
      isSubmittingInvite={logic.isSubmittingInvite}
      showDeactivateModal={logic.showDeactivateModal}
      vendorWarnings={logic.vendorWarnings}
      selectedVendor={logic.selectedVendor}
      removeVendorMutation={logic.removeVendorMutation}
      onEditVendor={logic.handleEditVendor}
      onViewVendorDetails={logic.handleViewVendorDetails}
      onMessageVendor={logic.handleMessageVendor}
      onDeactivateVendor={logic.handleDeactivateVendor}
      onReconnectVendor={logic.handleReconnectVendor}
      onConfirmDeactivate={logic.handleConfirmDeactivate}
      onCancelDeactivate={logic.handleCancelDeactivate}
      onAddNewVendor={logic.handleAddNewVendor}
      onCloseModal={logic.handleCloseModal}
      onSubmitVendorInvite={logic.handleSubmitVendorInvite}
      onSortDirectionChange={logic.handleSortDirectionChange as () => void}
      onPageChange={logic.handlePageChange}
      onServiceTypeFilter={logic.handleServiceTypeFilter}
      onSearch={logic.handleSearch}
    />
  );
}

export default withClientAccess(VendorsPage, { navKey: "users.vendors" });
