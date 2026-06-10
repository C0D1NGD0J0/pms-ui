"use client";

import { use } from "react";
import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorAccountEditView } from "./view";
import { useVendorAccountEditLogic } from "../hooks";

interface EditPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function VendorProfileEditPage({ params }: EditPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorAccountEditLogic(cuid, uid);

  return <VendorAccountEditView {...logic} />;
}

export default withVendorAccess(VendorProfileEditPage);
