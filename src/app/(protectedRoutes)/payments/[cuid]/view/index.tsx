import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { TabContainer } from "@components/Tab";
import { CardGrid, Card } from "@components/Cards";
import { PageHeader } from "@components/PageElements";
import { PaymentStats } from "@interfaces/payment.interface";
import { IUnifiedPermissions } from "@interfaces/permission.interface";

import { PayoutsTab } from "../components/PayoutsTab";
import { PaymentsTab } from "../components/PaymentsTab";
import { ExpensesTab } from "../components/ExpensesTab";
import { CreatePaymentTab } from "../components/CreatePaymentTab";
import { FinancialReportsTab } from "../components/FinancialReportsTab";
import { RecordManualPaymentTab } from "../components/RecordManualPaymentTab";

interface PaymentsViewProps {
  cuid: string;
  stats: PaymentStats | null;
  currency: string;
  isLoading: boolean;
  permission: IUnifiedPermissions;
}

export function PaymentsView({
  cuid,
  stats,
  currency,
  isLoading,
  permission,
}: PaymentsViewProps) {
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
            <Icon name="bx-lock-alt" />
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
      isHidden: !permission.isManagerOrAbove,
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
      id: "payouts",
      label: "Payouts",
      content: <PayoutsTab cuid={cuid} />,
      isHidden: !permission.isSuperAdmin,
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

        <CardGrid>
          <Card
            label="Expected Revenue"
            value={formatCurrency(stats?.expectedRevenue || 0, currency)}
            icon={<Icon name="bx-dollar-circle" />}
            color="revenue"
            description="All time expected revenue"
          />
          <Card
            label="Collected"
            value={formatCurrency(stats?.collected || 0, currency)}
            icon={<Icon name="bx-check-circle" />}
            color="success"
            trend={{
              value: `${Math.round(stats?.collectionRate || 0)}%`,
              direction: "neutral",
              period: "collection rate",
            }}
          />
          <Card
            label="Pending"
            value={formatCurrency(stats?.pending || 0, currency)}
            icon={<Icon name="bx-time-five" />}
            color="warning"
            description="Awaiting payment"
          />
          <Card
            label="Overdue"
            value={formatCurrency(stats?.overdue || 0, currency)}
            icon={<Icon name="bx-error-circle" />}
            color="danger"
            description="Requires attention"
          />
        </CardGrid>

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
