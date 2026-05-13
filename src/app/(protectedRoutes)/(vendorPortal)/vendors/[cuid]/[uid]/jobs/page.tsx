"use client";

import { use } from "react";

import { VendorJobsView } from "./view";

interface VendorJobsPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function VendorJobsPage({ params }: VendorJobsPageProps) {
  const { cuid, uid } = use(params);
  return <VendorJobsView cuid={cuid} uid={uid} />;
}
