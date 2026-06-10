"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorServiceRequestsView } from "./view";
import { useVendorServiceRequestsLogic } from "./hooks";

interface VendorServiceRequestsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorServiceRequestsPage({ params }: VendorServiceRequestsPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorServiceRequestsLogic(cuid, uid);

  return <VendorServiceRequestsView {...logic} />;
}

export default withVendorAccess(VendorServiceRequestsPage, true);
