"use client";

import { useMemo, use } from "react";
import { usePaymentsList } from "@hooks/usePaymentsList";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import {
  useOwnerFacilityAccount,
  useOwnedUnitPicker,
} from "@hooks/useFacility";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";

interface OwnerDashboardLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

const OPEN_BILL_STATUSES = [
  PaymentRecordStatus.PENDING,
  PaymentRecordStatus.OVERDUE,
];

/** A unit owner's home: wallet balance, the next bill to pay, and recent wallet activity. */
export function useOwnerDashboardLogic({ params }: OwnerDashboardLogicParams) {
  const { cuid, uid } = use(params);
  const { hasFeature } = useEntitlements();
  const picker = useOwnedUnitPicker(cuid);
  const unit = picker.selectedUnit;
  const walletOn = hasFeature("facilityWallet") && !!unit?.facility.enabled;

  const { data: account, isLoading: isAccountLoading } =
    useOwnerFacilityAccount(cuid, picker.selectedPuid, 1, walletOn);

  // The API only returns the owner's own payments, whatever uid is passed
  const { payments, isLoadingPayments } = usePaymentsList(cuid, {
    tenantUid: uid,
    limit: 20,
  });
  const nextBill = useMemo(
    () =>
      payments
        .filter(
          (payment) =>
            payment.paymentType === PaymentRecordType.FACILITY_TOPUP &&
            OPEN_BILL_STATUSES.includes(payment.status)
        )
        // Bills without a due date go last instead of breaking the sort
        .sort((a, b) => dueTime(a.dueDate) - dueTime(b.dueDate))[0],
    [payments]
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
      picker.isLoading || isLoadingPayments || (walletOn && isAccountLoading),
  };
}

const dueTime = (dueDate?: string | null): number =>
  dueDate ? new Date(dueDate).getTime() : Infinity;
