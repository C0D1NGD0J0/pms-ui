"use client";

import React, { use } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { useMaintenanceRequests } from "@hooks/useMaintenanceRequests";

interface TenantServiceRequestsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantServiceRequestsLogic({
  params,
}: TenantServiceRequestsLogicParams) {
  const { cuid, uid } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const isFormerTenant = user?.client?.isFormerTenant ?? false;
  const isPendingDeactivation = user?.client?.pendingDeactivation ?? false;
  const maintenanceEnabled =
    user?.client?.tenantFeatures?.maintenanceRequests ?? true;

  const {
    requests,
    stats,
    isLoading,
    isLeaseCheckLoading,
    hasActiveLease,
    statusFilter,
    searchQuery,
    handleStatusFilter,
    handleSearch,
  } = useMaintenanceRequests(cuid, {
    tenantId: uid,
    isUnitOwner: user?.client?.role === "owner",
  });

  const hasActiveFilters = !!statusFilter || !!searchQuery;

  const handleNewRequest = () =>
    router.push(`/tenants/${cuid}/${uid}/service-requests/new`);

  const handleClearFilters = () => {
    handleStatusFilter("");
    handleSearch({
      target: { value: "" },
    } as React.ChangeEvent<HTMLInputElement>);
  };

  useTour(TourId.TENANT_SERVICE_REQUESTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    requests,
    stats,
    isLoading,
    isLeaseCheckLoading,
    hasActiveLease,
    statusFilter,
    searchQuery,
    hasActiveFilters,
    handleStatusFilter,
    handleSearch,
    handleNewRequest,
    handleClearFilters,
    isFormerTenant,
    isPendingDeactivation,
    maintenanceEnabled,
  };
}
