"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { StaffView } from "./view";
import { useStaffLogic } from "./hook";

interface StaffPageProps {
  params: Promise<{ cuid: string }>;
}

function StaffPage({ params }: StaffPageProps) {
  const { cuid } = React.use(params);
  const logic = useStaffLogic(cuid);

  return (
    <StaffView
      cuid={cuid}
      employees={logic.employees}
      sortOptions={logic.sortOptions}
      pagination={logic.pagination}
      totalCount={logic.totalCount}
      isLoading={logic.isLoading}
      statsLoading={logic.statsLoading}
      stats={logic.stats}
      departmentStats={logic.departmentStats}
      legendColors={logic.legendColors}
      roleDistribution={logic.roleDistribution}
      staffCount={logic.staffCount}
      managerCount={logic.managerCount}
      permission={logic.permission}
      isAddEmployeeModalOpen={logic.isAddEmployeeModalOpen}
      isSubmittingInvite={logic.isSubmittingInvite}
      showDeactivateModal={logic.showDeactivateModal}
      selectedEmployee={logic.selectedEmployee}
      removeEmployeeMutation={logic.removeEmployeeMutation}
      onEditEmployee={logic.handleEditEmployee}
      onViewEmployeeDetails={logic.handleViewEmployeeDetails}
      onDeactivateEmployee={logic.handleDeactivateEmployee}
      onReconnectEmployee={logic.handleReconnectEmployee}
      onConfirmDeactivate={logic.handleConfirmDeactivate}
      onCancelDeactivate={logic.handleCancelDeactivate}
      onAddNewEmployee={logic.handleAddNewEmployee}
      onCloseModal={logic.handleCloseModal}
      onSubmitEmployeeInvite={logic.handleSubmitEmployeeInvite}
      onSortDirectionChange={logic.handleSortDirectionChange}
      onPageChange={logic.handlePageChange}
      onSortByChange={logic.handleSortByChange}
      onSearch={logic.handleSearch}
    />
  );
}

export default withClientAccess(StaffPage, { navKey: "users.employees" });
