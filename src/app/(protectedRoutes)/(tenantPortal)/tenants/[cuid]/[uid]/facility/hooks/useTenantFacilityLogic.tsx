"use client";

import { useState, use } from "react";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  useOwnerFacilityAccount,
  useOwnerFacilitySummary,
  useLeaseFacilityAccount,
  useLeaseFacilitySummary,
  useOwnedUnitPicker,
} from "@hooks/useFacility";

interface TenantFacilityLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

/** Tenants see their lease's wallet; unit owners see the wallet of the unit they pick. */
export function useTenantFacilityLogic({ params }: TenantFacilityLogicParams) {
  const { cuid, uid } = use(params);
  const [page, setPage] = useState(1);
  const { isUnitOwner } = useUnifiedPermissions();

  // Same lease query as the tenant dashboard, so it's usually already cached
  const { data: leaseData, isLoading: isLeaseLoading } = useQuery({
    enabled: !!cuid && !!uid && !isUnitOwner,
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

  const unitPicker = useOwnedUnitPicker(cuid, isUnitOwner);
  const puid = unitPicker.selectedPuid;
  const ownerHasWallet = !!unitPicker.selectedUnit?.facility.enabled;

  const leaseAccount = useLeaseFacilityAccount(cuid, luid, page, !isUnitOwner);
  const ownerAccount = useOwnerFacilityAccount(
    cuid,
    puid,
    page,
    isUnitOwner && ownerHasWallet
  );
  const account = isUnitOwner ? ownerAccount.data : leaseAccount.data;

  const leaseSummary = useLeaseFacilitySummary(
    cuid,
    luid,
    !isUnitOwner && !!account?.enabled
  );
  const ownerSummary = useOwnerFacilitySummary(
    cuid,
    puid,
    isUnitOwner && !!account?.enabled
  );

  const changeUnit = (nextPuid: string) => {
    unitPicker.setSelectedPuid(nextPuid);
    setPage(1);
  };

  return {
    cuid,
    uid,
    page,
    setPage,
    account,
    summary: isUnitOwner ? ownerSummary.data : leaseSummary.data,
    hasWallet: isUnitOwner ? ownerHasWallet : !!activeLease,
    unitOptions: isUnitOwner ? unitPicker.unitOptions : [],
    selectedPuid: puid,
    changeUnit,
    isUnitOwner,
    isLoading: isUnitOwner
      ? unitPicker.isLoading || (ownerHasWallet && ownerAccount.isLoading)
      : isLeaseLoading || (!!luid && leaseAccount.isLoading),
  };
}
