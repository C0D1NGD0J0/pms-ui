import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import type { StatusBadgeProps } from "@components/Badge/StatusBadge";

import type { InvoiceRow } from "../hooks/useVendorPaymentsLogic";

const INVOICE_STATUS_MAP: Record<string, StatusBadgeProps["status"]> = {
  paid: "completed",
  approved: "active",
  pending: "warning",
  rejected: "error",
};
import { PayoutSetupModal } from "../../dashboard/components/PayoutSetupModal";

interface VendorPaymentsViewProps {
  vendorLoading: boolean;
  mrLoading: boolean;
  invoiceItems: InvoiceRow[];
  totalPaidDisplay: string;
  pendingPayoutDisplay: string;
  completedJobs: number;
  showPayoutSetup: boolean;
  showSetupModal: boolean;
  setShowSetupModal: (open: boolean) => void;
  initiateOnboarding: () => void;
  isInitiating: boolean;
}

export function VendorPaymentsView({
  vendorLoading,
  mrLoading,
  invoiceItems,
  totalPaidDisplay,
  pendingPayoutDisplay,
  completedJobs,
  showPayoutSetup,
  showSetupModal,
  setShowSetupModal,
  initiateOnboarding,
  isInitiating,
}: VendorPaymentsViewProps) {
  const columns: TableColumn<InvoiceRow>[] = useMemo(
    () => [
      {
        title: "Ref #",
        dataIndex: "mruid",
        render: (value: string) => <span className="sr-ref-chip">{value}</span>,
      },
      {
        title: "Job",
        dataIndex: "title",
      },
      {
        title: "Property",
        dataIndex: "propertyAddress",
      },
      {
        title: "Amount",
        dataIndex: "totalAmountInCents",
        render: (value: number) => formatCurrency(value, "USD"),
      },
      {
        title: "Invoice Status",
        dataIndex: "invoiceStatus",
        render: (value: string) => (
          <StatusBadge status={INVOICE_STATUS_MAP[value] ?? "inactive"}>
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </StatusBadge>
        ),
      },
      {
        title: "Payout",
        dataIndex: "vendorPayoutStatus",
        render: (value: string) => (
          <StatusBadge status={value === "paid" ? "completed" : "warning"}>
            {value === "paid" ? "Paid" : "Pending"}
          </StatusBadge>
        ),
      },
      {
        title: "Submitted",
        dataIndex: "submittedAt",
        render: (value: string | undefined) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
    ],
    []
  );

  if (vendorLoading) {
    return <Loading description="Loading your earnings..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-payments">
      <PageHeader
        title="My Earnings"
        subtitle="Your revenue and payment history"
        withBreadcrumb={false}
        headerBtn={
          showPayoutSetup ? (
            <Button
              label="Set up payouts"
              className="btn btn-sm btn-primary"
              icon={<i className="bx bx-credit-card" />}
              onClick={() => setShowSetupModal(true)}
            />
          ) : undefined
        }
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Total Paid"
            value={totalPaidDisplay}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending Payout"
            value={pendingPayoutDisplay}
            color="warning"
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Completed Jobs"
            value={completedJobs}
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "All time", direction: "neutral" }}
          />
        </CardGrid>

        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<InvoiceRow>
              columns={columns}
              dataSource={invoiceItems}
              loading={mrLoading}
              rowKey="mruid"
              withHeader
              headerTitle="Invoice History"
              showRowNumbers
              emptyText="No invoice records found"
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} invoice${total !== 1 ? "s" : ""}`,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <PayoutSetupModal
        isOpen={showSetupModal}
        isInitiating={isInitiating}
        onClose={() => setShowSetupModal(false)}
        onSetup={initiateOnboarding}
      />
    </div>
  );
}
