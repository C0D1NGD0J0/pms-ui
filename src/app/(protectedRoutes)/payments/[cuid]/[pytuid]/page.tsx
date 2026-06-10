"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { PaymentDetailView } from "./view";
import { usePaymentDetailLogic } from "./hook";

interface PaymentDetailPageProps {
  params: Promise<{ cuid: string; pytuid: string }>;
}

function PaymentDetailPage({ params }: PaymentDetailPageProps) {
  const logic = usePaymentDetailLogic({ params });

  return <PaymentDetailView {...logic} />;
}

export default withClientAccess(PaymentDetailPage, { navKey: "payments" });
