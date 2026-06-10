"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorPaymentsView } from "./view";
import { useVendorPaymentsLogic } from "./hooks";

interface VendorPaymentsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorPaymentsPage({ params }: VendorPaymentsPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorPaymentsLogic(cuid, uid);

  return <VendorPaymentsView {...logic} />;
}

export default withVendorAccess(VendorPaymentsPage);
