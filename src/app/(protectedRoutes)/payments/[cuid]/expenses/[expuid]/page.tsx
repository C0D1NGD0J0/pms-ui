"use client";

import React from "react";
import { withFeature } from "@src/hocs/withFeature";
import { withClientAccess } from "@hooks/permissionHOCs";
import { UpgradeRequired } from "@components/UpgradeRequired";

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
  fallback: (
    <UpgradeRequired
      feature="Expense Tracking"
      title="Expense Tracking Not Available"
      message="Expense tracking is not available on your current plan. Upgrade to the Portfolio plan to log and manage expenses."
    />
  ),
});

export default withClientAccess(FeatureGatedExpenseDetail, {
  navKey: "payments",
});
