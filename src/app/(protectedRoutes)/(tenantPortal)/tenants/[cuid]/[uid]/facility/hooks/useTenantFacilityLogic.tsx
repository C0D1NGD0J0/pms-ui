"use client";

import { useState, use } from "react";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import {
  useLeaseFacilityAccount,
  useLeaseFacilitySummary,
} from "@hooks/useFacility";

interface TenantFacilityLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantFacilityLogic({ params }: TenantFacilityLogicParams) {
  const { cuid, uid } = use(params);
  const [page, setPage] = useState(1);

  // Same lease query as the tenant dashboard, so it's usually already cached
  const { data: leaseData, isLoading: isLeaseLoading } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
      filter: { tenantId: uid },
    }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
  });
  const activeLease = (leaseData?.items ?? []).find(
    (lease) => lease.status === LeaseStatusEnum.ACTIVE
  );
  const luid = activeLease?.luid ?? "";

  const { data: account, isLoading: isAccountLoading } =
    useLeaseFacilityAccount(cuid, luid, page);
  const { data: summary } = useLeaseFacilitySummary(
    cuid,
    luid,
    !!account?.enabled
  );

  return {
    cuid,
    uid,
    page,
    setPage,
    account,
    summary,
    hasActiveLease: !!activeLease,
    isLoading: isLeaseLoading || (!!luid && isAccountLoading),
  };
}
