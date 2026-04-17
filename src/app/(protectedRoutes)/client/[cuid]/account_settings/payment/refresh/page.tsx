"use client";

import { withClientAccess } from "@hooks/permissionHOCs";

import { PaymentRefreshView } from "./view";
import { usePaymentRefreshLogic } from "./hook";

function StripeOnboardingRefresh({
  params,
}: {
  params: Promise<{ cuid: string }>;
}) {
  const logic = usePaymentRefreshLogic(params);

  return <PaymentRefreshView {...logic} />;
}

export default withClientAccess(StripeOnboardingRefresh);
