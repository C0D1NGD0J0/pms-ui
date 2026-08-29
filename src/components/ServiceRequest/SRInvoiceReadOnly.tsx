import React from "react";
import { Icon } from "@components/Icon";
import { InfoGrid } from "@components/InfoGrid";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { INVOICE_STATUS_MAP } from "@utils/statusMaps";
import type { MRInvoice } from "@interfaces/maintenanceRequest.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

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
                <button
                  className="btn-icon"
                  onClick={onClose}
                  title="Close"
                  type="button"
                >
                  <Icon name="bx-x" />
                </button>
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
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems!.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.description}</td>
                        <td>{item.quantity}</td>
                        <td>
                          {formatCurrency(
                            item.unitPriceInCents,
                            invoice.currency
                          )}
                        </td>
                        <td>
                          {formatCurrency(item.amountInCents, invoice.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3}>
                        <strong>Total</strong>
                      </td>
                      <td>
                        <strong>
                          {formatCurrency(
                            invoice.amountInCents,
                            invoice.currency
                          )}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {(invoice.attachmentUrl || invoice.externalInvoiceUrl) && (
              <div className="mr-panel-actions">
                <a
                  href={invoice.attachmentUrl || invoice.externalInvoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Icon name="bx-download" /> Download Invoice
                </a>
              </div>
            )}

            {children}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}
