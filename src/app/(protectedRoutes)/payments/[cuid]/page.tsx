"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { PaymentsView } from "./view";
import { usePaymentsLogic } from "./hook";

interface PaymentsPageProps {
  params: Promise<{ cuid: string }>;
}

function PaymentsPage({ params }: PaymentsPageProps) {
  const logic = usePaymentsLogic({ params });

  return <PaymentsView {...logic} />;
}

export default withClientAccess(PaymentsPage);
