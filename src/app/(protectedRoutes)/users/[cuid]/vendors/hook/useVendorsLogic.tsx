"use client";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { generateLegendColors } from "@utils/employeeUtils";
import { StatsDistribution } from "@interfaces/common.interface";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import {
  useReconnectVendor,
  useGetVendorStats,
  useRemoveVendor,
  useGetVendors,
} from "../hooks";

export function useVendorsLogic(cuid: string) {
  const router = useRouter();

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [vendorWarnings, setVendorWarnings] = useState<string[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<{
    uid: string;
    name: string;
    isPrimaryVendor: boolean;
  } | null>(null);

  const permission = useUnifiedPermissions();

  const {
    vendors,
    serviceOptions,
    pagination,
    totalCount,
    handleSortDirectionChange,
    handlePageChange,
    handleServiceTypeFilter,
    handleSearch,
    isLoading,
  } = useGetVendors(cuid);

  const { stats } = useGetVendorStats(cuid);

  const businessTypeData = useMemo((): StatsDistribution[] => {
    return stats?.businessTypeDistribution || [];
  }, [stats]);

  const servicesData = useMemo((): StatsDistribution[] => {
    return stats?.servicesDistribution || [];
  }, [stats]);

  const businessTypeLegendColors = useMemo(() => {
    return generateLegendColors(businessTypeData.length);
  }, [businessTypeData.length]);

  const servicesLegendColors = useMemo(() => {
    return generateLegendColors(servicesData.length);
  }, [servicesData.length]);

  const removeVendorMutation = useRemoveVendor(cuid, selectedVendor?.uid || "");
  const reconnectVendorMutation = useReconnectVendor(
    cuid,
    selectedVendor?.uid || ""
  );

  const handleEditVendor = (vendor: FilteredUserTableData) => {
    router.push(
      `/users/${cuid}/user-edit/${vendor.vendorInfo?.vuid}?type=vendor`
    );
  };

  const handleViewVendorDetails = (vendor: FilteredUserTableData) => {
    router.push(`/users/${cuid}/vendors/${vendor.vendorInfo?.vuid}`);
  };

  const handleDeactivateVendor = (vendor: FilteredUserTableData) => {
    const isPrimaryVendor = vendor.vendorInfo?.isPrimaryVendor || false;
    const warnings: string[] = [];

    if (isPrimaryVendor) {
      warnings.push(
        "This is a primary vendor account. Removing this vendor will also disconnect all linked vendor accounts."
      );
    }

    setSelectedVendor({
      uid: vendor.uid,
      name:
        vendor.vendorInfo?.companyName ||
        vendor.fullName ||
        vendor.displayName ||
        vendor.email,
      isPrimaryVendor,
    });
    setVendorWarnings(warnings);
    setShowDeactivateModal(true);
  };

  const handleReconnectVendor = async (vendor: FilteredUserTableData) => {
    setSelectedVendor({
      uid: vendor.uid,
      name:
        vendor.vendorInfo?.companyName ||
        vendor.fullName ||
        vendor.displayName ||
        vendor.email,
      isPrimaryVendor: false,
    });
    try {
      await reconnectVendorMutation.mutateAsync(vendor.uid);
      setSelectedVendor(null);
    } catch {}
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedVendor) return;

    try {
      await removeVendorMutation.mutateAsync();
      setShowDeactivateModal(false);
      setSelectedVendor(null);
      setVendorWarnings([]);
    } catch {
      setShowDeactivateModal(false);
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
    setSelectedVendor(null);
    setVendorWarnings([]);
  };

  // One invite flow for everyone — the add-users page, with the role preselected
  const handleAddNewVendor = () => {
    router.push(`/users/${cuid}/add-users?role=vendor`);
  };

  useTour(TourId.VENDORS_LIST, { waitForSelector: ".page-header" });

  return {
    vendors,
    serviceOptions,
    pagination,
    totalCount,
    isLoading,
    stats,
    businessTypeData,
    servicesData,
    businessTypeLegendColors,
    servicesLegendColors,
    permission,
    showDeactivateModal,
    vendorWarnings,
    selectedVendor,
    removeVendorMutation,
    isReconnectingVendor: reconnectVendorMutation.isPending ?? false,
    handleEditVendor,
    handleViewVendorDetails,
    handleDeactivateVendor,
    handleReconnectVendor,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleAddNewVendor,
    handleSortDirectionChange,
    handlePageChange,
    handleServiceTypeFilter,
    handleSearch,
  };
}
