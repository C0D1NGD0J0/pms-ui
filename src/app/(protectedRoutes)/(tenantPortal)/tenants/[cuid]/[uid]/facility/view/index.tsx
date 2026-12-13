import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { Select } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  FacilityOwnerAccount,
  FacilityLeaseAccount,
  FacilityLeaseSummary,
  FacilityLedgerEntry,
} from "@interfaces/facility.interface";

const PAGE_SIZE = 20;

interface TenantFacilityViewProps {
  account: FacilityLeaseAccount | FacilityOwnerAccount | undefined;
  unitOptions: { value: string; label: string }[];
  summary: FacilityLeaseSummary | undefined;
  changeUnit: (puid: string) => void;
  setPage: (page: number) => void;
  // A tenant with an active lease, or an owner whose unit is on the wallet
  hasWallet: boolean;
  selectedPuid: string;
  isUnitOwner: boolean;
  isLoading: boolean;
  page: number;
  cuid: string;
  uid: string;
}

export function TenantFacilityView({
  isUnitOwner,
  selectedPuid,
  unitOptions,
  changeUnit,
  hasWallet,
  isLoading,
  account,
  summary,
  setPage,
  page,
  cuid,
  uid,
}: TenantFacilityViewProps) {
  const t = useTranslations("facility");
  const currency = account?.currency ?? "USD";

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

  const columns: TableColumn<FacilityLedgerEntry>[] = [
    {
      title: t("lease.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) =>
        formatDate(date, { displayFormat: "shortMonth" }),
    },
    {
      title: t("lease.description"),
      dataIndex: "description",
      key: "description",
      render: (description: string, entry) => (
        <div>
          <div>{description}</div>
          <div className="table-secondary-text">
            {t(`entryTypes.${entry.type}`)}
          </div>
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

  // Owners with more than one unit pick which unit's wallet to show
  const unitPicker =
    unitOptions.length > 1 ? (
      <Select
        id="owned-unit"
        name="ownedUnit"
        options={unitOptions}
        value={selectedPuid}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          changeUnit(e.target.value)
        }
      />
    ) : null;

  const header = (
    <>
      <PageHeader
        title={t("tenant.title")}
        subtitle={t("tenant.subtitle")}
        withBreadcrumb={false}
      />
      {unitPicker}
    </>
  );

  if (isLoading) {
    return (
      <div className="page">
        {header}
        <Loading size="regular" />
      </div>
    );
  }

  if (!hasWallet || !account?.enabled) {
    return (
      <div className="page">
        {header}
        <div className="page-content">
          <EmptyState
            icon={{ name: "bx-wallet", variant: "boxicon" }}
            title={t("tenant.offTitle")}
            description={t(
              isUnitOwner
                ? "tenant.ownerOffDescription"
                : "tenant.offDescription"
            )}
          />
        </div>
      </div>
    );
  }

  const paymentsLink = `/tenants/${cuid}/${uid}/payments`;

  return (
    <div className="page">
      {header}

      <div className="page-content">
        {account.status !== "healthy" && (
          <Banner
            type={account.status === "owing" ? "error" : "warning"}
            title={
              account.status === "owing"
                ? t("tenant.owingTitle")
                : t("tenant.lowTitle")
            }
            description={t("tenant.topUpHint")}
            icon="bx-wallet"
          />
        )}

        <CardGrid cols={3}>
          <Card
            label={t("lease.balance")}
            value={formatCurrency(account.balanceInCents, currency)}
            subText={t(`status.${account.status}`)}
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
                ? t("tenant.billedSeparately", {
                    frequency: t(`frequency.${account.billingFrequency}`),
                  })
                : undefined
            }
            icon={<Icon name="bx-calendar" />}
            color="primary"
          />
          <Card
            label={t("property.spent")}
            value={formatCurrency(summary?.spentInCents ?? 0, currency)}
            subText={t("tenant.spentSub")}
            icon={<Icon name="bx-pie-chart-alt-2" />}
          />
        </CardGrid>

        <div className="panel-header-actions">
          <Link href={paymentsLink} className="btn btn-primary">
            <Icon name="bx-credit-card" /> {t("tenant.payTopUp")}
          </Link>
        </div>

        {spendingData.length > 0 && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("tenant.whereItWent") }} />
                <PanelContent>
                  <ChartContainer
                    type="donut"
                    data={spendingData}
                    height={240}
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
      </div>
    </div>
  );
}
