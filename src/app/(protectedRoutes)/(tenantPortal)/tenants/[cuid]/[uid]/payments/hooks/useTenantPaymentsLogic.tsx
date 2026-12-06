"use client";

import { TourId } from "@src/tours";
import { useEffect, use } from "react";
import { useTour } from "@hooks/useTour";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { leaseService } from "@services/lease";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { useCardPayment } from "@hooks/useCardPayment";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { usePaymentsList } from "@hooks/usePaymentsList";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LeaseStatusEnum } from "@interfaces/lease.interface";

import { useTenantPaymentMethod } from "./useTenantPaymentMethod";

interface TenantPaymentsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantPaymentsLogic({ params }: TenantPaymentsLogicParams) {
  const { cuid, uid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const isFormerTenant = user?.client?.isFormerTenant ?? false;
  const isPendingDeactivation = user?.client?.pendingDeactivation ?? false;
  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;
  const { openNotification, confirm } = useNotification();
  const tCard = useTranslations("tenantPortal.payments.savedCard");
  const { handleMutationError } = useErrorHandler();

  // Fallback handler: Stripe may redirect here with payment_success or
  // card_method_updated if a setup session URL targets the list page.
  useEffect(() => {
    const paymentSuccess = searchParams.get("payment_success");
    const cardUpdated = searchParams.get("card_method_updated");

    if (paymentSuccess === "true") {
      openNotification(
        "success",
        "Payment submitted",
        "Your payment is being processed. The status will update shortly."
      );
    }

    if (cardUpdated === "true") {
      openNotification(
        "success",
        "Card saved",
        "Your backup card has been saved successfully."
      );
    }

    if (paymentSuccess === "true" || cardUpdated === "true") {
      const clean = new URLSearchParams(searchParams.toString());
      clean.delete("payment_success");
      clean.delete("card_method_updated");
      const qs = clean.toString();
      router.replace(`/tenants/${cuid}/${uid}/payments${qs ? `?${qs}` : ""}`, {
        scroll: false,
      });
    }
  }, []);

  const { data: leaseData } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
      filter: { tenantId: uid },
    }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
    throwOnError: false,
  });
  const activeLease = leaseData?.items?.find(
    (l) => l.status === LeaseStatusEnum.ACTIVE
  );
  const hasActiveLease = !!activeLease;
  const gracePeriodDays = activeLease?.gracePeriodDays ?? 3;

  const {
    payments,
    stats,
    isLoading,
    statusFilter,
    handleStatusFilter,
    payingPytuid,
  } = usePaymentsList(cuid, { tenantUid: uid });

  const {
    paymentMethod,
    isLoading: isLoadingMethod,
    removePaymentMethod,
    isRemoving,
    updatePaymentMethod,
    setupCardPaymentMethod,
  } = useTenantPaymentMethod(cuid);

  const {
    confirmPayment,
    setConfirmPayment,
    isRedirecting,
    isPaying,
    handlePayNow,
    handleConfirmPay,
    handlePayWithCard,
  } = useCardPayment(cuid, uid);

  // Open confirm modal instead of paying directly
  const handlePay = (pytuid: string) => {
    const found = payments.find((p) => p.pytuid === pytuid) ?? null;
    if (found) handlePayNow(found);
  };

  const updateMethodMutation = useMutation({
    mutationFn: () => {
      const successUrl = `${window.location.href}?payment_method_updated=true`;
      const cancelUrl = window.location.href;
      return updatePaymentMethod(successUrl, cancelUrl);
    },
    onSuccess: (result) => {
      if (result.requiresSetup && result.url) {
        window.location.href = result.url;
      }
    },
    onError: (error) =>
      handleMutationError(error, "Failed to update payment method."),
  });

  const setupCardMutation = useMutation({
    mutationFn: () => {
      const successUrl = `${window.location.href}?card_method_updated=true`;
      const cancelUrl = window.location.href;
      return setupCardPaymentMethod(successUrl, cancelUrl);
    },
    onSuccess: (result) => {
      if (result.requiresSetup && result.url) {
        window.location.href = result.url;
      }
    },
    onError: (error) =>
      handleMutationError(error, "Failed to set up card payment method."),
  });

  const removeMethod = () =>
    removePaymentMethod(undefined, {
      onSuccess: () => {
        openNotification("success", "Removed", "Payment method removed.");
      },
      onError: (err: any) => {
        openNotification(
          "error",
          "Cannot remove",
          err?.response?.data?.message ||
            err?.message ||
            "Could not remove payment method."
        );
      },
    });

  const handleRemoveMethod = () => {
    // A Paystack saved card is the only way rent is charged automatically, so confirm first
    if (paymentMethod?.provider === "paystack") {
      confirm({
        title: tCard("removeTitle"),
        message: tCard("removeMessage"),
        confirmText: tCard("remove"),
        type: "warning",
        onConfirm: removeMethod,
      });
      return;
    }
    removeMethod();
  };

  useTour(TourId.TENANT_PAYMENTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    isLoading,
    payments,
    stats,
    statusFilter,
    handleStatusFilter,
    payingPytuid,
    handlePay,
    isFormerTenant,
    isPendingDeactivation,
    hasActiveLease,
    onlinePaymentsEnabled,
    // modal
    confirmPayment,
    setConfirmPayment,
    handleConfirmPay,
    handlePayWithCard: () =>
      confirmPayment
        ? handlePayWithCard(confirmPayment.pytuid)
        : Promise.resolve(),
    isRedirecting,
    isPaying,
    // payment method
    paymentMethod,
    isLoadingMethod,
    handleUpdateMethod: () => updateMethodMutation.mutate(),
    handleAddCard: () => setupCardMutation.mutate(),
    handleRemoveMethod,
    isRemoving,
    isUpdatingMethod:
      updateMethodMutation.isPending || setupCardMutation.isPending,
    pmName: user?.client?.clientDisplayName,
    gracePeriodDays,
  };
}
