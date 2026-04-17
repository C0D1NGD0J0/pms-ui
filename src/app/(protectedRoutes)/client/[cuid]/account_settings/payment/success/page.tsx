"use client";

import { withClientAccess } from "@hooks/permissionHOCs";

import { PaymentSuccessView } from "./view";
import { usePaymentSuccessLogic } from "./hook";

function StripeOnboardingSuccess({
  params,
}: {
  params: Promise<{ cuid: string }>;
}) {
  const logic = usePaymentSuccessLogic(params);

  return <PaymentSuccessView {...logic} />;
}

export default withClientAccess(StripeOnboardingSuccess);
