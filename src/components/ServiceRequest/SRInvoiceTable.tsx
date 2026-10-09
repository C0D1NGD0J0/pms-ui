import Icon from "@components/Icon";
import React, { useMemo } from "react";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { INVOICE_STATUS_MAP } from "@utils/statusMaps";
import { PanelsWrapper, Panel } from "@components/Panel";
import type {
  MRVendorPayoutStatus,
  MRInvoiceStatus,
  MRInvoice,
} from "@interfaces/maintenanceRequest.interface";

export interface InvoiceRow extends MRInvoice {
  index: number;
}

interface SRInvoiceTableProps {
  invoices: MRInvoice[];
  onView: (invoice: InvoiceRow) => void;
}

const INVOICE_STATUS_LABEL: Record<MRInvoiceStatus, string> = {
  pending: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
};

// Keys under the `payments` translation namespace
const PAYOUT_STATUS_LABEL_KEY: Record<MRVendorPayoutStatus, string> = {
  paid: "payoutStatus.paid",
  processing: "payoutStatus.processing",
  pending: "payoutStatus.pending",
};

const TENANT_PAYMENT_LABEL: Record<"paid" | "unpaid" | "refunded", string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  refunded: "Refunded",
};

export function SRInvoiceTable({ invoices, onView }: SRInvoiceTableProps) {
  const tPayments = useTranslations("payments");
  const rows = useMemo<InvoiceRow[]>(
    () => invoices.map((inv, idx) => ({ ...inv, index: idx })),
    [invoices]
  );

  if (rows.length === 0) return null;

  const columns: TableColumn<InvoiceRow>[] = [
    {
      title: "#",
      dataIndex: "index",
      render: (_: number, __: InvoiceRow, idx?: number) => (
        <span>{(idx ?? 0) + 1}</span>
      ),
    },
    {
      title: "Submitted",
      dataIndex: "submittedAt",
      render: (value: string) =>
        formatDate(value, { displayFormat: "shortMonth" }),
    },
    {
      title: "Amount",
      dataIndex: "amountInCents",
      render: (value: number, record: InvoiceRow) =>
        formatCurrency(value, record.currency),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: MRInvoiceStatus) => (
        <StatusBadge status={INVOICE_STATUS_MAP[value]}>
          {INVOICE_STATUS_LABEL[value]}
        </StatusBadge>
      ),
    },
    {
      title: "Tenant Payment",
      dataIndex: "tenantPaymentStatus",
      render: (
        value: "paid" | "unpaid" | "refunded" | undefined,
        record: InvoiceRow
      ) =>
        record.status === "approved" ? (
          <StatusBadge
            status={
              value === "paid"
                ? "completed"
                : value === "refunded"
                  ? "inactive"
                  : "warning"
            }
          >
            {TENANT_PAYMENT_LABEL[value ?? "unpaid"]}
          </StatusBadge>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      title: "Vendor Payout",
      dataIndex: "vendorPayoutStatus",
      render: (value: MRVendorPayoutStatus | undefined, record: InvoiceRow) =>
        record.status === "approved" ? (
          <StatusBadge status={value === "paid" ? "completed" : "inactive"}>
            {tPayments(PAYOUT_STATUS_LABEL_KEY[value ?? "pending"])}
          </StatusBadge>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      title: "Action",
      dataIndex: "index",
      render: (_: number, record: InvoiceRow) => (
        <Icon name="bx-show" size="2rem" onClick={() => onView(record)} />
      ),
    },
  ];

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <Table<InvoiceRow>
          columns={columns}
          dataSource={rows}
          rowKey="invuid"
          withHeader
          headerTitle={`Invoices (${rows.length})`}
          showRowNumbers={false}
          pagination={false}
          tableVariant="alt-2"
          emptyText={
            <EmptyState
              icon={{ name: "bx-receipt", variant: "boxicon" }}
              title="No invoices submitted"
              description="Vendor invoices for this request will appear here."
            />
          }
        />
      </Panel>
    </PanelsWrapper>
  );
}
