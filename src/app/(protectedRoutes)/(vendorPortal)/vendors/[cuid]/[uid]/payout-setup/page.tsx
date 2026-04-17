"use client";

import { use } from "react";

import { VendorPayoutSetupView } from "./view";
import { useVendorPayoutSetupLogic } from "./hooks";

interface PayoutSetupPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function PayoutSetupPage({ params }: PayoutSetupPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorPayoutSetupLogic(cuid, uid);

  return <VendorPayoutSetupView {...logic} />;
}
