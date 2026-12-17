import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { facilityWalletHref } from "@utils/helpers";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { FACILITY_BALANCE_BADGE_MAP } from "@utils/statusMaps";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  MeterReadingsModal,
  ChargeUnitsModal,
} from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility";
import type {
  FacilityPropertySummary,
  FacilityAttentionUnit,
  FacilityClientSummary,
  FacilityPropertyRow,
} from "@interfaces/facility.interface";

import type { FacilityPageModal } from "../hooks";

interface FacilityViewProps {
  remind: (pid: string, accountId: string) => void;
  remindedIds: string[];
  isReminding: boolean;
  openForProperty: (pid: string, modal: FacilityPageModal) => void;
  selectedProperty: FacilityPropertySummary | undefined;
  summary: FacilityClientSummary | undefined;
  openModal: FacilityPageModal;
  closeModal: () => void;
  selectedPid: string;
  // The PM switched the facility wallet off in account settings
  isSwitchedOff: boolean;
  canCharge: boolean;
  isLoading: boolean;
  cuid: string;
}

export function FacilityView({
  remindedIds,
  isReminding,
  remind,
  selectedProperty,
  openForProperty,
  selectedPid,
  closeModal,
  openModal,
  isLoading,
  isSwitchedOff,
  canCharge,
  summary,
  cuid,
}: FacilityViewProps) {
  const t = useTranslations("facility");
  const currency = summary?.currency ?? "USD";

  const spendingData = useMemo(() => {
    const entries = Object.entries(summary?.spentByCategory ?? {}).filter(
      ([, amount]) => (amount ?? 0) > 0
    );
    const total = entries.reduce((sum, [, amount]) => sum + (amount ?? 0), 0);
    return entries.map(([category, amount]) => ({
      name: t(`categories.${category}`),
      value: total > 0 ? Math.round(((amount ?? 0) / total) * 100) : 0,
      amount: amount ?? 0,
    }));
  }, [summary?.spentByCategory, t]);

  const attentionColumns: TableColumn<FacilityAttentionUnit>[] = [
    {
      title: t("page.property"),
      dataIndex: "propertyName",
      key: "propertyName",
    },
    {
      title: t("property.unit"),
      dataIndex: "unitNumber",
      key: "unitNumber",
      render: (unitNumber: string | null, unit) => (
        <div>
          <div>{unitNumber ?? "—"}</div>
          <div className="table-secondary-text">
            {unit.billedName ?? ""}
            {unit.accountType === "owner" ? ` · ${t("property.owner")}` : ""}
          </div>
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
      render: (status: FacilityAttentionUnit["status"]) => (
        <StatusBadge status={FACILITY_BALANCE_BADGE_MAP[status]}>
          {t(`status.${status}`)}
        </StatusBadge>
      ),
    },
    {
      title: "",
      dataIndex: "accountId",
      key: "actions",
      render: (accountId: string, unit) => {
        const href = facilityWalletHref(cuid, unit.pid, unit);
        const reminded = remindedIds.includes(accountId);
        return (
          <div className="flex-row gap-xs">
            {canCharge && (
              <button
                type="button"
                className="table-action-btn"
                title={reminded ? t("property.reminded") : t("property.remind")}
                onClick={() => remind(unit.pid, accountId)}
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
                  unit.accountType === "owner"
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

  const propertyColumns: TableColumn<FacilityPropertyRow>[] = [
    {
      title: t("page.property"),
      dataIndex: "name",
      key: "name",
      render: (name: string, row) => (
        <Link href={`/properties/${cuid}/${row.pid}?tab=facility`}>{name}</Link>
      ),
    },
    {
      title: t("page.unitsOnWallet"),
      dataIndex: "unitsOnWallet",
      key: "unitsOnWallet",
    },
    {
      title: t("status.owing"),
      dataIndex: "unitsOwing",
      key: "unitsOwing",
    },
    {
      title: t("status.low"),
      dataIndex: "unitsLow",
      key: "unitsLow",
    },
    {
      title: t("property.net"),
      dataIndex: "balanceInCents",
      key: "balanceInCents",
      render: (balance: number) => formatCurrency(balance, currency),
    },
    ...(canCharge
      ? [
          {
            title: "",
            dataIndex: "pid",
            key: "actions",
            render: (pid: string, row: FacilityPropertyRow) => (
              <div className="flex-row gap-xs">
                <Button
                  label={t("actions.chargeUnits")}
                  className="btn btn-outline btn-sm"
                  onClick={() => openForProperty(pid, "charge")}
                  loading={selectedPid === pid && !selectedProperty}
                  disabled={row.unitsOnWallet === 0}
                />
                {row.hasMeteredItem && (
                  <Button
                    label={t("actions.enterReadings")}
                    className="btn btn-outline btn-sm"
                    onClick={() => openForProperty(pid, "readings")}
                    disabled={row.unitsOnWallet === 0}
                  />
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const header = (
    <PageHeader
      title={t("page.title")}
      subtitle={t("page.subtitle")}
      withBreadcrumb={false}
    />
  );

  if (isLoading) {
    return (
      <div className="page">
        {header}
        <Loading size="regular" />
      </div>
    );
  }

  if (isSwitchedOff) {
    return (
      <div className="page">
        {header}
        <div className="page-content">
          <EmptyState
            icon={{ name: "bx-power-off", variant: "boxicon" }}
            title={t("page.switchedOffTitle")}
            description={t("page.switchedOffDescription")}
            action={
              <Link
                href={`/client/${cuid}/account_settings`}
                className="btn btn-primary"
              >
                {t("page.goToSettings")}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (!summary || summary.properties.length === 0) {
    return (
      <div className="page">
        {header}
        <div className="page-content">
          <EmptyState
            icon={{ name: "bx-wallet", variant: "boxicon" }}
            title={t("page.emptyTitle")}
            description={t("page.emptyDescription")}
            action={
              <Link href={`/properties/${cuid}`} className="btn btn-primary">
                {t("page.goToProperties")}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const items = selectedProperty?.settings?.items ?? [];

  return (
    <div className="page">
      {header}

      {selectedProperty && (
        <>
          <ChargeUnitsModal
            cuid={cuid}
            pid={selectedPid}
            items={items}
            units={selectedProperty.units}
            currency={selectedProperty.currency}
            isOpen={openModal === "charge"}
            onClose={closeModal}
          />
          <MeterReadingsModal
            cuid={cuid}
            pid={selectedPid}
            items={items}
            currency={selectedProperty.currency}
            isOpen={openModal === "readings"}
            onClose={closeModal}
          />
        </>
      )}

      <div className="page-content">
        <CardGrid cols={4}>
          <Card
            label={t("property.collected")}
            value={formatCurrency(summary.toppedUpInCents, currency)}
            subText={t("property.collectedSub")}
            icon={<Icon name="bx-down-arrow-circle" />}
            color="success"
          />
          <Card
            label={t("property.spent")}
            value={formatCurrency(summary.spentInCents, currency)}
            subText={t("property.spentSub")}
            icon={<Icon name="bx-up-arrow-circle" />}
            color="primary"
          />
          <Card
            label={t("property.net")}
            value={formatCurrency(
              summary.toppedUpInCents - summary.spentInCents,
              currency
            )}
            subText={t("property.netSub")}
            icon={<Icon name="bx-wallet" />}
            color="info"
          />
          <Card
            label={t("property.unitsOwing")}
            value={summary.unitsOwing}
            subText={t("property.unitsOwingSub", {
              total: summary.unitsOnWallet,
            })}
            icon={<Icon name="bx-error-circle" />}
            color={summary.unitsOwing > 0 ? "danger" : "default"}
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table
                columns={attentionColumns}
                dataSource={summary.attention}
                rowKey="accountId"
                withHeader={true}
                headerTitle={t("page.needsAttention")}
                tableVariant="alt-2"
                emptyText={t("page.allHealthy")}
              />
            </Panel>
          </PanelsWrapper>
        </div>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table
                columns={propertyColumns}
                dataSource={summary.properties}
                rowKey="pid"
                withHeader={true}
                headerTitle={t("page.properties")}
                tableVariant="alt-2"
              />
            </Panel>
          </PanelsWrapper>
        </div>

        {spendingData.length > 0 && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader
                  header={{ title: t("property.spendingByCategory") }}
                />
                <PanelContent>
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
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}
      </div>
    </div>
  );
}
