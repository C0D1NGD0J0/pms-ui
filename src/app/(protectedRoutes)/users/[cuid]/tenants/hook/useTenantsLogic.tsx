"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { calcPercentage } from "@utils/index";
import { getApiErrorMessage } from "@utils/helpers";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  calculateLeaseDuration,
  generateLegendColors,
} from "@utils/tenantUtils";

import {
  useDeactivateTenant,
  useGetTenantStats,
  useGetTenants,
} from "../hooks";

export function useTenantsLogic(cuid: string) {
  const router = useRouter();
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState<string>("");
  const [selectedTenant, setSelectedTenant] = useState<{
    uid: string;
    name: string;
  } | null>(null);

  const {
    tenants,
    sortOptions,
    pagination,
    totalCount,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
    isLoading,
  } = useGetTenants(cuid);

  const permission = useUnifiedPermissions();
  const { stats: tenantStats } = useGetTenantStats(cuid);
  const deactivateTenantMutation = useDeactivateTenant(
    cuid,
    selectedTenant?.uid || ""
  );

  const tenantStatusDistribution = useMemo(() => {
    const statusCounts = {
      active: 0,
      pending_renewal: 0,
      inactive: 0,
    };

    tenants.forEach((tenant) => {
      const status = tenant.tenantInfo?.leaseStatus || "inactive";
      statusCounts[status as keyof typeof statusCounts] =
        (statusCounts[status as keyof typeof statusCounts] || 0) + 1;
    });

    const total = tenants.length || 1;

    return [
      {
        name: "Active",
        value: statusCounts.active,
        percentage: calcPercentage(statusCounts.active, total),
      },
      {
        name: "Pending Renewal",
        value: statusCounts.pending_renewal,
        percentage: calcPercentage(statusCounts.pending_renewal, total),
      },
      {
        name: "Inactive",
        value: statusCounts.inactive,
        percentage: calcPercentage(statusCounts.inactive, total),
      },
    ].filter((item) => item.value > 0);
  }, [tenants]);

  const leaseDurationDistribution = useMemo(() => {
    const durationCounts = {
      "6 Months": 0,
      "12 Months": 0,
      "18 Months": 0,
      "24 Months": 0,
    };

    tenants.forEach((tenant) => {
      if (
        tenant.tenantInfo?.leaseStartDate &&
        tenant.tenantInfo?.leaseEndDate
      ) {
        const months = calculateLeaseDuration(
          tenant.tenantInfo.leaseStartDate,
          tenant.tenantInfo.leaseEndDate
        );

        if (months <= 6) {
          durationCounts["6 Months"]++;
        } else if (months <= 12) {
          durationCounts["12 Months"]++;
        } else if (months <= 18) {
          durationCounts["18 Months"]++;
        } else {
          durationCounts["24 Months"]++;
        }
      }
    });

    return Object.entries(durationCounts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [tenants]);

  const legendColors = useMemo(() => {
    return generateLegendColors(tenantStatusDistribution.length);
  }, [tenantStatusDistribution.length]);

  const handleEditTenant = (tenant: FilteredUserTableData) => {
    router.push(`/users/${cuid}/tenants/${tenant.uid}/edit`);
  };

  const handleViewTenantDetails = (tenant: FilteredUserTableData) => {
    router.push(`/users/${cuid}/tenants/${tenant.uid}`);
  };

  const handleAddTenant = () => {
    router.push(`/users/${cuid}/add-users?role=tenant`);
  };

  const handleDeactivateTenant = (tenant: FilteredUserTableData) => {
    if (!permission.canDeactivateTenant()) {
      return;
    }
    setSelectedTenant({
      uid: tenant.uid,
      name: tenant.fullName || tenant.displayName || tenant.email,
    });
    setModalErrorMessage("");
    setShowDeactivateModal(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedTenant) return;

    try {
      await deactivateTenantMutation.mutateAsync();
      setShowDeactivateModal(false);
      setSelectedTenant(null);
      setModalErrorMessage("");
    } catch (error: any) {
      const errorMessage = getApiErrorMessage(error);

      if (errorMessage?.includes("active lease")) {
        setModalErrorMessage(errorMessage);
      } else {
        setShowDeactivateModal(false);
        setSelectedTenant(null);
        setModalErrorMessage("");
      }
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
    setSelectedTenant(null);
    setModalErrorMessage("");
  };

  const handleViewLeases = () => {
    if (selectedTenant) {
      router.push(`/users/${cuid}/tenants/${selectedTenant.uid}`);
      setShowDeactivateModal(false);
      setSelectedTenant(null);
      setModalErrorMessage("");
    }
  };

  useTour(TourId.TENANTS_LIST, { waitForSelector: ".page-header" });

  return {
    tenants,
    sortOptions,
    pagination,
    totalCount,
    isLoading,
    tenantStats,
    tenantStatusDistribution,
    leaseDurationDistribution,
    legendColors,
    permission,
    showDeactivateModal,
    modalErrorMessage,
    selectedTenant,
    deactivateTenantMutation,
    handleEditTenant,
    handleViewTenantDetails,
    handleAddTenant,
    handleDeactivateTenant,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleViewLeases,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
  };
}
