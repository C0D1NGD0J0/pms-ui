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
      <div className="settings-card__body" style={{ padding: 0 }}>
        {invoices.length > 0 ? (
          <table className="settings-invoice-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.invoiceId}>
                  <td>{inv.number || inv.invoiceId}</td>
                  <td>
                    {formatDate(inv.paidAt, { displayFormat: "shortMonth" })}
                  </td>
                  <td>
                    {formatCurrency(Math.round(inv.amountPaid * 100), currency)}
                  </td>
                  <td>
                    <span className="status-badge completed">Paid</span>
                  </td>
                  <td>
                    {inv.pdfUrl && (
                      <a
                        href={inv.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <Icon name="bx-download" />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="detail-empty-state" style={{ padding: "2rem" }}>
            <Icon name="bx-receipt" />
            <p>No invoices yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
