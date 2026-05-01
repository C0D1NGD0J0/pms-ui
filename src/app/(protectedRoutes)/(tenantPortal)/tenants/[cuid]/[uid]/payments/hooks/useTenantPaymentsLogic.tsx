"use client";

import { useState, use } from "react";
import { useAuth } from "@store/auth.store";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import type { PaymentListItem } from "@interfaces/payment.interface";

import { useTenantPayments } from "./";
import { useTenantPaymentMethod } from "./useTenantPaymentMethod";

interface TenantPaymentsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantPaymentsLogic({ params }: TenantPaymentsLogicParams) {
  const { cuid, uid } = use(params);
  const { user } = useAuth();
  const isFormerTenant = user?.client?.isFormerTenant ?? false;
  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;
  const { openNotification } = useNotification();

  const [confirmPayment, setConfirmPayment] = useState<PaymentListItem | null>(
    null
  );
  const [isUpdatingMethod, setIsUpdatingMethod] = useState(false);

  const { data: leaseData } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
      filter: { tenantId: uid },
    }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { filter: { tenantId: uid } }),
  });
  const gracePeriodDays =
    leaseData?.items?.find((l) => l.status === LeaseStatusEnum.ACTIVE)
      ?.gracePeriodDays ?? 5;

  const {
    payments,
    stats,
    isLoading,
    statusFilter,
    handleStatusFilter,
    payCharge,
    payingPytuid,
  } = useTenantPayments(cuid);

  const {
    paymentMethod,
    isLoading: isLoadingMethod,
    removePaymentMethod,
    isRemoving,
    updatePaymentMethod,
  } = useTenantPaymentMethod(cuid);

  // Open confirm modal instead of paying directly
  const handlePay = (pytuid: string) => {
    const found = payments.find((p) => p.pytuid === pytuid) ?? null;
    setConfirmPayment(found);
  };

  const handleConfirmPay = async () => {
    if (!confirmPayment) return;
    const result = await payCharge(confirmPayment.pytuid);
    setConfirmPayment(null);
    if (result.success) {
      openNotification(
        "success",
        "Payment submitted",
        "Payment submitted for processing."
      );
    } else if (result.disabled) {
      openNotification(
        "error",
        "Payments disabled",
        "Online payments have been disabled by your property manager. Please contact them to arrange payment."
      );
    } else {
      openNotification(
        "error",
        "Payment failed",
        result.errorMessage || "Failed to process payment. Please try again."
      );
    }
  };

  const handleUpdateMethod = async () => {
    setIsUpdatingMethod(true);
    try {
      const successUrl = `${window.location.href}?payment_method_updated=true`;
      const cancelUrl = window.location.href;
      const result = await updatePaymentMethod(successUrl, cancelUrl);
      if (result.requiresSetup && result.url) {
        window.location.href = result.url;
      } else {
        setIsUpdatingMethod(false);
      }
    } catch {
      setIsUpdatingMethod(false);
      openNotification(
        "error",
        "Error",
        "Could not initiate payment method update. Please try again."
      );
    }
  };

  const handleRemoveMethod = () => {
    removePaymentMethod(undefined, {
      onSuccess: () => {
        openNotification("success", "Removed", "Payment method removed.");
      },
      onError: (err: any) => {
        openNotification(
          "error",
          "Cannot remove",
          err?.response?.data?.message ?? "Could not remove payment method."
        );
      },
    });
  };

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
    onlinePaymentsEnabled,
    // modal
    confirmPayment,
    setConfirmPayment,
    handleConfirmPay,
    // payment method
    paymentMethod,
    isLoadingMethod,
    handleUpdateMethod,
    handleRemoveMethod,
    isRemoving,
    isUpdatingMethod,
    pmName: user?.client?.clientDisplayName,
    gracePeriodDays,
  };
}
