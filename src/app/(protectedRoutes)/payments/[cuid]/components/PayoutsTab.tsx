"use client";

import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import React, { useEffect, useState } from "react";
import { Button, Select } from "@components/FormElements";
import { formatCurrency, formatDate } from "@utils/index";
import { PAYOUT_STATUS_LABEL as STATUS_LABEL } from "@utils/statusMaps";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import {
  usePayoutSchedule,
  usePayoutBalance,
  usePayoutHistory,
} from "../hooks/usePayouts";

interface PayoutsTabProps {
  cuid: string;
}

const INTERVAL_OPTIONS = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
];

const WEEKLY_ANCHOR_OPTIONS = [
  { label: "Monday", value: "monday" },
  { label: "Tuesday", value: "tuesday" },
  { label: "Wednesday", value: "wednesday" },
  { label: "Thursday", value: "thursday" },
  { label: "Friday", value: "friday" },
  { label: "Saturday", value: "saturday" },
  { label: "Sunday", value: "sunday" },
];

export const PayoutsTab: React.FC<PayoutsTabProps> = ({ cuid }) => {
  const t = useTranslations("payments");
  const balance = usePayoutBalance(cuid);
  const history = usePayoutHistory(cuid);
  const {
    schedule,
    isLoading: scheduleLoading,
    isSaving,
    saveSchedule,
  } = usePayoutSchedule(cuid);

  const [interval, setInterval] = useState<"daily" | "weekly" | "monthly">(
    "weekly"
  );
  const [weeklyAnchor, setWeeklyAnchor] = useState("monday");

  useEffect(() => {
    if (schedule) {
      setInterval(schedule.interval ?? "weekly");
      setWeeklyAnchor(schedule.weeklyAnchor ?? "monday");
    }
  }, [schedule]);

  const handleSaveSchedule = () => {
    saveSchedule({
      interval,
      weeklyAnchor: interval === "weekly" ? weeklyAnchor : undefined,
    });
  };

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
              <p className="payouts-tab__balance-currency">
                {balance.currency}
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

      <div className="payouts-tab__schedule">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("payouts.payoutSchedule") }} />
            <PanelContent>
              {scheduleLoading ? (
                <Loading size="regular" description="Loading schedule..." />
              ) : (
                <div className="payouts-tab__schedule-form">
                  <div className="payouts-tab__schedule-row">
                    <div className="payouts-tab__schedule-field">
                      <label className="form-label" htmlFor="payout-interval">
                        {t("payouts.frequency")}
                      </label>
                      <Select
                        id="payout-interval"
                        name="payout-interval"
                        value={interval}
                        options={INTERVAL_OPTIONS}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                          setInterval(
                            e.target.value as "daily" | "weekly" | "monthly"
                          )
                        }
                        disabled={isSaving}
                      />
                    </div>

                    {interval === "weekly" && (
                      <div className="payouts-tab__schedule-field">
                        <label className="form-label" htmlFor="payout-anchor">
                          {t("payouts.payoutDay")}
                        </label>
                        <Select
                          id="payout-anchor"
                          name="payout-anchor"
                          value={weeklyAnchor}
                          options={WEEKLY_ANCHOR_OPTIONS}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                            setWeeklyAnchor(e.target.value)
                          }
                          disabled={isSaving}
                        />
                      </div>
                    )}
                  </div>

                  <Button
                    label={t("payouts.saveSchedule")}
                    loadingText="Saving..."
                    className="btn btn-primary"
                    onClick={handleSaveSchedule}
                    disabled={isSaving}
                    loading={isSaving}
                    icon={<Icon name="bx-save" />}
                  />
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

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
