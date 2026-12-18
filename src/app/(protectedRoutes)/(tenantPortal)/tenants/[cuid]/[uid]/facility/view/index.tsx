import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { CardGrid, Card } from "@components/Cards";
import { formatCurrency } from "@utils/currencyMapper";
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
} from "@interfaces/facility.interface";
import {
  FacilitySpendingDonut,
  FacilityBalanceCard,
  FacilityLedgerTable,
  useFacilitySpending,
  OwnerUnitPage,
} from "@components/Facility";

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
  const spendingData = useFacilitySpending(summary?.spentByCategory);

  return (
    <OwnerUnitPage
      title={t("tenant.title")}
      subtitle={t("tenant.subtitle")}
      unitOptions={unitOptions}
      selectedPuid={selectedPuid}
      changeUnit={changeUnit}
      isLoading={isLoading}
      isEmpty={!hasWallet || !account?.enabled}
      empty={{
        icon: "bx-wallet",
        title: t("tenant.offTitle"),
        description: t(
          isUnitOwner ? "tenant.ownerOffDescription" : "tenant.offDescription"
        ),
      }}
    >
      {account && (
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
            <FacilityBalanceCard
              balanceInCents={account.balanceInCents}
              status={account.status}
              currency={currency}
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
            <Link
              href={`/tenants/${cuid}/${uid}/payments`}
              className="btn btn-primary"
            >
              <Icon name="bx-credit-card" /> {t("tenant.payTopUp")}
            </Link>
          </div>

          {spendingData.length > 0 && (
            <div className="flex-row">
              <PanelsWrapper>
                <Panel variant="alt-2">
                  <PanelHeader header={{ title: t("tenant.whereItWent") }} />
                  <PanelContent>
                    <FacilitySpendingDonut
                      data={spendingData}
                      currency={currency}
                      height={240}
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
                  audience="resident"
                  entries={account.entries}
                  currency={currency}
                  page={page}
                  total={account.pagination?.total ?? account.entries.length}
                  onPageChange={setPage}
                />
              </Panel>
            </PanelsWrapper>
          </div>
        </div>
      )}
    </OwnerUnitPage>
  );
}
