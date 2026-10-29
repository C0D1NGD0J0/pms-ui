"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useGetEmployees } from "@users/staff/hooks";
import { DeactivateUserModal } from "@components/UserManagement";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { EmployeeTableView } from "@users/staff/components/EmployeeTableView";
import {
  useReconnectEmployee,
  useRemoveEmployee,
} from "@users/staff/hooks/employeeHooks";

export function AdminUsersTab({ cuid }: { cuid: string }) {
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<{
    uid: string;
    name: string;
  } | null>(null);

  const {
    employees: adminUsers,
    sortOptions,
    pagination,
    totalCount,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
    isLoading,
  } = useGetEmployees(cuid, { role: "admin" });

  const removeAdminMutation = useRemoveEmployee(cuid, selectedAdmin?.uid ?? "");
  const reconnectAdminMutation = useReconnectEmployee(
    cuid,
    selectedAdmin?.uid ?? ""
  );

  const handleViewAdminDetails = (admin: FilteredUserTableData) => {
    router.push(`/users/${cuid}/staff/${admin.uid}`);
  };

  const handleEditAdmin = (admin: FilteredUserTableData) => {
    router.push(`/users/${cuid}/user-edit/${admin.uid}?type=employee`);
  };

  const handleDeactivateAdmin = (admin: FilteredUserTableData) => {
    setSelectedAdmin({
      uid: admin.uid,
      name: admin.fullName || admin.displayName || admin.email,
    });
    setShowDeactivateModal(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedAdmin) return;
    try {
      await removeAdminMutation.mutateAsync();
      setShowDeactivateModal(false);
      setSelectedAdmin(null);
    } catch {
      setShowDeactivateModal(false);
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
    setSelectedAdmin(null);
  };

  const handleReconnectAdmin = async (admin: FilteredUserTableData) => {
    setSelectedAdmin({
      uid: admin.uid,
      name: admin.fullName || admin.displayName || admin.email,
    });
    try {
      await reconnectAdminMutation.mutateAsync(admin.uid);
      setSelectedAdmin(null);
    } catch {
      setSelectedAdmin(null);
    }
  };

  return (
    <div className="admin-users-tab">
      <EmployeeTableView
        headerTitle="Admin Users"
        employees={adminUsers}
        filterOptions={sortOptions}
        handlePageChange={handlePageChange}
        handleSortByChange={handleSortByChange}
        handleSortDirectionChange={handleSortDirectionChange}
        handleSearch={handleSearch}
        isLoading={isLoading}
        onEdit={handleEditAdmin}
        onDeactivate={handleDeactivateAdmin}
        onReconnect={handleReconnectAdmin}
        onViewDetails={handleViewAdminDetails}
        pagination={pagination}
        totalCount={totalCount}
        permissions={permissions}
        isReconnecting={reconnectAdminMutation.isPending}
        reconnectingUid={selectedAdmin?.uid}
      />

      <DeactivateUserModal
        isOpen={showDeactivateModal}
        userName={selectedAdmin?.name ?? ""}
        userType="employee"
        onClose={handleCancelDeactivate}
        onConfirm={handleConfirmDeactivate}
        isSubmitting={removeAdminMutation.isPending}
      />
    </div>
  );
}
