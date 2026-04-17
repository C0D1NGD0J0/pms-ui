"use client";

import { use } from "react";

import { VendorAccountEditView } from "./view";
import { useVendorAccountEditLogic } from "../hooks";

interface EditPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorProfileEditPage({ params }: EditPageProps) {
  const { cuid, uid } = use(params);
  const logic = useVendorAccountEditLogic(cuid, uid);

  return <VendorAccountEditView {...logic} />;
}
