"use client";

import { useState, use } from "react";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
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

  const { activeLease, isLoading: isLeaseLoading } = useTenantActiveLease(
    cuid,
    uid,
    !isUnitOwner
  );
  const luid = activeLease?.luid ?? "";

  const unitPicker = useOwnedUnitPicker(cuid, isUnitOwner, () => setPage(1));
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
    changeUnit: unitPicker.selectUnit,
    isUnitOwner,
    isLoading: isUnitOwner
      ? unitPicker.isLoading || (ownerHasWallet && ownerAccount.isLoading)
      : isLeaseLoading || (!!luid && leaseAccount.isLoading),
  };
}
