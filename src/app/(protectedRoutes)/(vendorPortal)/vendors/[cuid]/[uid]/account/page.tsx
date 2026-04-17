"use client";

import { use } from "react";

import { VendorAccountView } from "./view";
import { useVendorAccountLogic } from "./hooks";

interface AccountPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorAccountPage({ params }: AccountPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorAccountLogic(cuid, uid);

  return <VendorAccountView {...logic} />;
}
