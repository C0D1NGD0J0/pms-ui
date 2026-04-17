"use client";

import { use } from "react";
import { useRouter } from "next/navigation";

export interface PaymentRefreshLogic {
  cuid: string;
  handleReturnToSettings: () => void;
}

export function usePaymentRefreshLogic(
  params: Promise<{ cuid: string }>
): PaymentRefreshLogic {
  const router = useRouter();
  const { cuid } = use(params);

  const handleReturnToSettings = () => {
    router.push(`/client/${cuid}/account_settings`);
  };

  return { cuid, handleReturnToSettings };
}
