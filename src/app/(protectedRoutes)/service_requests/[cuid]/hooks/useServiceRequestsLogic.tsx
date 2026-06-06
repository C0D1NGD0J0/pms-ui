"use client";

import React from "react";
import { useViewTransitionRouter } from "@hooks/index";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useMaintenanceRequests } from "@hooks/useMaintenanceRequests";

interface ServiceRequestsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useServiceRequestsLogic({
  params,
}: ServiceRequestsLogicParams) {
  const { cuid } = React.use(params);
  const router = useViewTransitionRouter();
  const permissions = useUnifiedPermissions();

  const {
    requests,
    stats,
    isLoading,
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

  return {
    cuid,
    requests,
    stats,
    isLoading,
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
