"use client";

import { useState } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import {
  useToggleTeamMemberStatus,
  useGetVendorTeamMembers,
  useUpdateTeamMember,
} from "@users/vendors/hooks";

export interface VendorUserData {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: string;
  status: "active" | "inactive";
  joinedDate: string;
  avatar?: string;
  lastLogin?: string;
  isActive: boolean;
  isTeamMember: boolean;
}

export function useVendorTeamMembersLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const [searchValue, setSearchValue] = useState("");
  const [editingMember, setEditingMember] = useState<VendorUserData | null>(
    null
  );
  const [togglingMember, setTogglingMember] = useState<VendorUserData | null>(
    null
  );

  const {
    teamMembers,
    totalCount,
    pagination,
    sortOptions,
    handlePageChange,
    handleSortByChange,
    handleSortDirectionChange,
    isLoading,
  } = useGetVendorTeamMembers(cuid, vuid);

  const updateMutation = useUpdateTeamMember(cuid, vuid);
  const toggleStatusMutation = useToggleTeamMemberStatus(cuid, vuid);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
  };

  const handleEditUser = (record: VendorUserData) => {
    setEditingMember(record);
  };

  const handleSaveEdit = (data: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  }) => {
    if (!editingMember) return;
    updateMutation.mutate(
      { uid: editingMember.uid, data },
      {
        onSuccess: () => {
          setEditingMember(null);
          openNotification(
            "success",
            "Member Updated",
            "Team member details have been updated."
          );
        },
        onError: (error: any) => {
          openNotification(
            "error",
            "Update Failed",
            getApiErrorMessage(error, "Failed to update team member.")
          );
        },
      }
    );
  };

  const handleRequestToggle = (record: VendorUserData) => {
    setTogglingMember(record);
  };

  const handleConfirmToggle = () => {
    if (!togglingMember) return;
    toggleStatusMutation.mutate(
      { uid: togglingMember.uid, isActive: !togglingMember.isActive },
      { onSuccess: () => setTogglingMember(null) }
    );
  };

  useTour(TourId.VENDOR_TEAM_MEMBERS, { waitForSelector: ".page-header" });

  return {
    teamMembers,
    totalCount,
    pagination,
    sortOptions,
    isLoading,
    isPrimaryVendor,
    searchValue,
    editingMember,
    isUpdating: updateMutation.isPending,
    isToggling: toggleStatusMutation.isPending,
    togglingMember,
    setTogglingMember,
    handlePageChange,
    handleSortByChange,
    handleSortDirectionChange,
    handleSearchChange,
    handleEditUser,
    handleSaveEdit,
    handleRequestToggle,
    handleConfirmToggle,
    setEditingMember,
  };
}
