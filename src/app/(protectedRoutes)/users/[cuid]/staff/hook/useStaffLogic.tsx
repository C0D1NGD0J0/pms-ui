"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { generateLegendColors } from "@utils/employeeUtils";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { useGetUserStats } from "../../../shared-hooks";
import {
  useReconnectEmployee,
  useRemoveEmployee,
  useGetEmployees,
} from "../hooks";

export function useStaffLogic(cuid: string) {
  const router = useRouter();

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<{
    uid: string;
    name: string;
  } | null>(null);

  const {
    employees,
    sortOptions,
    pagination,
    totalCount,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
    isLoading,
  } = useGetEmployees(cuid);

  const permission = useUnifiedPermissions();

  const { stats, isLoading: statsLoading } = useGetUserStats(cuid, {
    role: ["staff", "manager"],
  });

  const departmentStats = useMemo(() => {
    return stats?.departmentDistribution || [];
  }, [stats?.departmentDistribution]);

  const legendColors = useMemo(() => {
    return generateLegendColors(departmentStats.length);
  }, [departmentStats.length]);

  const roleDistribution = useMemo(() => {
    return stats?.roleDistribution || [];
  }, [stats?.roleDistribution]);

  const staffCount = useMemo(
    () =>
      roleDistribution.find((r) => r.name.toLowerCase() === "staff")?.value ??
      0,
    [roleDistribution]
  );

  const managerCount = useMemo(
    () =>
      roleDistribution.find((r) => r.name.toLowerCase() === "manager")?.value ??
      0,
    [roleDistribution]
  );

  const removeEmployeeMutation = useRemoveEmployee(
    cuid,
    selectedEmployee?.uid || ""
  );
  const reconnectEmployeeMutation = useReconnectEmployee(
    cuid,
    selectedEmployee?.uid || ""
  );

  const handleEditEmployee = (employee: FilteredUserTableData) => {
    router.push(`/users/${cuid}/user-edit/${employee.uid}?type=employee`);
  };

  const handleViewEmployeeDetails = (employee: FilteredUserTableData) => {
    router.push(`/users/${cuid}/staff/${employee.uid}`);
  };

  const handleDeactivateEmployee = (employee: FilteredUserTableData) => {
    setSelectedEmployee({
      uid: employee.uid,
      name: employee.fullName || employee.displayName || employee.email,
    });
    setShowDeactivateModal(true);
  };

  const handleReconnectEmployee = async (employee: FilteredUserTableData) => {
    setSelectedEmployee({
      uid: employee.uid,
      name: employee.fullName || employee.displayName || employee.email,
    });
    try {
      await reconnectEmployeeMutation.mutateAsync(employee.uid);
      setSelectedEmployee(null);
    } catch {
      // Error already handled by useReconnectEmployee mutation onError
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedEmployee) return;
    try {
      await removeEmployeeMutation.mutateAsync();
      setShowDeactivateModal(false);
      setSelectedEmployee(null);
    } catch {
      // Error already handled by useRemoveEmployee mutation onError
      setShowDeactivateModal(false);
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
    setSelectedEmployee(null);
  };

  // One invite flow for everyone — the add-users page, with the role preselected
  const handleAddNewEmployee = () => {
    router.push(`/users/${cuid}/add-users?role=staff`);
  };

  useTour(TourId.STAFF_LIST, { waitForSelector: ".page-header" });

  return {
    employees,
    sortOptions,
    pagination,
    totalCount,
    isLoading,
    statsLoading,
    stats,
    departmentStats,
    legendColors,
    roleDistribution,
    staffCount,
    managerCount,
    permission,
    showDeactivateModal,
    selectedEmployee,
    removeEmployeeMutation,
    isReconnectingEmployee: reconnectEmployeeMutation.isPending ?? false,
    handleEditEmployee,
    handleViewEmployeeDetails,
    handleDeactivateEmployee,
    handleReconnectEmployee,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleAddNewEmployee,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
  };
}
