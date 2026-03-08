"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { TabContainer } from "@components/Tab";
import { InsightCard } from "@components/Cards";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { withClientAccess } from "@hooks/permissionHOCs";
import { PageHeader } from "@components/PageElements/Header";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { PaymentsTab } from "./components/PaymentsTab";
import { ExpensesTab } from "./components/ExpensesTab";
import { CreatePaymentTab } from "./components/CreatePaymentTab";
import { FinancialReportsTab } from "./components/FinancialReportsTab";
import { RecordManualPaymentTab } from "./components/RecordManualPaymentTab";

interface PaymentsPageProps {
  params: Promise<{ cuid: string }>;
}

function PaymentsPage({ params }: PaymentsPageProps) {
  const { cuid } = React.use(params);
  const { client, user } = useAuth();
  const chargesEnabled = (user as any)?.paymentProcessor?.chargesEnabled ?? false;
  const permission = useUnifiedPermissions();

  const { data: statsData, isLoading } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
    queryFn: async () => await paymentService.getPaymentStats(cuid),
    enabled: !!cuid,
    throwOnError: false,
    meta: {
      onError: (err: unknown) => console.error("[payments] stats query failed:", err),
    },
  });

  const stats = (statsData as any)?.data || null;
  const currency = (client as any)?.settings?.currency || "USD";

  if (isLoading && !stats) {
    return (
      <div className="page-container">
        <Loading size="regular" description="Loading payment data..." />
      </div>
    );
  }

  if (!permission.canViewPayments()) {
    return (
      <div className="page-container">
        <div className="page payments-page">
          <PageHeader title="Payment Management" />
          <div className="access-denied">
            <i className="bx bx-lock-alt"></i>
            <h3>Access Restricted</h3>
            <p>
              You don&apos;t have permission to view financial payment data.
              Contact your administrator if you need access.
            </p>
          </div>
        </div>
      </div>
    );
  }


  const tabItems = [
    {
      id: "rent-payments",
      label: "Payments",
      content: <PaymentsTab cuid={cuid} currency={currency} stats={stats} />,
    },
    {
      id: "create-payment",
      label: "Request Payment",
      content: <CreatePaymentTab cuid={cuid} />,
      isHidden: !permission.isManagerOrAbove || !chargesEnabled,
    },
    {
      id: "record-payment",
      label: "Record Payment",
      content: <RecordManualPaymentTab cuid={cuid} />,
      isHidden: !permission.isManagerOrAbove,
    },
    {
      id: "expenses",
      label: "Expenses",
      content: <ExpensesTab cuid={cuid} />,
    },
    {
      id: "financial-reports",
      label: "Reports",
      content: <FinancialReportsTab cuid={cuid} />,
    },
  ];

  return (
    <div className="page-container">
      <div className="page payments-page">
        <PageHeader title="Payment Management" />

        <div className="insights">
          <InsightCard
            title="Expected Revenue"
            value={formatCurrency(stats?.expectedRevenue || 0, currency)}
            icon={<i className="bx bx-dollar-circle"></i>}
            variant="revenue"
            description="All time expected revenue"
          />
          <InsightCard
            title="Collected"
            value={formatCurrency(stats?.collected || 0, currency)}
            icon={<i className="bx bx-check-circle"></i>}
            variant="success"
            trend={{
              value: `${Math.round(stats?.collectionRate || 0)}%`,
              direction: "none",
              period: "collection rate",
            }}
          />
          <InsightCard
            title="Pending"
            value={formatCurrency(stats?.pending || 0, currency)}
            icon={<i className="bx bx-time-five"></i>}
            variant="warning"
            description="Awaiting payment"
          />
          <InsightCard
            title="Overdue"
            value={formatCurrency(stats?.overdue || 0, currency)}
            icon={<i className="bx bx-error-circle"></i>}
            variant="danger"
            description="Requires attention"
          />
        </div>

        <div className="payments-tabs-wrapper">
          <TabContainer
            tabItems={tabItems}
            defaultTab="rent-payments"
            scrollOnChange={false}
          />
        </div>
      </div>
    </div>
  );
}

export default withClientAccess(PaymentsPage);
