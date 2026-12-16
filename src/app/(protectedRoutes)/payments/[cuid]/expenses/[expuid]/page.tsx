"use client";

import React from "react";
import { withFeature } from "@src/hocs/withFeature";
import { withClientAccess } from "@hooks/permissionHOCs";

import { ExpenseDetailView } from "./view";
import { useExpenseDetailLogic } from "./hook";

interface ExpenseDetailPageProps {
  params: Promise<{ cuid: string; expuid: string }>;
}

function ExpenseDetailPage({ params }: ExpenseDetailPageProps) {
  const logic = useExpenseDetailLogic({ params });

  return <ExpenseDetailView {...logic} />;
}

const FeatureGatedExpenseDetail = withFeature(ExpenseDetailPage, {
  feature: "expenseTracking",
});

export default withClientAccess(FeatureGatedExpenseDetail, {
  navKey: "payments",
});
