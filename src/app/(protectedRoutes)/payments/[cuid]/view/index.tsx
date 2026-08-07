import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { TabContainer } from "@components/Tab";
import { useEntitlements } from "@hooks/contexts";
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
  const t = useTranslations("payments");
  const { hasFeature } = useEntitlements();
  const hasReporting = hasFeature("reportingAnalytics");

  if (isLoading && !stats) {
    return (
      <div className="page-container">
        <Loading size="regular" description={t("loadingPayment")} />
      </div>
    );
  }

  if (!permission.canViewPayments()) {
    return (
      <div className="page-container">
        <div className="page payments-page">
          <PageHeader title={t("paymentManagement")} />
          <div className="access-denied">
            <Icon name="bx-lock-alt" />
            <h3>{t("accessRestricted")}</h3>
            <p>{t("accessRestrictedDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  const tabItems = [
    {
      id: "rent-payments",
      label: t("pageTitle"),
      content: <PaymentsTab cuid={cuid} currency={currency} stats={stats} />,
    },
    {
      id: "create-payment",
      label: t("requestPayment"),
      content: <CreatePaymentTab cuid={cuid} />,
      isHidden: !permission.isManagerOrAbove,
    },
    {
      id: "record-payment",
      label: t("recordPayment"),
      content: <RecordManualPaymentTab cuid={cuid} />,
      isHidden: !permission.isManagerOrAbove,
    },
    {
      id: "expenses",
      label: t("expenses.title"),
      content: <ExpensesTab cuid={cuid} />,
      isHidden: !hasReporting,
    },
    {
      id: "payouts",
      label: t("payouts.title"),
      content: <PayoutsTab cuid={cuid} />,
      isHidden:
        !permission.isSuperAdmin &&
        !permission.inDepartment(["accounting", "finance"]),
    },
    {
      id: "financial-reports",
      label: t("reports"),
      isHidden: !hasReporting,
      content: (
        <FinancialReportsTab
          cuid={cuid}
          canViewPlatformFees={
            permission.isSuperAdmin ||
            permission.inDepartment(["accounting", "finance"])
          }
        />
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page payments-page">
        <PageHeader title={t("paymentManagement")} />

        <CardGrid>
          <Card
            label={t("stats.expectedRevenue")}
            value={formatCurrency(stats?.expectedRevenue || 0, currency)}
            icon={<Icon name="bx-dollar-circle" />}
            color="revenue"
            description={t("stats.allTimeRevenue")}
          />
          <Card
            label={t("stats.collected")}
            value={formatCurrency(stats?.collected || 0, currency)}
            icon={<Icon name="bx-check-circle" />}
            color="success"
            trend={{
              value: `${Math.round(stats?.collectionRate || 0)}%`,
              direction: "neutral",
              period: t("stats.collectionRate"),
            }}
          />
          <Card
            label={t("stats.pending")}
            value={formatCurrency(stats?.pending || 0, currency)}
            icon={<Icon name="bx-time-five" />}
            color="warning"
            description={t("stats.awaitingPayment")}
          />
          <Card
            label={t("stats.overdue")}
            value={formatCurrency(stats?.overdue || 0, currency)}
            icon={<Icon name="bx-error-circle" />}
            color="danger"
            description={t("stats.requiresAttention")}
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
