import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";

import type { EarningRow } from "../hooks/useVendorPaymentsLogic";
import { EARNING_STATUS_BADGE } from "../hooks/useVendorPaymentsLogic";
import { PayoutSetupModal } from "../../dashboard/components/PayoutSetupModal";

interface VendorPaymentsViewProps {
  cuid: string;
  uid: string;
  isPrimaryVendor: boolean;
  earningsIsLoading: boolean;
  earningItems: EarningRow[];
  totalPaidDisplay: string;
  pendingPayoutDisplay: string;
  expectedEarningsDisplay: string;
  showPayoutSetup: boolean;
  showSetupModal: boolean;
  setShowSetupModal: (open: boolean) => void;
  initiateOnboarding: () => void;
  isInitiating: boolean;
  isBankTransfer?: boolean;
}

export function VendorPaymentsView({
  cuid,
  uid,
  isPrimaryVendor,
  earningsIsLoading,
  earningItems,
  totalPaidDisplay,
  pendingPayoutDisplay,
  expectedEarningsDisplay,
  showPayoutSetup,
  showSetupModal,
  setShowSetupModal,
  initiateOnboarding,
  isInitiating,
  isBankTransfer,
}: VendorPaymentsViewProps) {
  const t = useTranslations("vendorPortal.payments");

  const earningColumns: TableColumn<EarningRow>[] = useMemo(
    () => [
      {
        title: t("refNumber"),
        dataIndex: "mruid",
        render: (value: string) => <span className="sr-ref-chip">{value}</span>,
      },
      {
        title: t("job"),
        dataIndex: "title",
        render: (value: string, record: EarningRow) =>
          record.pytuid ? (
            <Link href={`/vendors/${cuid}/${uid}/payments/${record.pytuid}`}>
              {value}
            </Link>
          ) : (
            <span>{value}</span>
          ),
      },
      {
        title: t("amount"),
        dataIndex: "amountInCents",
        render: (value: number, record: EarningRow) =>
          formatCurrency(value, record.currency),
      },
      {
        title: t("status"),
        dataIndex: "status",
        render: (value: string) => (
          <StatusBadge
            status={(EARNING_STATUS_BADGE[value] ?? "inactive") as any}
          >
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </StatusBadge>
        ),
      },
      {
        title: t("paidOn"),
        dataIndex: "paidAt",
        render: (value: string | undefined) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
    ],
    [cuid, uid, t]
  );

  if (earningsIsLoading) {
    return <Loading description="Loading your earnings..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-payments">
      <PageHeader
        title={t("title")}
        subtitle="Your revenue and payment history"
        withBreadcrumb={false}
        headerBtn={
          showPayoutSetup ? (
            <Button
              label="Set up payouts"
              className="btn btn-sm btn-primary"
              icon={<Icon name="bx-credit-card" />}
              onClick={() => setShowSetupModal(true)}
            />
          ) : isPrimaryVendor ? (
            <Link href={`/vendors/${cuid}/${uid}/account?tab=payout`}>
              <Button
                label="Payout"
                className="btn btn-sm btn-primary"
                icon={<Icon name="bx-credit-card" />}
              />
            </Link>
          ) : undefined
        }
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Total Paid"
            value={totalPaidDisplay}
            color="success"
            icon={<Icon name="bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending Payout"
            value={pendingPayoutDisplay}
            color="warning"
            icon={<Icon name="bx-time-five" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Expected Earnings"
            value={expectedEarningsDisplay}
            color="info"
            icon={<Icon name="bx-receipt" />}
            trend={{
              value: "Pending & approved invoices",
              direction: "neutral",
            }}
          />
        </CardGrid>

        <Panel variant="alt-2">
          <Table<EarningRow>
            columns={earningColumns}
            dataSource={earningItems}
            loading={earningsIsLoading}
            rowKey="invuid"
            withHeader
            headerTitle="Payment History"
            showRowNumbers
            emptyText={
              <EmptyState
                icon={{ name: "bx-wallet", variant: "boxicon" }}
                title="No payments yet"
                description="Payment records will appear here once payments are processed."
              />
            }
            pagination={{ pageSize: 10, showSizeChanger: false }}
          />
        </Panel>
      </div>

      <PayoutSetupModal
        isOpen={showSetupModal}
        isInitiating={isInitiating}
        isBankTransfer={isBankTransfer}
        onClose={() => setShowSetupModal(false)}
        onSetup={initiateOnboarding}
      />
    </div>
  );
}
