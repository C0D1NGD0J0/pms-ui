import React from "react";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";

interface Invoice {
  invoiceId: string;
  number: string;
  amountPaid: number;
  currency: string;
  paidAt: string;
  pdfUrl?: string;
  hostedUrl?: string;
}

interface InvoicesCardProps {
  invoices: Invoice[];
  currency: string;
}

export function InvoicesCard({ invoices, currency }: InvoicesCardProps) {
  return (
    <div className="settings-card">
      <div className="settings-card__header">
        <div className="settings-card__icon settings-card__icon--success">
          <Icon name="bx-file" />
        </div>
        <div>
          <h3 className="settings-card__title">Recent Invoices</h3>
          <p className="settings-card__subtitle">
            Last {invoices.length} billing records
          </p>
        </div>
      </div>
      <div className="settings-card__body settings-card__body--flush">
        {invoices.length > 0 ? (
          <div className="settings-invoice-table__scroll">
            <table className="settings-invoice-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Date</th>
                  <th className="settings-invoice-table__amount">Amount</th>
                  <th>Status</th>
                  <th aria-label="Download" />
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.invoiceId}>
                    <td
                      className="settings-invoice-table__number"
                      title={inv.number || inv.invoiceId}
                    >
                      {inv.number || inv.invoiceId}
                    </td>
                    <td>
                      {formatDate(inv.paidAt, { displayFormat: "shortMonth" })}
                    </td>
                    <td className="settings-invoice-table__amount">
                      {formatCurrency(
                        Math.round(inv.amountPaid * 100),
                        currency
                      )}
                    </td>
                    <td>
                      <span className="status-badge completed">Paid</span>
                    </td>
                    <td className="settings-invoice-table__action">
                      {inv.pdfUrl && (
                        <a
                          href={inv.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                          aria-label={`Download invoice ${inv.number || inv.invoiceId}`}
                        >
                          <Icon name="bx-download" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="detail-empty-state settings-invoice-table__empty">
            <Icon name="bx-receipt" />
            <p>No invoices yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
