"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import React, { useEffect, useState } from "react";
import { EmptyState } from "@components/EmptyState";
import { Button, Select } from "@components/FormElements";
import { formatCurrency, formatDate } from "@utils/index";
import { type Weekday, WEEKDAYS } from "@interfaces/payment.interface";
import { PAYOUT_STATUS_LABEL as STATUS_LABEL } from "@utils/statusMaps";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { usePayoutAccount } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePayoutBankAccount";

import { PayoutCard } from "./PayoutCard";
import {
  usePayoutSchedule,
  useInstantPayout,
  usePayoutBalance,
  usePayoutHistory,
} from "../hooks/usePayouts";

interface PayoutsTabProps {
  cuid: string;
}

export const PayoutsTab: React.FC<PayoutsTabProps> = ({ cuid }) => {
  const t = useTranslations("payments");
  const { user } = useAuth();
  const pp = user?.paymentProcessor;
  const isConnected = pp?.isSetup && pp?.chargesEnabled;
  // Nigerian accounts are paid straight to a bank account; balance and history are Stripe views
  const isBankPayout = pp?.provider === "paystack";
  const bankPayout = usePayoutAccount(cuid, isBankPayout && !!isConnected);
  const balance = usePayoutBalance(cuid, !isBankPayout);
  const history = usePayoutHistory(cuid, !isBankPayout);
  const schedule = usePayoutSchedule(cuid, !isBankPayout);
  const instantPayout = useInstantPayout(cuid);

  const savedWeekday = schedule.schedule?.weeklyAnchor as Weekday | undefined;
  const [weekday, setWeekday] = useState<Weekday>(savedWeekday ?? "monday");
  useEffect(() => {
    if (savedWeekday) setWeekday(savedWeekday);
  }, [savedWeekday]);
  // An older daily/monthly schedule from before weekly-only still needs one save
  const isScheduleWeekly = schedule.schedule?.interval === "weekly";
  const canSaveSchedule =
    !schedule.isSaving && (!isScheduleWeekly || weekday !== savedWeekday);

  const weekdayOptions = WEEKDAYS.map((day) => ({
    value: day,
    label: t(`payouts.weekdays.${day}`),
  }));
  const instant = balance.instant;

  if (isConnected && isBankPayout) {
    return (
      <div className="payouts-tab">
        <EmptyState
          icon={{ name: "bx-building-house", variant: "boxicon" }}
          title={t("payouts.bankPayoutTitle")}
          description={t("payouts.bankPayoutDesc", {
            last4: bankPayout.account?.bank?.accountNumberLast4 ?? "••••",
          })}
          action={
            <Link
              href={`/client/${cuid}/account_settings?activeTab=payment`}
              className="btn btn-outline"
            >
              <Icon name="bx-edit-alt" /> {t("payoutAccount.change")}
            </Link>
          }
        />
      </div>
    );
  }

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

      {instant?.eligible && (
        <PayoutCard
          quote={instant}
          isProcessing={instantPayout.isPending}
          onConfirm={instantPayout.requestInstantPayout}
        />
      )}
      {instant && !instant.eligible && instant.reason && (
        <p className="payouts-tab__schedule-info">
          <Icon name="bx-info-circle" />
          {t("payouts.instantUnavailable", {
            reason: t(`payouts.instantReasons.${instant.reason}`),
          })}
        </p>
      )}

      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: t("payouts.payoutSchedule") }} />
          <PanelContent>
            <div className="payouts-tab__schedule">
              <p className="payouts-tab__schedule-info">
                <Icon name="bx-info-circle" />
                {t("payouts.scheduleNote")}
              </p>
              <div className="payouts-tab__schedule-row">
                <div className="payouts-tab__schedule-field">
                  <label htmlFor="payoutWeekday">
                    {t("payouts.payoutDay")}
                  </label>
                  <Select
                    id="payoutWeekday"
                    name="payoutWeekday"
                    value={weekday}
                    options={weekdayOptions}
                    disabled={schedule.isLoading || schedule.isSaving}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setWeekday(e.target.value as Weekday)
                    }
                  />
                </div>
              </div>
              <Button
                label={t("payouts.saveSchedule")}
                className="btn btn-primary btn-sm"
                onClick={() => schedule.saveSchedule(weekday)}
                disabled={!canSaveSchedule}
                loading={schedule.isSaving}
              />
            </div>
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
                        {payout.method === "instant" && (
                          <>
                            <span className="payouts-tab__method">
                              {t("payouts.instantBadge")}
                            </span>
                            {!!payout.applicationFeeAmount && (
                              <div className="payouts-tab__fee">
                                {t("payouts.instantFeePaid", {
                                  fee: formatCurrency(
                                    payout.applicationFeeAmount,
                                    payout.currency.toUpperCase()
                                  ),
                                })}
                              </div>
                            )}
                          </>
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
