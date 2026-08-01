"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { calcPercentage } from "@utils/index";
import { usePaymentsList } from "@hooks/usePaymentsList";
import { PaymentStats } from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { PaymentTableView } from "./PaymentTableView";
import { CollectionOverviewPanel } from "./CollectionOverviewPanel";

interface PaymentsTabProps {
  cuid: string;
  currency: string;
  stats: PaymentStats | null;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  cuid,
  currency,
  stats,
}) => {
  const {
    payments,
    isLoadingPayments,
    pagination,
    filterOptions,
    searchTerm,
    handleSearchChange,
    handleFilterChange,
    handleSortDirectionChange,
    pendingReview,
    setPendingReview,
  } = usePaymentsList(cuid);

  const collectionStats = React.useMemo(() => {
    if (!stats) return [];
    const totalExpected = stats.expectedRevenue || 1;
    return [
      {
        label: "Paid",
        value: stats.collected || 0,
        percentage: calcPercentage(stats.collected, totalExpected),
        variant: "success" as const,
      },
      {
        label: "Pending",
        value: stats.pending || 0,
        percentage: calcPercentage(stats.pending, totalExpected),
        variant: "warning" as const,
      },
      {
        label: "Overdue",
        value: stats.overdue || 0,
        percentage: calcPercentage(stats.overdue, totalExpected),
        variant: "danger" as const,
      },
    ];
  }, [stats]);

  return (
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
                  <Icon name="bx-chart" />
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
              pagination={pagination as any}
              filterOptions={filterOptions}
              currency={currency}
              searchOpts={{
                value: searchTerm,
                onChange: handleSearchChange,
              }}
              handleSortByChange={handleFilterChange}
              handleSortDirectionChange={handleSortDirectionChange}
              pendingReview={pendingReview}
              onPendingReviewToggle={() => setPendingReview(!pendingReview)}
              cuid={cuid}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
};
