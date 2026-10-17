"use client";

import React from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useMaintenanceRequests } from "@hooks/useMaintenanceRequests";

interface ServiceRequestsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useServiceRequestsLogic({
  params,
}: ServiceRequestsLogicParams) {
  const { cuid } = React.use(params);
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const {
    requests,
    stats,
    isLoading,
    pagination,
    totalCount,
    handlePageChange,
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    handleStatusFilter,
    handlePriorityFilter,
    handleCategoryFilter,
    handleSearch,
    resetSearch,
  } = useMaintenanceRequests(cuid);

  const hasActiveFilters =
    !!statusFilter || !!priorityFilter || !!categoryFilter || !!searchQuery;

  const clearFilters = () => {
    handleStatusFilter("");
    handlePriorityFilter("");
    handleCategoryFilter("");
    resetSearch();
  };

  const handleNewRequest = () => {
    router.push(`/service_requests/${cuid}/new`);
  };

  useTour(TourId.SERVICE_REQUESTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    requests,
    stats,
    isLoading,
    pagination,
    totalCount,
    handlePageChange,
    permissions,
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    hasActiveFilters,
    handleStatusFilter,
    handlePriorityFilter,
    handleCategoryFilter,
    handleSearch,
    clearFilters,
    handleNewRequest,
  };
}
