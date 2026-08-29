"use client";

import { use } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import {
  IInspectionListItem,
  InspectionStatus,
  InspectionType,
} from "@interfaces/inspection.interface";

import { useGetTenantInspections } from "./useGetTenantInspections";

interface TenantInspectionListLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export interface InspectionAction {
  label: string;
  variant: string;
}

export function getActionForInspection(
  inspection: IInspectionListItem
): InspectionAction {
  if (
    inspection.type === InspectionType.MOVE_IN &&
    inspection.status === InspectionStatus.SCHEDULED
  ) {
    return { label: "Start Inspection", variant: "primary" };
  }

  if (
    inspection.type === InspectionType.MOVE_OUT &&
    inspection.status === InspectionStatus.SUBMITTED
  ) {
    return { label: "Review & Respond", variant: "warning" };
  }

  return { label: "View", variant: "outline" };
}

export function useTenantInspectionListLogic({
  params,
}: TenantInspectionListLogicParams) {
  const { cuid, uid } = use(params);
  const router = useRouter();

  const {
    inspections,
    totalCount,
    isLoading,
    pagination,
    handlePageChange,
    handleSearch,
    filters,
  } = useGetTenantInspections(cuid);

  const searchQuery = (filters?.searchTerm as string) || "";

  const handleRowClick = (record: IInspectionListItem) => {
    router.push(`/tenants/${cuid}/${uid}/inspections/${record.iuid}`);
  };

  useTour(TourId.TENANT_INSPECTIONS, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    inspections,
    totalCount,
    isLoading,
    pagination,
    searchQuery,
    handlePageChange,
    handleSearch,
    handleRowClick,
  };
}
