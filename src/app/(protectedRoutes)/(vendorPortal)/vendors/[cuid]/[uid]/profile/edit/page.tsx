"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorProfileEditView } from "./view";
import { useVendorProfileEditLogic } from "./hooks/useVendorProfileEditLogic";

interface VendorProfileEditPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorProfileEditPage({ params }: VendorProfileEditPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorProfileEditLogic(cuid, uid);

  return <VendorProfileEditView {...logic} />;
}

export default withVendorAccess(VendorProfileEditPage);
