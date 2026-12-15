"use client";

import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantPaymentDetailView } from "./view";
import { useTenantPaymentDetailLogic } from "./hook/useTenantPaymentDetailLogic";

interface PageProps {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

function TenantPaymentDetailPage({ params }: PageProps) {
  const props = useTenantPaymentDetailLogic({ params });
  return <TenantPaymentDetailView {...props} />;
}

export default withTenantAccess(TenantPaymentDetailPage, { allowOwner: true });
