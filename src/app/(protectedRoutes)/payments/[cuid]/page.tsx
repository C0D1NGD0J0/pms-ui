"use client";

import React, { useState } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/index";
import { TabContainer } from "@components/Tab";
import { InsightCard } from "@components/Cards";
import { Button } from "@components/FormElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { PageHeader } from "@components/PageElements/Header";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { PaymentTab } from "@clients/account_settings/components/tabs/PaymentTab";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayments } from "./hooks";
import { ExpensesTab } from "./components/ExpensesTab";
import { PaymentTableView } from "./components/PaymentTableView";
import { CreatePaymentModal } from "./components/CreatePaymentModal";
import { FinancialReportsTab } from "./components/FinancialReportsTab";
import { CollectionOverviewPanel } from "./components/CollectionOverviewPanel";

interface PaymentsPageProps {
  params: Promise<{ cuid: string }>;
}

function PaymentsPage({ params }: PaymentsPageProps) {
  const { cuid } = React.use(params);
  const { client } = useAuth();
  const permission = useUnifiedPermissions();
  const { showUpgradeModal } = useEntitlements();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const {
    payments,
    stats,
    isLoading,
    isLoadingPayments,
    pagination,
    filterOptions,
    searchTerm,
    handleSearchChange,
    handleFilterChange,
    handleSortDirectionChange,
  } = usePayments(cuid);

  const currency = (client as any)?.settings?.currency || "USD";

  const collectionStats = React.useMemo(() => {
    if (!stats) return [];
    const totalExpected = stats.expectedRevenue || 1;
    return [
      {
        label: "Paid",
        value: stats.collected || 0,
        percentage: Math.round((stats.collected / totalExpected) * 100),
        variant: "success" as const,
      },
      {
        label: "Pending",
        value: stats.pending || 0,
        percentage: Math.round((stats.pending / totalExpected) * 100),
        variant: "warning" as const,
      },
      {
        label: "Overdue",
        value: stats.overdue || 0,
        percentage: Math.round((stats.overdue / totalExpected) * 100),
        variant: "danger" as const,
      },
    ];
  }, [stats]);

  const handleRecordPayment = () => {
    if (!permission.canCreatePayment()) {
      showUpgradeModal(
        "You need Manager access or higher to record payments."
      );
      return;
    }
    setIsCreateModalOpen(true);
  };

  const headerButtons = (
    <div className="flex-row gap-sm">
      {permission.canCreatePayment() && (
        <Button
          label="Record Payment"
          className="btn btn-success"
          onClick={handleRecordPayment}
          icon={<i className="bx bx-plus-circle"></i>}
        />
      )}
    </div>
  );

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
            <p>You don&apos;t have permission to view financial payment data. Contact your administrator if you need access.</p>
          </div>
        </div>
      </div>
    );
  }

  const rentPaymentsTab = (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Collection Overview" }} />
            <PanelContent>
              {collectionStats.length > 0 ? (
                <CollectionOverviewPanel
                  stats={collectionStats}
                  currency={currency}
                />
              ) : (
                <div className="empty-state">
                  <i className="bx bx-chart"></i>
                  <p>No collection data available</p>
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PaymentTableView
              payments={payments}
              isLoading={isLoadingPayments}
              pagination={pagination}
              filterOptions={filterOptions}
              searchOpts={{
                value: searchTerm,
                onChange: handleSearchChange,
              }}
              handleSortByChange={handleFilterChange}
              handleSortDirectionChange={handleSortDirectionChange}
              cuid={cuid}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );

  const expensesTab = <ExpensesTab />;

  const financialReportsTab = <FinancialReportsTab />;

  const paymentSettingsTab = <PaymentTab cuid={cuid} />;

  const tabItems = [
    {
      id: "rent-payments",
      label: "Rent Payments",
      content: rentPaymentsTab,
    },
    {
      id: "expenses",
      label: "Expenses",
      content: expensesTab,
    },
    {
      id: "financial-reports",
      label: "Financial Reports",
      content: financialReportsTab,
    },
    {
      id: "payment-settings",
      label: "Payment Settings",
      content: paymentSettingsTab,
      isHidden: !permission.isAdmin,
    },
  ];

  return (
    <div className="page-container">
      <div className="page payments-page">
        <PageHeader title="Payment Management" headerBtn={headerButtons} />

        <div className="insights">
          <InsightCard
            title="Expected Revenue"
            value={formatCurrency(stats?.expectedRevenue || 0, currency)}
            icon={<i className="bx bx-dollar-circle"></i>}
            variant="revenue"
            description="Total expected this month"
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

      <CreatePaymentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        cuid={cuid}
      />
    </div>
  );
}

export default withClientAccess(PaymentsPage);
