"use client";

import { TenantPaymentDetailView } from "./view";
import { useTenantPaymentDetailLogic } from "./hook/useTenantPaymentDetailLogic";

interface PageProps {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

export default function TenantPaymentDetailPage({ params }: PageProps) {
  const props = useTenantPaymentDetailLogic({ params });
  return <TenantPaymentDetailView {...props} />;
}
