"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";
import { withPageAccess } from "@src/components/PageAccessHOC";

import { TenantDetailView } from "./view";
import { useTenantDetailLogic } from "./hook";

interface TenantDetailPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

const TenantDetailPage = ({ params }: TenantDetailPageProps) => {
  const { cuid, uid } = React.use(params);
  const logic = useTenantDetailLogic(cuid, uid);

  return (
    <TenantDetailView
      cuid={cuid}
      uid={uid}
      tenant={logic.tenant}
      isLoading={logic.isLoading}
      isFetching={logic.isFetching}
      activeTab={logic.activeTab}
      showDeactivateModal={logic.showDeactivateModal}
      isAdmin={logic.isAdmin}
      permission={logic.permission}
      deactivateTenantMutation={logic.deactivateTenantMutation}
      breadcrumbItems={logic.breadcrumbItems}
      errorBreadcrumbItems={logic.errorBreadcrumbItems}
      onBack={logic.handleBack}
      onSendMessage={logic.handleSendMessage}
      onViewPayments={logic.handleViewPayments}
      onDeactivateClick={logic.handleDeactivateClick}
      onConfirmDeactivate={logic.handleConfirmDeactivate}
      onCancelDeactivate={logic.handleCancelDeactivate}
      onTabChange={logic.handleTabChange}
      onSendInvite={logic.handleSendInvite}
    />
  );
};

export default withClientAccess(
  withPageAccess(TenantDetailPage, {
    requiredPermission: (p) => p.isStaffOrAbove,
  }),
  { navKey: "users.tenants" }
);
