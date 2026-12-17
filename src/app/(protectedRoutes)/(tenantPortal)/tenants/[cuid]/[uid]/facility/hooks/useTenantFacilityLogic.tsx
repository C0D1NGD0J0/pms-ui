"use client";

import { useState, use } from "react";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { FacilityWalletTarget } from "@interfaces/facility.interface";
import {
  useFacilityWalletSummary,
  useOwnedUnitPicker,
  useFacilityWallet,
} from "@hooks/useFacility";

interface TenantFacilityLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

/** Tenants see their lease's wallet; unit owners see the wallet of the unit they pick. */
export function useTenantFacilityLogic({ params }: TenantFacilityLogicParams) {
  const { cuid, uid } = use(params);
  const [page, setPage] = useState(1);
  const { isUnitOwner } = useUnifiedPermissions();
  const { walletOn } = useFacilityAccess();

  const { activeLease, isLoading: isLeaseLoading } = useTenantActiveLease(
    cuid,
    uid,
    !isUnitOwner
  );
  const unitPicker = useOwnedUnitPicker(cuid, isUnitOwner, () => setPage(1));
  const puid = unitPicker.selectedPuid;

  const hasWallet =
    walletOn &&
    (isUnitOwner ? !!unitPicker.selectedUnit?.facility.enabled : !!activeLease);
  const wallet: FacilityWalletTarget | null = isUnitOwner
    ? { puid }
    : activeLease
      ? { luid: activeLease.luid }
      : null;

  const { data: account, isLoading: isAccountLoading } = useFacilityWallet(
    cuid,
    wallet,
    { page, enabled: hasWallet }
  );
  const { data: summary } = useFacilityWalletSummary(
    cuid,
    wallet,
    hasWallet && !!account?.enabled
  );

  return {
    cuid,
    uid,
    page,
    setPage,
    account,
    summary,
    hasWallet,
    unitOptions: isUnitOwner ? unitPicker.unitOptions : [],
    selectedPuid: puid,
    changeUnit: unitPicker.selectUnit,
    isUnitOwner,
    isLoading:
      (isUnitOwner ? unitPicker.isLoading : isLeaseLoading) ||
      (hasWallet && isAccountLoading),
  };
}
