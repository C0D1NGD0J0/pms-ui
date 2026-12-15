import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import React, { useState, useMemo } from "react";
import { useEntitlements } from "@hooks/contexts";
import { CardGrid, Card } from "@components/Cards";
import { PageHeader } from "@components/PageElements";
import { PaymentStats } from "@interfaces/payment.interface";
import { AccessRestricted } from "@components/AccessRestricted";
import { IUnifiedPermissions } from "@interfaces/permission.interface";

import { PayoutsTab } from "../components/PayoutsTab";
import { PaymentsTab } from "../components/PaymentsTab";
import { ExpensesTab } from "../components/ExpensesTab";
import { PaymentsSidebar } from "../components/PaymentsSidebar";
import { CreatePaymentTab } from "../components/CreatePaymentTab";
import { FinancialReportsTab } from "../components/FinancialReportsTab";
import { RecordManualPaymentTab } from "../components/RecordManualPaymentTab";

interface PaymentsViewProps {
  cuid: string;
  stats: PaymentStats | null;
  currency: string;
  isLoading: boolean;
  permission: IUnifiedPermissions;
  monthExpenses: number | null;
}

export function PaymentsView({
  cuid,
  stats,
  currency,
  isLoading,
  permission,
  monthExpenses,
}: PaymentsViewProps) {
  const t = useTranslations("payments");
  const { hasFeature } = useEntitlements();
  const hasReporting = hasFeature("reportingAnalytics");
  const hasExpenses = hasFeature("expenseTracking");
  const [activeTab, setActiveTab] = useState("rent-payments");

  const tabs = useMemo(
    () => [
      {
        key: "rent-payments",
        label: t("pageTitle"),
        icon: "bx-money",
        group: "Collection",
        groupVariant: "warning" as const,
        isVisible: true,
      },
      {
        key: "create-payment",
        label: t("requestPayment"),
        icon: "bx-send",
        group: "Collection",
        groupVariant: "warning" as const,
        isVisible: permission.isManagerOrAbove,
      },
      {
        key: "record-payment",
        label: t("recordPayment"),
        icon: "bx-edit",
        group: "Collection",
        groupVariant: "warning" as const,
        isVisible: permission.isManagerOrAbove,
      },
      {
        key: "expenses",
        label: t("expenses.title"),
        icon: "bx-wallet",
        group: "Finance",
        groupVariant: "success" as const,
        isVisible: hasExpenses,
      },
      {
        key: "payouts",
        label: t("payouts.title"),
        icon: "bx-transfer",
        group: "Finance",
        groupVariant: "success" as const,
        // Payout balance, history and schedule need billing rights, which only the account
        // owner has; other staff could open the tab but every request was refused
        isVisible: permission.isSuperAdmin,
      },
      {
        key: "financial-reports",
        label: t("financialReports.title"),
        icon: "bx-line-chart",
        group: "Analytics",
        groupVariant: "warning" as const,
        isVisible: hasReporting,
      },
    ],
    [t, permission, hasReporting, hasExpenses]
  );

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
          <AccessRestricted reason="permission" />
        </div>
      </div>
    );
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case "rent-payments":
        return <PaymentsTab cuid={cuid} currency={currency} stats={stats} />;
      case "create-payment":
        return <CreatePaymentTab cuid={cuid} onNavigate={setActiveTab} />;
      case "record-payment":
        return <RecordManualPaymentTab cuid={cuid} onNavigate={setActiveTab} />;
      case "expenses":
        return <ExpensesTab cuid={cuid} currency={currency} />;
      case "payouts":
        return <PayoutsTab cuid={cuid} />;
      case "financial-reports":
        return (
          <FinancialReportsTab
            cuid={cuid}
            currency={currency}
            canViewPlatformFees={
              permission.isSuperAdmin ||
              permission.inDepartment(["accounting", "finance"])
            }
          />
        );
      default:
        return <PaymentsTab cuid={cuid} currency={currency} stats={stats} />;
    }
  };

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
          {hasExpenses && monthExpenses !== null && (
            <Card
              label={t("stats.monthExpenses")}
              value={formatCurrency(monthExpenses, currency)}
              icon={<Icon name="bx-wallet" />}
              color="warning"
              description={t("stats.thisMonthExpenses")}
            />
          )}
        </CardGrid>

        <div className="settings-layout">
          <PaymentsSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            tabs={tabs}
          />
          <main className="settings-main">{renderActiveTab()}</main>
        </div>
      </div>
    </div>
  );
}
