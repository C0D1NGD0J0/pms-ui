"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useEffect, useState } from "react";
import { useAuth } from "@store/auth.store";
import { formatCurrency } from "@utils/currencyMapper";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";

import { useVendorEarnings } from "./useVendorEarnings";
import { useVendorPayoutActions } from "../../dashboard/hooks/useVendorPayoutActions";

export interface EarningRow {
  invuid: string;
  pytuid?: string | null;
  mruid: string;
  title: string;
  amountInCents: number;
  currency: string;
  status: string;
  paidAt?: string;
  createdAt: string;
}

export const EARNING_STATUS_BADGE: Record<string, string> = {
  paid: "success",
  pending: "warning",
  failed: "danger",
  cancelled: "inactive",
};

export function useVendorPaymentsLogic(cuid: string, uid: string) {
  const router = useRouter();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const { refreshUser } = useCurrentUser();
  const { openNotification } = useNotification();

  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const payoutConfiguredParam = searchParams.get("payoutConfigured") === "1";

  const [justConfigured, setJustConfigured] = useState(false);
  const showPayoutSetup =
    isPrimaryVendor &&
    !user?.vendorInfo?.payoutAccount?.isSetup &&
    !justConfigured;

  const [showSetupModal, setShowSetupModal] = useState(false);

  const {
    data: earningsData,
    isLoading: earningsLoading,
    isFetching: earningsFetching,
  } = useVendorEarnings(cuid);

  const { initiateOnboarding, isInitiating, isBankTransfer } =
    useVendorPayoutActions({
      cuid,
      vuid,
      uid,
    });

  // Runs once on mount: refresh auth state and handle the post-onboarding
  // redirect back from Stripe. Empty deps is intentional — payoutConfiguredParam
  // is read from the URL at mount time only; router.replace immediately strips
  // the param so a subsequent render won't re-fire.
  useEffect(() => {
    refreshUser();
    if (payoutConfiguredParam) {
      setJustConfigured(true);
      openNotification(
        "success",
        "Payout account ready",
        "Your account is verified and you can now receive payments."
      );
      router.replace(`/vendors/${cuid}/${uid}/payments`);
    }
  }, []);

  const earningItems: EarningRow[] = earningsData?.data?.items ?? [];
  const earningsIsLoading =
    earningsLoading || (earningsFetching && earningItems.length === 0);

  const stats = earningsData?.data?.stats ?? {
    currency: "USD",
    totalPaidInCents: 0,
    pendingPayoutInCents: 0,
    completedJobs: 0,
    expectedEarningsInCents: 0,
  };

  useTour(TourId.VENDOR_PAYMENTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    isPrimaryVendor,
    earningsIsLoading,
    earningItems,
    // The account's currency (naira for Nigerian accounts), not a "$" default
    totalPaidDisplay: formatCurrency(stats.totalPaidInCents, stats.currency),
    pendingPayoutDisplay: formatCurrency(
      stats.pendingPayoutInCents,
      stats.currency
    ),
    expectedEarningsDisplay: formatCurrency(
      stats.expectedEarningsInCents,
      stats.currency
    ),
    showPayoutSetup,
    showSetupModal,
    setShowSetupModal,
    initiateOnboarding,
    isInitiating,
    isBankTransfer,
  };
}
