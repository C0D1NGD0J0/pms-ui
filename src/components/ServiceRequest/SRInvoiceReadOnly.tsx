import React from "react";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { Table as AntTable } from "antd";
import { InfoGrid } from "@components/InfoGrid";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { INVOICE_STATUS_MAP } from "@utils/statusMaps";
import { TableColumn, Table } from "@components/Table";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  MRInvoiceLineItem,
  MRInvoice,
} from "@interfaces/maintenanceRequest.interface";

const INVOICE_STATUS_LABEL: Record<string, string> = {
  pending: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
};

const PAYOUT_STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  pending: "Awaiting Payout",
};

const TENANT_PAYMENT_LABEL: Record<string, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  refunded: "Refunded",
};

type LineItemRow = MRInvoiceLineItem & { rowKey: string };

const getLineItemColumns = (currency?: string): TableColumn<LineItemRow>[] => [
  { title: "Description", dataIndex: "description" },
  { title: "Qty", dataIndex: "quantity" },
  {
    title: "Unit Price",
    dataIndex: "unitPriceInCents",
    render: (_value, item) => formatCurrency(item.unitPriceInCents, currency),
  },
  {
    title: "Amount",
    dataIndex: "amountInCents",
    render: (_value, item) => formatCurrency(item.amountInCents, currency),
  },
];

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

export interface SRInvoiceReadOnlyProps {
  invoice: MRInvoice;
  onClose?: () => void;
  children?: React.ReactNode;
}

export function SRInvoiceReadOnly({
  invoice,
  onClose,
  children,
}: SRInvoiceReadOnlyProps) {
  const invoiceFileUrl = invoice.attachmentUrl || invoice.externalInvoiceUrl;

  return (
    <PanelsWrapper>
      <Panel variant="alt-2" expandable>
        <PanelHeader
          headerTitleComponent={
            <div className="mr-panel-header-row">
              <h4>Invoice</h4>
              <StatusBadge status={INVOICE_STATUS_MAP[invoice.status]}>
                {INVOICE_STATUS_LABEL[invoice.status] ?? invoice.status}
              </StatusBadge>
              {onClose && (
                <Button
                  variant="plain"
                  className="btn-icon"
                  onClick={onClose}
                  title="Close"
                  type="button"
                >
                  <Icon name="bx-x" />
                </Button>
              )}
            </div>
          }
        />
        <PanelContent>
          <div className="mr-panel-body">
            <InfoGrid
              items={[
                {
                  label: "Total Amount",
                  value: formatCurrency(
                    invoice.amountInCents,
                    invoice.currency
                  ),
                  highlight: true,
                },
                {
                  label: "Submitted",
                  value: fmtDate(invoice.submittedAt),
                },
                ...(invoice.reviewedAt
                  ? [{ label: "Reviewed", value: fmtDate(invoice.reviewedAt) }]
                  : []),
                ...(invoice.source
                  ? [
                      {
                        label: "Source",
                        value:
                          invoice.source.charAt(0).toUpperCase() +
                          invoice.source.slice(1),
                      },
                    ]
                  : []),
                ...(invoice.status === "approved"
                  ? [
                      ...(invoice.tenantPaymentStatus
                        ? [
                            {
                              label: "Tenant Payment",
                              value: (
                                <StatusBadge
                                  status={
                                    invoice.tenantPaymentStatus === "paid"
                                      ? "completed"
                                      : invoice.tenantPaymentStatus ===
                                          "refunded"
                                        ? "inactive"
                                        : "warning"
                                  }
                                >
                                  {TENANT_PAYMENT_LABEL[
                                    invoice.tenantPaymentStatus
                                  ] ?? invoice.tenantPaymentStatus}
                                </StatusBadge>
                              ),
                            },
                          ]
                        : []),
                      {
                        label: "Vendor Payout",
                        value: (
                          <StatusBadge
                            status={
                              invoice.vendorPayoutStatus === "paid"
                                ? "completed"
                                : "inactive"
                            }
                          >
                            {
                              PAYOUT_STATUS_LABEL[
                                invoice.vendorPayoutStatus ?? "pending"
                              ]
                            }
                          </StatusBadge>
                        ),
                      },
                    ]
                  : []),
              ]}
            />

            {invoice.description && (
              <p className="mr-invoice-note">{invoice.description}</p>
            )}

            {invoice.status === "rejected" && invoice.rejectionReason && (
              <div className="mr-completion-note mr-completion-note--warning">
                <p>
                  <strong>Rejection reason:</strong> {invoice.rejectionReason}
                </p>
              </div>
            )}

            {(invoice.lineItems?.length ?? 0) > 0 && (
              <Table<LineItemRow>
                tableVariant="alt-2"
                rowKey="rowKey"
                pagination={false}
                columns={getLineItemColumns(invoice.currency)}
                dataSource={invoice.lineItems!.map((item, idx) => ({
                  ...item,
                  rowKey: `invoice-line-${idx}`,
                }))}
                antTableProps={{
                  summary: () => (
                    <AntTable.Summary.Row>
                      <AntTable.Summary.Cell index={0} colSpan={3}>
                        <strong>Total</strong>
                      </AntTable.Summary.Cell>
                      <AntTable.Summary.Cell index={3}>
                        <strong>
                          {formatCurrency(
                            invoice.amountInCents,
                            invoice.currency
                          )}
                        </strong>
                      </AntTable.Summary.Cell>
                    </AntTable.Summary.Row>
                  ),
                }}
              />
            )}

            {invoiceFileUrl && (
              <div className="mr-panel-actions">
                <Link
                  href={invoiceFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Icon name="bx-download" /> Download Invoice
                </Link>
              </div>
            )}

            {children}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}
