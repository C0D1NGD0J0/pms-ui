"use client";

import { withVendorAccess } from "@hooks/permissionHOCs";

import { VendorPaymentDetailView } from "./view";
import { useVendorPaymentDetailLogic } from "./hook/useVendorPaymentDetailLogic";

interface PageProps {
  params: Promise<{ cuid: string; uid: string; pytuid: string }>;
}

function VendorPaymentDetailPage({ params }: PageProps) {
  const props = useVendorPaymentDetailLogic({ params });
  return <VendorPaymentDetailView {...props} />;
}

export default withVendorAccess(VendorPaymentDetailPage);
