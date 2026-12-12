"use client";

import { Icon } from "@components/Icon";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { useNotification } from "@hooks/useNotification";
import { FACILITY_BALANCE_BADGE_MAP } from "@utils/statusMaps";
import type { FacilityLedgerEntry } from "@interfaces/facility.interface";
import {
  useLeaseFacilityAccount,
  useSettleFacilityWallet,
} from "@hooks/useFacility";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { AdjustFacilityBalanceModal } from "./AdjustFacilityBalanceModal";

interface FacilityTabProps {
  // Managers and above adjust balances and settle at move-out
  canManage: boolean;
  // The lease has ended, so the wallet can be settled
  hasEnded: boolean;
  cuid: string;
  luid: string;
}

const PAGE_SIZE = 20;

export function FacilityTab({
  canManage,
  hasEnded,
  cuid,
  luid,
}: FacilityTabProps) {
  const t = useTranslations("facility");
  const { confirm } = useNotification();
  const [page, setPage] = useState(1);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const { data: account, isLoading } = useLeaseFacilityAccount(
    cuid,
    luid,
    page
  );
  const { mutate: settle, isPending: isSettling } = useSettleFacilityWallet(
    cuid,
    luid,
    account?.currency ?? "USD"
  );

  if (isLoading) {
    return <Loading size="regular" />;
  }

  if (!account?.enabled) {
    return (
      <EmptyState
        icon={{ name: "bx-wallet", variant: "boxicon" }}
        title={t("lease.offTitle")}
        description={t("lease.offDescription")}
      />
    );
  }

  const currency = account.currency;
  const canSettle = canManage && hasEnded && !account.settledAt;

  const handleSettle = () =>
    confirm({
      title: t("lease.settleTitle"),
      message: t("lease.settleMessage", {
        balance: formatCurrency(account.balanceInCents, currency),
      }),
      confirmText: t("lease.settle"),
      type: "warning",
      onConfirm: () => settle(undefined),
    });

  const columns: TableColumn<FacilityLedgerEntry>[] = [
    {
      title: t("lease.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) =>
        formatDate(date, { displayFormat: "shortMonth" }),
    },
    {
      title: t("lease.type"),
      dataIndex: "type",
      key: "type",
      render: (type: FacilityLedgerEntry["type"]) => t(`entryTypes.${type}`),
    },
    {
      title: t("lease.description"),
      dataIndex: "description",
      key: "description",
      render: (description: string, entry) => (
        <div>
          <div>{description}</div>
          {entry.reason && (
            <div className="table-secondary-text">{entry.reason}</div>
          )}
          {entry.meterReading?.photo?.url && (
            <a
              href={entry.meterReading.photo.url}
              target="_blank"
              rel="noreferrer"
            >
              {t("readings.viewPhoto")}
            </a>
          )}
        </div>
      ),
    },
    {
      title: t("lease.amount"),
      dataIndex: "amountInCents",
      key: "amountInCents",
      render: (amount: number) => (
        <span className="payment-amount">
          {amount > 0 ? "+" : ""}
          {formatCurrency(amount, currency)}
        </span>
      ),
    },
  ];

  return (
    <>
      <AdjustFacilityBalanceModal
        cuid={cuid}
        luid={luid}
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
      />

      {canManage && (
        <div className="panel-header-actions">
          <Button
            label={t("lease.adjust.title")}
            className="btn btn-default"
            onClick={() => setIsAdjustOpen(true)}
            icon={<Icon name="bx-slider-alt" />}
          />
          {canSettle && (
            <Button
              label={t("lease.settle")}
              className="btn btn-primary"
              onClick={handleSettle}
              loading={isSettling}
              disabled={isSettling}
              icon={<Icon name="bx-check-circle" />}
            />
          )}
        </div>
      )}

      <CardGrid cols={3}>
        <Card
          label={t("lease.balance")}
          value={formatCurrency(account.balanceInCents, currency)}
          description={
            <StatusBadge status={FACILITY_BALANCE_BADGE_MAP[account.status]}>
              {t(`status.${account.status}`)}
            </StatusBadge>
          }
          icon={<Icon name="bx-wallet" />}
          color={
            account.status === "owing"
              ? "danger"
              : account.status === "low"
                ? "warning"
                : "success"
          }
        />
        <Card
          label={t("lease.topUpPerPeriod")}
          value={formatCurrency(account.topUpPerPeriodInCents, currency)}
          subText={
            account.billingFrequency
              ? t(`frequency.${account.billingFrequency}`)
              : undefined
          }
          icon={<Icon name="bx-calendar" />}
          color="primary"
        />
        <Card
          label={t("lease.alertBelow")}
          value={formatCurrency(account.lowBalanceThresholdInCents, currency)}
          subText={
            account.settledAt
              ? t("lease.settledOn", {
                  date: formatDate(account.settledAt, {
                    displayFormat: "shortMonth",
                  }),
                })
              : t("lease.alertBelowSub")
          }
          icon={<Icon name="bx-bell" />}
        />
      </CardGrid>

      {account.items.length > 0 && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("lease.items") }} />
              <PanelContent>
                <Table
                  columns={[
                    {
                      title: t("settings.name"),
                      dataIndex: "name",
                      key: "name",
                    },
                    {
                      title: t("settings.kind"),
                      dataIndex: "kind",
                      key: "kind",
                      render: (kind: string) => t(`kinds.${kind}`),
                    },
                    {
                      title: t("settings.amount"),
                      dataIndex: "amountInCents",
                      key: "amountInCents",
                      render: (amount: number) =>
                        formatCurrency(amount, currency),
                    },
                  ]}
                  dataSource={account.items}
                  rowKey="key"
                  pagination={false}
                />
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table
              columns={columns}
              dataSource={account.entries}
              rowKey="fleuid"
              withHeader={true}
              headerTitle={t("lease.activity")}
              tableVariant="alt-2"
              emptyText={t("lease.noActivity")}
              pagination={{
                current: page,
                pageSize: PAGE_SIZE,
                total: account.pagination?.total ?? account.entries.length,
                onChange: setPage,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
}
