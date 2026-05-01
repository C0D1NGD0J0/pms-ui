"use client";

import { use } from "react";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import type { PaymentListItem } from "@interfaces/payment.interface";
import {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseDetailData,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

export { LEASE_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";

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

  const lease =
    (data as { lease?: LeaseDetailData } | undefined)?.lease ?? null;
  const property =
    (data as { property?: LeasePropertyDetail } | undefined)?.property ?? null;
  const unit =
    (data as { unit?: LeaseUnitDetails } | undefined)?.unit ?? undefined;
  const financialSummary =
    (data as { financialSummary?: LeaseFinancialSummary } | undefined)
      ?.financialSummary ?? null;

  const { data: paymentsData } = useQuery({
    queryKey: ["lease-payments", cuid, luid],
    queryFn: () => paymentService.listPayments(cuid, { luid, limit: 50 }),
    enabled: !!cuid && !!luid && !!lease,
    throwOnError: false,
  });
  const leasePayments: PaymentListItem[] = paymentsData?.data?.items ?? [];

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
    leasePayments,
  };
}
