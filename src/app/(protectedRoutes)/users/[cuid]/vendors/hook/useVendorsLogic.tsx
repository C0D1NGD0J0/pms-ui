"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { invitationService } from "@services/invite";
import { useQueryClient } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";
import { generateLegendColors } from "@utils/employeeUtils";
import { StatsDistribution } from "@interfaces/common.interface";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IInvitationFormData } from "@interfaces/invitation.interface";

import {
  useReconnectVendor,
  useGetVendorStats,
  useRemoveVendor,
  useGetVendors,
} from "../hooks";

export function useVendorsLogic(cuid: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { message } = useNotification();

  const [isAddVendorModalOpen, setIsAddVendorModalOpen] = useState(false);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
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

  const removeVendorMutation = useRemoveVendor(
    cuid,
    selectedVendor?.uid || ""
  );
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

  const handleMessageVendor = (vendor: FilteredUserTableData) => {
    console.log("Message vendor:", vendor);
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
      await reconnectVendorMutation.mutateAsync();
      setSelectedVendor(null);
    } catch (error) {
      console.error("Failed to reconnect vendor:", error);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedVendor) return;

    try {
      await removeVendorMutation.mutateAsync();
      setShowDeactivateModal(false);
      setSelectedVendor(null);
      setVendorWarnings([]);
    } catch (error) {
      console.error("Failed to remove vendor:", error);
      setShowDeactivateModal(false);
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
    setSelectedVendor(null);
    setVendorWarnings([]);
  };

  const handleAddNewVendor = () => {
    setIsAddVendorModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddVendorModalOpen(false);
  };

  const handleSubmitVendorInvite = async (
    data: Partial<IInvitationFormData>
  ) => {
    try {
      setIsSubmittingInvite(true);
      await invitationService.sendInvite(cuid, data);
      message.success("Vendor invitation sent successfully!");
      setIsAddVendorModalOpen(false);
      queryClient.invalidateQueries({
        queryKey: [`/vendors/${cuid}`, cuid],
      });
    } catch (error: any) {
      console.error("Failed to send vendor invitation:", error);
      message.error(
        error?.response?.data?.message ||
          "Failed to send vendor invitation. Please try again."
      );
    } finally {
      setIsSubmittingInvite(false);
    }
  };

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
    isAddVendorModalOpen,
    isSubmittingInvite,
    showDeactivateModal,
    vendorWarnings,
    selectedVendor,
    removeVendorMutation,
    handleEditVendor,
    handleViewVendorDetails,
    handleMessageVendor,
    handleDeactivateVendor,
    handleReconnectVendor,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleAddNewVendor,
    handleCloseModal,
    handleSubmitVendorInvite,
    handleSortDirectionChange,
    handlePageChange,
    handleServiceTypeFilter,
    handleSearch,
  };
}
