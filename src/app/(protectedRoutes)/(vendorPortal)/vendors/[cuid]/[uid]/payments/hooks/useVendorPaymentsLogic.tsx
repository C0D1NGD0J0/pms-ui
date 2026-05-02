"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useSearchParams } from "next/navigation";
import { useGetVendor } from "@users/vendors/hooks";
import { formatCurrency } from "@utils/currencyMapper";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useNotification } from "@hooks/useNotification";
import type { RawMRListItem } from "@services/maintenance";

import { useVendorInvoices } from "../hooks/useVendorInvoices";
import { useVendorPayoutActions } from "../../dashboard/hooks/useVendorPayoutActions";

export interface InvoiceRow {
  mruid: string;
  title: string;
  propertyAddress: string;
  invoiceStatus: string;
  vendorPayoutStatus: "pending" | "paid";
  totalAmountInCents: number;
  submittedAt?: string;
}

export const INVOICE_STATUS_BADGE: Record<string, string> = {
  paid: "success",
  approved: "primary",
  pending: "warning",
  rejected: "danger",
};

export const toInvoiceRow = (r: RawMRListItem): InvoiceRow => ({
  mruid: r.mruid,
  title: r.title,
  propertyAddress:
    r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
  invoiceStatus: r.invoice?.status ?? "pending",
  vendorPayoutStatus: r.invoice?.vendorPayoutStatus ?? "pending",
  totalAmountInCents: r.invoice?.totalAmountInCents ?? 0,
  submittedAt: r.invoice?.submittedAt,
});

export function useVendorPaymentsLogic(cuid: string, uid: string) {
  const router = useRouter();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const { refreshUser } = useCurrentUser();
  const { openNotification } = useNotification();

  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const payoutConfiguredParam = searchParams.get("payoutConfigured") === "1";

  // hides button if user just completed setup (param present) or already set up
  const [justConfigured, setJustConfigured] = useState(false);
  const showPayoutSetup =
    isPrimaryVendor &&
    !user?.vendorInfo?.payoutAccount?.isSetup &&
    !justConfigured;

  const [showSetupModal, setShowSetupModal] = useState(false);

  const { vendor, isLoading: vendorLoading } = useGetVendor(cuid, uid);
  const {
    data: mrData,
    isLoading: mrLoadingRaw,
    isFetching: mrFetching,
  } = useVendorInvoices(cuid);
  const { initiateOnboarding, isInitiating } = useVendorPayoutActions({
    cuid,
    vuid,
    uid,
  });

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

  const invoiceItems = (mrData?.data?.items ?? [])
    .filter((r) => !!r.invoice)
    .map(toInvoiceRow);

  const mrLoading = mrLoadingRaw || (mrFetching && invoiceItems.length === 0);

  const totalPaid = invoiceItems
    .filter(
      (r) => r.invoiceStatus === "approved" && r.vendorPayoutStatus === "paid"
    )
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const pendingPayout = invoiceItems
    .filter(
      (r) => r.invoiceStatus === "approved" && r.vendorPayoutStatus !== "paid"
    )
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const completedJobs = vendor?.vendorInfo?.stats?.completedJobs ?? 0;

  return {
    vendorLoading,
    mrLoading,
    invoiceItems,
    totalPaidDisplay: formatCurrency(totalPaid),
    pendingPayoutDisplay: formatCurrency(pendingPayout),
    completedJobs,
    showPayoutSetup,
    showSetupModal,
    setShowSetupModal,
    initiateOnboarding,
    isInitiating,
  };
}
