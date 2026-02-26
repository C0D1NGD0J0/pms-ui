"use client";

import React from "react";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayments } from "../hooks";
import { PaymentTableView } from "./PaymentTableView";
import { CollectionOverviewPanel } from "./CollectionOverviewPanel";

interface PaymentsTabProps {
  cuid: string;
  currency: string;
  stats: any;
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
  } = usePayments(cuid);

  console.log("PaymentsTab - payments:", payments);
  console.log("PaymentsTab - pagination:", pagination);
  console.log("PaymentsTab - isLoadingPayments:", isLoadingPayments);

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
};
