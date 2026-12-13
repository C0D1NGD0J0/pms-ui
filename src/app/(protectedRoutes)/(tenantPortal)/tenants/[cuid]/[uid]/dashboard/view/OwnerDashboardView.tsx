import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { ListItem } from "@components/ListItem";
import { formatDate } from "@utils/dateFormatter";
import { Select } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import type { PaymentListItem } from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  FacilityOwnerAccount,
  FacilityLedgerEntry,
  OwnedUnit,
} from "@interfaces/facility.interface";

interface OwnerDashboardViewProps {
  unitOptions: { value: string; label: string }[];
  account: FacilityOwnerAccount | undefined;
  nextBill: PaymentListItem | undefined;
  recentEntries: FacilityLedgerEntry[];
  changeUnit: (puid: string) => void;
  unit: OwnedUnit | undefined;
  selectedPuid: string;
  isLoading: boolean;
  cuid: string;
  uid: string;
}

export function OwnerDashboardView({
  recentEntries,
  selectedPuid,
  unitOptions,
  changeUnit,
  isLoading,
  nextBill,
  account,
  unit,
  cuid,
  uid,
}: OwnerDashboardViewProps) {
  const t = useTranslations("ownerPortal.dashboard");
  const tFacility = useTranslations("facility");
  const portal = `/tenants/${cuid}/${uid}`;
  const unitLabel = unit
    ? [unit.property.name, unit.unitNumber].filter(Boolean).join(" · ")
    : "";

  const header = (
    <>
      <PageHeader
        title={t("title")}
        subtitle={unitLabel ? t("subtitle", { unit: unitLabel }) : undefined}
        withBreadcrumb={false}
      />
      {unitOptions.length > 1 && (
        <Select
          id="owned-unit"
          name="ownedUnit"
          options={unitOptions}
          value={selectedPuid}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            changeUnit(e.target.value)
          }
        />
      )}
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

  if (!unit) {
    return (
      <div className="page">
        {header}
        <div className="page-content">
          <EmptyState
            icon={{ name: "bx-building-house", variant: "boxicon" }}
            title={t("noUnitTitle")}
            description={t("noUnitDescription")}
          />
        </div>
      </div>
    );
  }

  const currency = account?.currency ?? unit.facility.currency ?? "USD";
  const manager = unit.property.manager;

  return (
    <div className="page">
      {header}
      <div className="page-content">
        <CardGrid cols={3}>
          {account && (
            <Card
              label={t("wallet")}
              value={formatCurrency(account.balanceInCents, currency)}
              subText={tFacility(`status.${account.status}`)}
              icon={<Icon name="bx-wallet" />}
              color={
                account.status === "owing"
                  ? "danger"
                  : account.status === "low"
                    ? "warning"
                    : "success"
              }
            />
          )}
          <Card
            label={t("nextBill")}
            value={
              nextBill
                ? formatCurrency(
                    nextBill.baseAmount,
                    nextBill.currency ?? currency
                  )
                : t("noBill")
            }
            subText={
              nextBill
                ? t("dueOn", {
                    date: formatDate(nextBill.dueDate, {
                      displayFormat: "shortMonth",
                    }),
                  })
                : undefined
            }
            icon={<Icon name="bx-receipt" />}
            color={nextBill?.status === "overdue" ? "danger" : "primary"}
          />
        </CardGrid>

        <div className="panel-header-actions">
          {nextBill && (
            <Link
              href={`${portal}/payments/${nextBill.pytuid}`}
              className="btn btn-primary"
            >
              <Icon name="bx-credit-card" /> {t("viewBill")}
            </Link>
          )}
          <Link
            href={`${portal}/service-requests/new`}
            className="btn btn-default"
          >
            <Icon name="bx-wrench" /> {t("reportIssue")}
          </Link>
        </div>

        <PanelsWrapper>
          {account && (
            <Panel>
              <PanelHeader
                header={{ title: t("recentActivity") }}
                customFilters={
                  <Link href={`${portal}/facility`}>{t("viewWallet")}</Link>
                }
              />
              <PanelContent>
                {recentEntries.length > 0 ? (
                  <div className="info-list">
                    {recentEntries.map((entry) => (
                      <ListItem
                        key={entry.fleuid}
                        variant="info"
                        icon={entry.amountInCents > 0 ? "bx-plus" : "bx-minus"}
                        title={entry.description}
                        subtitle={`${formatDate(entry.createdAt, {
                          displayFormat: "shortMonth",
                        })} · ${entry.amountInCents > 0 ? "+" : ""}${formatCurrency(
                          entry.amountInCents,
                          currency
                        )}`}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">{t("noActivity")}</p>
                )}
              </PanelContent>
            </Panel>
          )}

          {manager && (
            <Panel>
              <PanelHeader header={{ title: t("manager") }} />
              <PanelContent>
                <div className="info-list">
                  <ListItem
                    variant="info"
                    icon="bx-user"
                    title={manager.fullName}
                    subtitle={[manager.email, manager.phoneNumber]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                </div>
              </PanelContent>
            </Panel>
          )}
        </PanelsWrapper>
      </div>
    </div>
  );
}
