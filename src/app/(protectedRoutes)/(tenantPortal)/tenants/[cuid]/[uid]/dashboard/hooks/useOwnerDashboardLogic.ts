"use client";

import { useCallback, use } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { PaymentRecordType } from "@interfaces/payment.interface";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import {
  useOwnerFacilityAccount,
  useOwnedUnitPicker,
} from "@hooks/useFacility";

interface OwnerDashboardLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

/** A unit owner's home: wallet balance, the next bill to pay, and recent wallet activity. */
export function useOwnerDashboardLogic({ params }: OwnerDashboardLogicParams) {
  const { cuid, uid } = use(params);
  const queryClient = useQueryClient();
  const { hasFeature } = useEntitlements();
  const picker = useOwnedUnitPicker(cuid);
  const unit = picker.selectedUnit;
  const walletOn = hasFeature("facilityWallet") && !!unit?.facility.enabled;

  const { data: account, isLoading: isAccountLoading } =
    useOwnerFacilityAccount(cuid, picker.selectedPuid, 1, walletOn);

  // The API only returns the owner's own payments, whatever uid is passed; oldest due first
  const nextBillFilters = {
    tenantUid: uid,
    status: "pending,overdue",
    paymentType: PaymentRecordType.FACILITY_TOPUP,
    limit: 1,
    sortDirection: "asc" as const,
  };
  const { data: nextBillData, isLoading: isLoadingNextBill } = useQuery({
    enabled: !!cuid,
    queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, nextBillFilters),
    queryFn: () => paymentService.listPayments(cuid, nextBillFilters),
    // Bills change as the owner pays them, so never trust a cached "nothing due"
    refetchOnMount: true,
  });
  const nextBill = nextBillData?.data?.items?.[0];

  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
    }, [queryClient, cuid])
  );

  return {
    cuid,
    uid,
    unit,
    account: walletOn ? account : undefined,
    recentEntries: (walletOn ? account?.entries : undefined)?.slice(0, 5) ?? [],
    nextBill,
    unitOptions: picker.unitOptions,
    selectedPuid: picker.selectedPuid,
    changeUnit: picker.selectUnit,
    isLoading:
      picker.isLoading || isLoadingNextBill || (walletOn && isAccountLoading),
  };
}
