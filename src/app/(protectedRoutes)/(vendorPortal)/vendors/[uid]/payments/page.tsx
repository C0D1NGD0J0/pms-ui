"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@utils/dateFormatter";
import { useGetVendor } from "@users/vendors/hooks";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import { maintenanceService, RawMRListItem } from "@services/maintenance";

interface VendorPaymentsPageProps {
  params: Promise<{ uid: string }>;
}

interface InvoiceRow {
  mruid: string;
  title: string;
  propertyAddress: string;
  invoiceStatus: string;
  totalAmountInCents: number;
  submittedAt?: string;
}

const formatCurrency = (cents: number | undefined) => {
  if (!cents) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
};

const INVOICE_STATUS_BADGE: Record<string, string> = {
  paid: "success",
  approved: "primary",
  pending: "warning",
  rejected: "danger",
};

const toInvoiceRow = (r: RawMRListItem): InvoiceRow => ({
  mruid: r.mruid,
  title: r.title,
  propertyAddress:
    r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
  invoiceStatus: r.invoice?.status ?? "pending",
  totalAmountInCents: r.invoice?.totalAmountInCents ?? 0,
  submittedAt: r.invoice?.submittedAt,
});

export default function VendorPaymentsPage({
  params,
}: VendorPaymentsPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading: vendorLoading } = useGetVendor(cuid, uid);

  const { data: mrData, isLoading: mrLoading } = useQuery({
    enabled: !!cuid,
    queryKey: ["vendor-invoices", cuid],
    queryFn: () =>
      maintenanceService.listRequests(cuid, { status: "completed", limit: 50 }),
  });

  if (vendorLoading) {
    return <Loading description="Loading your earnings..." size="regular" />;
  }

  const invoiceItems = (mrData?.data?.items ?? [])
    .filter((r) => !!r.invoice)
    .map(toInvoiceRow);

  const totalPaid = invoiceItems
    .filter((r) => r.invoiceStatus === "paid")
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const pendingPayout = invoiceItems
    .filter((r) => r.invoiceStatus === "approved")
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const earningCards = [
    {
      icon: "bx bx-dollar-circle",
      label: "Total Paid",
      value: formatCurrency(totalPaid),
    },
    {
      icon: "bx bx-time-five",
      label: "Pending Payout",
      value: formatCurrency(pendingPayout),
    },
    {
      icon: "bx bx-check-circle",
      label: "Completed Jobs",
      value: vendor?.vendorInfo?.stats?.completedJobs ?? 0,
    },
  ];

  const columns: TableColumn<InvoiceRow>[] = [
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
      render: (value: number) => formatCurrency(value),
    },
    {
      title: "Invoice Status",
      dataIndex: "invoiceStatus",
      render: (value: string) => (
        <span className={`badge ${INVOICE_STATUS_BADGE[value] ?? "secondary"}`}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </span>
      ),
    },
    {
      title: "Submitted",
      dataIndex: "submittedAt",
      render: (value: string | undefined) =>
        value ? formatDate(value, { displayFormat: "numeric" }) : "—",
    },
  ];

  return (
    <div className="page vendor-portal-payments">
      <PageHeader
        title="My Earnings"
        subtitle="Your revenue and payment history"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div className="metrics-grid">
          {earningCards.map((card) => (
            <div key={card.label} className="metric-card">
              <i className={`${card.icon} metric-icon`}></i>
              <span className="metric-value">{String(card.value)}</span>
              <span className="metric-label">{card.label}</span>
            </div>
          ))}
        </div>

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
    </div>
  );
}
