"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { VendorDetailView } from "./view";
import { useVendorDetailLogic } from "./hook";

interface VendorDetailPageProps {
  params: Promise<{ cuid: string; vuid: string }>;
}

function VendorDetailPage({ params }: VendorDetailPageProps) {
  const { cuid, vuid } = React.use(params);
  const logic = useVendorDetailLogic(cuid, vuid);

  return (
    <VendorDetailView
      cuid={cuid}
      vuid={vuid}
      vendor={logic.vendor}
      isLoading={logic.isLoading}
      error={logic.error}
      activeTab={logic.activeTab}
      canEditVendor={logic.canEditVendor}
      breadcrumbItems={logic.breadcrumbItems}
      errorBreadcrumbItems={logic.errorBreadcrumbItems}
      onBack={logic.handleBack}
      onEdit={logic.handleEdit}
      onSendMessage={logic.handleSendMessage}
      onTabChange={logic.handleTabChange}
    />
  );
}

export default withClientAccess(VendorDetailPage, {
  navKey: "users.vendors",
  feature: "vendorManagement",
});
