"use client";

import { use } from "react";
import { useAuth } from "@store/auth.store";
import { useNotification } from "@hooks/useNotification";

import { useTenantPayments } from "./";

interface TenantPaymentsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantPaymentsLogic({ params }: TenantPaymentsLogicParams) {
  const { cuid } = use(params);
  const { user } = useAuth();
  const isFormerTenant = user?.client?.isFormerTenant ?? false;
  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;
  const { openNotification } = useNotification();

  const {
    payments,
    stats,
    isLoading,
    statusFilter,
    handleStatusFilter,
    payCharge,
    payingPytuid,
  } = useTenantPayments(cuid);

  const handlePay = async (pytuid: string) => {
    const result = await payCharge(pytuid);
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
        "Failed to process payment. Please try again."
      );
    }
  };

  return {
    isLoading,
    payments,
    stats,
    statusFilter,
    handleStatusFilter,
    payingPytuid,
    handlePay,
    isFormerTenant,
    onlinePaymentsEnabled,
  };
}
