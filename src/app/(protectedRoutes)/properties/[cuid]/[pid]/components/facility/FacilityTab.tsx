"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { facilityWalletHref } from "@utils/helpers";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { FACILITY_BALANCE_BADGE_MAP } from "@utils/statusMaps";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  useSendFacilityReminder,
  usePropertyFacility,
} from "@hooks/useFacility";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  FacilityUnitBalance,
  FacilityChargeRound,
} from "@interfaces/facility.interface";
import {
  FACILITY_SETTINGS_DEPARTMENTS,
  FACILITY_CHARGE_DEPARTMENTS,
} from "@utils/permissions";

import { ChargeUnitsModal } from "./ChargeUnitsModal";
import { ChargeRoundsPanel } from "./ChargeRoundsPanel";
import { MeterReadingsModal } from "./MeterReadingsModal";
import { FacilitySettingsModal } from "./FacilitySettingsModal";

interface FacilityTabProps {
  cuid: string;
  pid: string;
}

type OpenModal = "settings" | "charge" | "readings" | null;

export function FacilityTab({ cuid, pid }: FacilityTabProps) {
  const t = useTranslations("facility");
  const permission = useUnifiedPermissions();
  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const { data, isLoading } = usePropertyFacility(cuid, pid);
  const [editingRound, setEditingRound] = useState<FacilityChargeRound | null>(
    null
  );
  // Wallets reminded this visit, so a second click can't send a duplicate push
  const [remindedIds, setRemindedIds] = useState<string[]>([]);
  const { mutate: sendReminder, isPending: isReminding } =
    useSendFacilityReminder(cuid);

  const closeModal = () => {
    setOpenModal(null);
    setEditingRound(null);
  };

  const openRoundEditor = (round: FacilityChargeRound) => {
    setEditingRound(round);
    setOpenModal("charge");
  };

  const remind = (accountId: string) =>
    sendReminder(
      { pid, accountId },
      {
        onSuccess: () => setRemindedIds((ids) => [...ids, accountId]),
      }
    );

  const canEditSettings =
    permission.isManagerOrAbove ||
    permission.inDepartment(FACILITY_SETTINGS_DEPARTMENTS);
  const canCharge =
    permission.isManagerOrAbove ||
    permission.inDepartment(FACILITY_CHARGE_DEPARTMENTS);

  const currency = data?.currency ?? "USD";
  const items = data?.settings?.items ?? [];
  const units = data?.units ?? [];
  const hasMeteredItem = items.some((item) => item.kind === "metered");

  const spendingData = useMemo(() => {
    const entries = Object.entries(data?.spentByCategory ?? {}).filter(
      ([, amount]) => (amount ?? 0) > 0
    );
    const total = entries.reduce((sum, [, amount]) => sum + (amount ?? 0), 0);
    return entries.map(([category, amount]) => ({
      name: t(`categories.${category}`),
      value: total > 0 ? Math.round(((amount ?? 0) / total) * 100) : 0,
      amount: amount ?? 0,
    }));
  }, [data?.spentByCategory, t]);

  const columns: TableColumn<FacilityUnitBalance>[] = [
    {
      title: t("property.unit"),
      dataIndex: "unitNumber",
      key: "unitNumber",
      render: (unitNumber: string | null) => unitNumber ?? "—",
    },
    {
      title: t("property.billedTo"),
      dataIndex: "billedName",
      key: "billedName",
      render: (billedName: string | null, row) => (
        <div>
          <div>{billedName ?? "—"}</div>
          {row.accountType === "owner" && (
            <div className="table-secondary-text">{t("property.owner")}</div>
          )}
        </div>
      ),
    },
    {
      title: t("property.balance"),
      dataIndex: "balanceInCents",
      key: "balanceInCents",
      render: (balance: number) => (
        <span className="payment-amount">
          {formatCurrency(balance, currency)}
        </span>
      ),
    },
    {
      title: t("property.status"),
      dataIndex: "status",
      key: "status",
      render: (status: FacilityUnitBalance["status"]) => (
        <StatusBadge status={FACILITY_BALANCE_BADGE_MAP[status]}>
          {t(`status.${status}`)}
        </StatusBadge>
      ),
    },
    {
      title: "",
      dataIndex: "accountId",
      key: "actions",
      render: (accountId: string, row) => {
        const href = facilityWalletHref(cuid, pid, row);
        const canRemind = canCharge && row.status !== "healthy";
        const reminded = remindedIds.includes(accountId);
        return (
          <div className="flex-row gap-xs">
            {canRemind && (
              <button
                type="button"
                className="table-action-btn"
                title={reminded ? t("property.reminded") : t("property.remind")}
                onClick={() => remind(accountId)}
                disabled={reminded || isReminding}
              >
                <Icon name={reminded ? "bx-check" : "bx-bell"} />
              </button>
            )}
            {href && (
              <Link
                href={href}
                className="table-action-btn"
                title={
                  row.accountType === "owner"
                    ? t("property.viewUnit")
                    : t("property.viewLease")
                }
              >
                <Icon name="bx-chevron-right" />
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  if (isLoading) {
    return <Loading size="regular" />;
  }

  const modals = (
    <>
      <FacilitySettingsModal
        cuid={cuid}
        pid={pid}
        settings={data?.settings ?? null}
        isOpen={openModal === "settings"}
        onClose={closeModal}
      />
      <ChargeUnitsModal
        editingRound={editingRound}
        cuid={cuid}
        pid={pid}
        items={items}
        units={units}
        currency={currency}
        isOpen={openModal === "charge"}
        onClose={closeModal}
      />
      <MeterReadingsModal
        cuid={cuid}
        pid={pid}
        items={items}
        currency={currency}
        isOpen={openModal === "readings"}
        onClose={closeModal}
      />
    </>
  );

  if (items.length === 0) {
    return (
      <>
        {modals}
        <EmptyState
          icon={{ name: "bx-wallet", variant: "boxicon" }}
          title={t("property.notSetUpTitle")}
          description={
            canEditSettings
              ? t("property.notSetUpDescription")
              : t("property.notSetUpReadOnly")
          }
          action={
            canEditSettings && (
              <Button
                label={t("property.setUp")}
                className="btn btn-primary"
                onClick={() => setOpenModal("settings")}
                icon={<Icon name="bx-cog" />}
              />
            )
          }
        />
      </>
    );
  }

  const toppedUp = data?.toppedUpInCents ?? 0;
  const spent = data?.spentInCents ?? 0;

  return (
    <>
      {modals}

      <div className="panel-header-actions">
        {canEditSettings && (
          <Button
            label={t("actions.settings")}
            className="btn btn-default"
            onClick={() => setOpenModal("settings")}
            icon={<Icon name="bx-cog" />}
          />
        )}
        {canCharge && hasMeteredItem && (
          <Button
            label={t("actions.enterReadings")}
            className="btn btn-default"
            onClick={() => setOpenModal("readings")}
            icon={<Icon name="bx-tachometer" />}
          />
        )}
        {canCharge && (
          <Button
            label={t("actions.chargeUnits")}
            className="btn btn-primary"
            onClick={() => setOpenModal("charge")}
            icon={<Icon name="bx-plus" />}
          />
        )}
      </div>

      <CardGrid cols={4}>
        <Card
          label={t("property.collected")}
          value={formatCurrency(toppedUp, currency)}
          subText={t("property.collectedSub")}
          icon={<Icon name="bx-down-arrow-circle" />}
          color="success"
        />
        <Card
          label={t("property.spent")}
          value={formatCurrency(spent, currency)}
          subText={t("property.spentSub")}
          icon={<Icon name="bx-up-arrow-circle" />}
          color="primary"
        />
        <Card
          label={t("property.net")}
          value={formatCurrency(toppedUp - spent, currency)}
          subText={t("property.netSub")}
          icon={<Icon name="bx-wallet" />}
          color="info"
        />
        <Card
          label={t("property.unitsOwing")}
          value={data?.unitsOwing ?? 0}
          subText={t("property.unitsOwingSub", { total: units.length })}
          icon={<Icon name="bx-error-circle" />}
          color={(data?.unitsOwing ?? 0) > 0 ? "danger" : "default"}
        />
      </CardGrid>

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("property.spendingByCategory") }} />
            <PanelContent>
              {spendingData.length === 0 ? (
                <EmptyState
                  type="info"
                  description={t("property.noSpending")}
                />
              ) : (
                <ChartContainer
                  type="donut"
                  data={spendingData}
                  height={260}
                  colors={DEFAULT_COLOR_ARRAY}
                  showLegend={true}
                  legend={spendingData.map((item, index) => ({
                    name: `${item.name} · ${formatCurrency(item.amount, currency)}`,
                    color:
                      DEFAULT_COLOR_ARRAY[index % DEFAULT_COLOR_ARRAY.length],
                  }))}
                  chartProps={{
                    donutchart: {
                      showTotal: false,
                      showTooltip: true,
                      innerRadius: "55%",
                      outerRadius: "80%",
                    },
                  }}
                />
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table
              columns={columns}
              dataSource={units}
              rowKey="accountId"
              withHeader={true}
              headerTitle={t("property.unitBalances")}
              tableVariant="alt-2"
              emptyText={t("property.noUnits")}
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <ChargeRoundsPanel
        cuid={cuid}
        pid={pid}
        items={items}
        currency={currency}
        canEdit={canEditSettings}
        onEdit={openRoundEditor}
      />
    </>
  );
}
