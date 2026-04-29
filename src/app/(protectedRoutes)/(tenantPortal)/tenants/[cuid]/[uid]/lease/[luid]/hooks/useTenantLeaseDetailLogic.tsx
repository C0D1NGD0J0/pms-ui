"use client";

import { use } from "react";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseStatusEnum,
  LeaseDetailData,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

export const STATUS_BADGE_MAP: Record<
  LeaseStatusEnum,
  {
    status:
      | "active"
      | "inactive"
      | "warning"
      | "in-progress"
      | "completed"
      | "error";
    label: string;
  }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: {
    status: "warning",
    label: "Pending Signature",
  },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.DRAFT_RENEWAL]: {
    status: "in-progress",
    label: "Draft Renewal",
  },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
};

export const formatLeaseType = (type: LeaseTypeEnum) =>
  type === LeaseTypeEnum.MONTH_TO_MONTH ? "Month-to-Month" : "Fixed Term";

interface TenantLeaseDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; luid: string }>;
}

export function useTenantLeaseDetailLogic({
  params,
}: TenantLeaseDetailLogicParams) {
  const { cuid, uid, luid } = use(params);

  const { data, isLoading, isError } = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
    queryFn: () =>
      leaseService.getLeaseByLuid(cuid, luid, {
        meta: { includeFormattedData: true },
      }),
  });

  const lease = (data as { lease?: LeaseDetailData } | undefined)?.lease ?? null;
  const property =
    (data as { property?: LeasePropertyDetail } | undefined)?.property ?? null;
  const unit =
    (data as { unit?: LeaseUnitDetails } | undefined)?.unit ?? undefined;
  const financialSummary =
    (data as { financialSummary?: LeaseFinancialSummary } | undefined)?.financialSummary ?? null;

  return {
    cuid,
    uid,
    luid,
    isLoading,
    isError,
    lease,
    property,
    unit,
    financialSummary,
  };
}
