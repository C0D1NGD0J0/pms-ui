"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { getApiErrorMessage } from "@utils/helpers";
import { invitationService } from "@services/invite";
import { useQueryClient } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";
import { generateLegendColors } from "@utils/employeeUtils";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IInvitationFormData } from "@interfaces/invitation.interface";

import { useGetUserStats } from "../../../shared-hooks";
import {
  useReconnectEmployee,
  useRemoveEmployee,
  useGetEmployees,
} from "../hooks";

export function useStaffLogic(cuid: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { message } = useNotification();

  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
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
      await reconnectEmployeeMutation.mutateAsync();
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

  const handleAddNewEmployee = () => {
    setIsAddEmployeeModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddEmployeeModalOpen(false);
  };

  const handleSubmitEmployeeInvite = async (
    data: Partial<IInvitationFormData>
  ) => {
    try {
      setIsSubmittingInvite(true);
      await invitationService.sendInvite(cuid, data);
      message.success("Employee invitation sent successfully!");
      setIsAddEmployeeModalOpen(false);
      queryClient.invalidateQueries({
        queryKey: [`/employees/${cuid}`, cuid],
      });
    } catch (error: any) {
      console.error("Failed to send employee invitation:", error);
      message.error(
        getApiErrorMessage(
          error,
          "Failed to send employee invitation. Please try again."
        )
      );
    } finally {
      setIsSubmittingInvite(false);
    }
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
    isAddEmployeeModalOpen,
    isSubmittingInvite,
    showDeactivateModal,
    selectedEmployee,
    removeEmployeeMutation,
    handleEditEmployee,
    handleViewEmployeeDetails,
    handleDeactivateEmployee,
    handleReconnectEmployee,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleAddNewEmployee,
    handleCloseModal,
    handleSubmitEmployeeInvite,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
  };
}
