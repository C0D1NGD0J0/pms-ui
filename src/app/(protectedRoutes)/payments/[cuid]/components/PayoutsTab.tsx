"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency, formatDate } from "@utils/index";
import { PAYOUT_STATUS_LABEL as STATUS_LABEL } from "@utils/statusMaps";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayoutBalance, usePayoutHistory } from "../hooks/usePayouts";

interface PayoutsTabProps {
  cuid: string;
}

export const PayoutsTab: React.FC<PayoutsTabProps> = ({ cuid }) => {
  const t = useTranslations("payments");
  const { user } = useAuth();
  const pp = user?.paymentProcessor;
  const isConnected = pp?.isSetup && pp?.chargesEnabled;
  const balance = usePayoutBalance(cuid);
  const history = usePayoutHistory(cuid);

  if (!isConnected) {
    return (
      <div className="payouts-tab">
        <EmptyState
          icon={{ name: "bx-transfer-alt", variant: "boxicon" }}
          title={t("payouts.gatewayNotSetup")}
          description={t("payouts.gatewayNotSetupDesc")}
          action={
            <Link
              href={`/client/${cuid}/account_settings?activeTab=payment`}
              className="btn btn-primary"
            >
              <Icon name="bx-cog" /> {t("payouts.setupPayments")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="payouts-tab">
      <div className="payouts-tab__balances">
        <div className="payouts-tab__balance-card">
          <p className="payouts-tab__balance-label">
            {t("payouts.availableBalance")}
          </p>
          {balance.isLoading ? (
            <Loading />
          ) : balance.error ? (
            <p className="payouts-tab__error">Could not load balance</p>
          ) : (
            <>
              <p className="payouts-tab__balance-amount">
                {formatCurrency(balance.available, balance.currency)}
              </p>
              <p className="payouts-tab__balance-note">
                {t("payouts.settlementNote")}
              </p>
            </>
          )}
        </div>

        <div className="payouts-tab__balance-card payouts-tab__balance-card--pending">
          <p className="payouts-tab__balance-label">
            {t("payouts.pendingBalance")}
          </p>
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
                {t("payouts.fundsProcessing")}
              </p>
            </>
          )}
        </div>
      </div>

      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: t("payouts.payoutSchedule") }} />
          <PanelContent>
            <p className="payouts-tab__schedule-info">
              <Icon name="bx-info-circle" />
              {t("payouts.scheduleNote")}
            </p>
          </PanelContent>
        </Panel>
      </PanelsWrapper>

      <div className="payouts-tab__history">
        <h4 className="payouts-tab__history-title">
          {t("payouts.payoutHistory")}
        </h4>

        {history.isLoading && !history.payouts.length ? (
          <Loading size="regular" description="Loading payouts..." />
        ) : history.error ? (
          <p className="payouts-tab__error">Could not load payout history</p>
        ) : history.payouts.length === 0 ? (
          <div className="payments-empty-state">
            <Icon name="bx-transfer-alt" />
            <h4>{t("payouts.noPayouts")}</h4>
            <p>{t("payouts.noPayoutsDesc")}</p>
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
                        {formatCurrency(
                          payout.amount,
                          payout.currency.toUpperCase()
                        )}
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
                className="btn btn-outline payouts-tab__load-more"
                onClick={history.loadMore}
                disabled={history.isLoading}
              >
                {history.isLoading ? "Loading..." : t("payouts.loadMore")}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
