"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorAccountView } from "./view";
import { useVendorAccountLogic } from "./hooks";

interface AccountPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorAccountPage({ params }: AccountPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorAccountLogic(cuid, uid);

  return <VendorAccountView {...logic} />;
}

export default withVendorAccess(VendorAccountPage);
