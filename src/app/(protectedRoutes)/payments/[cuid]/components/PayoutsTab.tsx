"use client";

import React from "react";
import { Loading } from "@components/Loading";
import { formatCurrency, formatDate } from "@utils/index";

import { usePayoutBalance, usePayoutHistory } from "../hooks/usePayouts";

interface PayoutsTabProps {
  cuid: string;
}

const STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  pending: "Pending",
  in_transit: "In Transit",
  canceled: "Canceled",
  failed: "Failed",
};

export const PayoutsTab: React.FC<PayoutsTabProps> = ({ cuid }) => {
  const balance = usePayoutBalance(cuid);
  const history = usePayoutHistory(cuid);

  return (
    <div className="payouts-tab">
      <div className="payouts-tab__balances">
        <div className="payouts-tab__balance-card">
          <p className="payouts-tab__balance-label">Available Balance</p>
          {balance.isLoading ? (
            <Loading />
          ) : balance.error ? (
            <p className="payouts-tab__error">Could not load balance</p>
          ) : (
            <>
              <p className="payouts-tab__balance-amount">
                {formatCurrency(balance.available, balance.currency)}
              </p>
              <p className="payouts-tab__balance-currency">{balance.currency}</p>
            </>
          )}
        </div>

        <div className="payouts-tab__balance-card payouts-tab__balance-card--pending">
          <p className="payouts-tab__balance-label">Pending Balance</p>
          {balance.isLoading ? (
            <Loading />
          ) : balance.error ? (
            <p className="payouts-tab__error">Could not load balance</p>
          ) : (
            <>
              <p className="payouts-tab__balance-amount">
                {formatCurrency(balance.pending, balance.currency)}
              </p>
              <p className="payouts-tab__balance-note">
                Funds being processed, not yet available
              </p>
            </>
          )}
        </div>
      </div>

      <div className="payouts-tab__history">
        <h4 className="payouts-tab__history-title">Payout History</h4>

        {history.isLoading && !history.payouts.length ? (
          <Loading size="regular" description="Loading payouts..." />
        ) : history.error ? (
          <p className="payouts-tab__error">Could not load payout history</p>
        ) : history.payouts.length === 0 ? (
          <div className="payments-empty-state">
            <i className="bx bx-transfer-alt"></i>
            <h4>No payouts yet</h4>
            <p>
              Payouts are sent automatically each week. Once your first payout
              is processed, it will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Arrival</th>
                </tr>
              </thead>
              <tbody>
                {history.payouts.map((payout: any) => (
                  <tr key={payout.id}>
                    <td>
                      {formatDate(payout.createdAt, {
                        displayFormat: "shortMonth",
                      })}
                    </td>
                    <td>
                      {formatCurrency(payout.amount, payout.currency.toUpperCase())}
                    </td>
                    <td>
                      <span
                        className={`payouts-tab__status payouts-tab__status--${payout.status}`}
                      >
                        {STATUS_LABEL[payout.status] ?? payout.status}
                      </span>
                    </td>
                    <td>
                      {formatDate(payout.arrivalDate, {
                        displayFormat: "shortMonth",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            {history.hasMore && (
              <button
                className="btn btn--outline payouts-tab__load-more"
                onClick={history.loadMore}
                disabled={history.isLoading}
              >
                {history.isLoading ? "Loading..." : "Load More"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
