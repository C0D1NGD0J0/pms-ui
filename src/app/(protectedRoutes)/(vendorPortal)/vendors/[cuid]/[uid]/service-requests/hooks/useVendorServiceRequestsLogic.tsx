"use client";

import { useState } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import type { RawMRListItem } from "@services/maintenance";
import type {
  MaintenanceListItem,
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

import { useVendorServiceRequests } from "../hooks/useVendorServiceRequests";

export type VendorListItem = MaintenanceListItem & { scheduledDate?: string };

export const toListItem = (r: RawMRListItem): VendorListItem => ({
  mruid: r.mruid,
  title: r.title,
  category: r.category as MRCategory,
  priority: r.priority as MRPriority,
  status: r.status as MRStatus,
  vendorName:
    r.vendorId && typeof r.vendorId === "object"
      ? `${r.vendorId.firstName ?? ""} ${r.vendorId.lastName ?? ""}`.trim() ||
        null
      : null,
  propertyAddress:
    r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
  scheduledDate: r.scheduledDate,
  createdAt: r.createdAt,
});

export function useVendorServiceRequestsLogic(cuid: string, uid: string) {
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data,
    isLoading: isLoadingRaw,
    isFetching,
  } = useVendorServiceRequests(cuid, statusFilter || undefined);

  const allItems = (data?.data?.items ?? []).map(toListItem);

  const requests = searchQuery
    ? allItems.filter((r) => {
        const q = searchQuery.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) || r.mruid.toLowerCase().includes(q)
        );
      })
    : allItems;

  const stats = {
    assigned: allItems.filter((r) => r.status === "assigned").length,
    inProgress: allItems.filter((r) => r.status === "in_progress").length,
    invoicePending: allItems.filter((r) => r.status === "awaiting_invoice")
      .length,
    completed: allItems.filter((r) => r.status === "completed").length,
  };

  const hasActiveFilters = !!statusFilter || !!searchQuery;

  const clearFilters = () => {
    setStatusFilter("");
    setSearchQuery("");
  };

  useTour(TourId.VENDOR_SERVICE_REQUESTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    isLoading: isLoadingRaw || (isFetching && allItems.length === 0),
    requests,
    stats,
    statusFilter,
    searchQuery,
    hasActiveFilters,
    setStatusFilter,
    setSearchQuery,
    clearFilters,
  };
}
