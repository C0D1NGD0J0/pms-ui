"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { StaffDetailView } from "./view";
import { useStaffDetailLogic } from "./hook";

interface EmployeeDetailPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function EmployeeDetailPage({ params }: EmployeeDetailPageProps) {
  const { cuid, uid } = React.use(params);
  const logic = useStaffDetailLogic(cuid, uid);

  return (
    <StaffDetailView
      cuid={cuid}
      uid={uid}
      employee={logic.employee}
      isLoading={logic.isLoading}
      error={logic.error}
      activeTab={logic.activeTab}
      isResourceOwner={logic.isResourceOwner}
      maintenanceItems={logic.maintenanceItems}
      maintenanceLoading={logic.maintenanceLoading}
      breadcrumbItems={logic.breadcrumbItems}
      errorBreadcrumbItems={logic.errorBreadcrumbItems}
      onBack={logic.handleBack}
      onSendMessage={logic.handleSendMessage}
      onViewSchedule={logic.handleViewSchedule}
      onTabChange={logic.handleTabChange}
    />
  );
}

export default withClientAccess(EmployeeDetailPage, {
  navKey: "users.employees",
});
