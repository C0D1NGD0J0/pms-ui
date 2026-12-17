"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo, use } from "react";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
import { LeaseStatusEnum, LeaseTypeEnum } from "@interfaces/lease.interface";

export { LEASE_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";

export const STATUS_OPTIONS = [
  { value: LeaseStatusEnum.ACTIVE, label: "Active" },
  { value: LeaseStatusEnum.PENDING_SIGNATURE, label: "Pending Signature" },
  { value: LeaseStatusEnum.EXPIRED, label: "Expired" },
  { value: LeaseStatusEnum.TERMINATED, label: "Terminated" },
  { value: LeaseStatusEnum.CANCELLED, label: "Cancelled" },
  { value: LeaseStatusEnum.DRAFT, label: "Draft" },
];

export const formatLeaseType = (type: LeaseTypeEnum) =>
  type === LeaseTypeEnum.MONTH_TO_MONTH ? "Month-to-Month" : "Fixed Term";

interface TenantLeaseLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantLeaseLogic({ params }: TenantLeaseLogicParams) {
  const { cuid, uid } = use(params);

  const [statusFilter, setStatusFilter] = useState("");

  const { leases, activeLease, isLoading } = useTenantActiveLease(cuid, uid);

  const filteredLeases = useMemo(() => {
    if (!statusFilter) return leases;
    return leases.filter((l) => l.status === statusFilter);
  }, [leases, statusFilter]);

  const stats = {
    active: leases.filter((l) => l.status === LeaseStatusEnum.ACTIVE).length,
    history: leases.filter((l) => l.status !== LeaseStatusEnum.ACTIVE).length,
  };

  const hasActiveFilter = !!statusFilter;

  useTour(TourId.TENANT_LEASE, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    isLoading,
    leases,
    activeLease,
    filteredLeases,
    stats,
    statusFilter,
    hasActiveFilter,
    setStatusFilter,
  };
}
