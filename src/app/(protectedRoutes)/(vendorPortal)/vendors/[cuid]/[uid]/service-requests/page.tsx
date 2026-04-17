"use client";

import { use } from "react";

import { VendorServiceRequestsView } from "./view";
import { useVendorServiceRequestsLogic } from "./hooks";

interface VendorServiceRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorServiceRequestsPage({
  params,
}: VendorServiceRequestsPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorServiceRequestsLogic(cuid, uid);

  return <VendorServiceRequestsView {...logic} />;
}
