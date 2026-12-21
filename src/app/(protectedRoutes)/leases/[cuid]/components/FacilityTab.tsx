"use client";

import { Icon } from "@components/Icon";
import React, { useState } from "react";
import { Table } from "@components/Table";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import type { FacilityWalletTarget } from "@interfaces/facility.interface";
import { useSettleFacilityWallet, useFacilityWallet } from "@hooks/useFacility";
import { FacilityLedgerTable, FacilityBalanceCard } from "@components/Facility";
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
  // The lease has ended (or the owner's billing is off), so the wallet can be settled
  hasEnded: boolean;
  // A lease wallet ({ luid }) or an outside owner's wallet ({ puid })
  wallet: FacilityWalletTarget;
  cuid: string;
}

export function FacilityTab({
  canManage,
  hasEnded,
  cuid,
  wallet,
}: FacilityTabProps) {
  const t = useTranslations("facility");
  const { confirm } = useNotification();
  const [page, setPage] = useState(1);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const { data: account, isLoading } = useFacilityWallet(cuid, wallet, {
    page,
  });
  const { mutate: settle, isPending: isSettling } = useSettleFacilityWallet(
    cuid,
    wallet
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
      onConfirm: () => settle(currency),
    });

  return (
    <>
      <AdjustFacilityBalanceModal
        cuid={cuid}
        wallet={wallet}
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
        <FacilityBalanceCard
          balanceInCents={account.balanceInCents}
          status={account.status}
          currency={currency}
          showBadge
          note={
            account.settledAt
              ? t("lease.settledOn", {
                  date: formatDate(account.settledAt, {
                    displayFormat: "shortMonth",
                  }),
                })
              : undefined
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
          subText={t("lease.alertBelowSub")}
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
            <FacilityLedgerTable
              audience="staff"
              entries={account.entries}
              currency={currency}
              page={page}
              total={account.pagination?.total ?? account.entries.length}
              onPageChange={setPage}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
}
