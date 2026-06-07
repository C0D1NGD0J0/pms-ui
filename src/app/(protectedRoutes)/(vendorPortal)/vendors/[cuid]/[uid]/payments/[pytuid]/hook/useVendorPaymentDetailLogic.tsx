"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useViewTransitionRouter } from "@hooks/index";
import { PaymentRecord } from "@interfaces/payment.interface";

interface VendorPaymentDetailLogicParams {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

export function useVendorPaymentDetailLogic({
  params,
}: VendorPaymentDetailLogicParams) {
  const { cuid, uid, pytuid } = use(params);
  const router = useViewTransitionRouter();

  const { data: payment, isLoading } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentByPytuid(cuid, pytuid),
    queryFn: async () => {
      const result = await paymentService.getPaymentByUid(cuid, pytuid);
      return result.data as PaymentRecord;
    },
    enabled: !!cuid && !!pytuid,
    throwOnError: false,
  });

  const handleBack = () => router.push(`/vendors/${cuid}/${uid}/payments`);

  return {
    payment,
    isLoading,
    handleBack,
    cuid,
    uid,
  };
}
