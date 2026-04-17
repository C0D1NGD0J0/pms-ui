"use client";

import { useGetVendorTeamMembers } from "@users/vendors/hooks";

export function useVendorTeamMembersLogic(cuid: string, uid: string) {

  const { teamMembers, totalCount, pagination, isLoading, handlePageChange } =
    useGetVendorTeamMembers(cuid, uid);

  return {
    teamMembers,
    totalCount,
    pagination,
    isLoading,
    handlePageChange,
  };
}
