import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { formatCurrency } from "@utils/currencyMapper";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import type { PaymentListItem } from "@interfaces/payment.interface";
import { FacilityBalanceCard, OwnerUnitPage } from "@components/Facility";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  FacilityOwnerAccount,
  FacilityLeaseAccount,
  FacilityLedgerEntry,
  OwnedUnit,
} from "@interfaces/facility.interface";

interface OwnerDashboardViewProps {
  unitOptions: { value: string; label: string }[];
  account: FacilityLeaseAccount | FacilityOwnerAccount | undefined;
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
  const { included: hasServiceRequests } = useFeatureAccess(
    "maintenanceRequestService"
  );
  const portal = `/tenants/${cuid}/${uid}`;
  const unitLabel = unit
    ? [unit.property.name, unit.unitNumber].filter(Boolean).join(" · ")
    : "";

  const currency = account?.currency ?? unit?.facility.currency ?? "USD";
  const manager = unit?.property.manager;
  // Keeps the picked unit when moving to another owner page
  const unitQuery = unitOptions.length > 1 ? `?unit=${selectedPuid}` : "";

  return (
    <OwnerUnitPage
      title={t("title")}
      subtitle={unitLabel ? t("subtitle", { unit: unitLabel }) : undefined}
      unitOptions={unitOptions}
      selectedPuid={selectedPuid}
      changeUnit={changeUnit}
      isLoading={isLoading}
      isEmpty={!unit}
      empty={{
        icon: "bx-building-house",
        title: t("noUnitTitle"),
        description: t("noUnitDescription"),
      }}
    >
      <div className="page-content">
        <CardGrid cols={3}>
          {account && (
            <FacilityBalanceCard
              label={t("wallet")}
              balanceInCents={account.balanceInCents}
              status={account.status}
              currency={currency}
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
          {hasServiceRequests && (
            <Link
              href={`${portal}/service-requests/new${unitQuery}`}
              className="btn btn-default"
            >
              <Icon name="bx-wrench" /> {t("reportIssue")}
            </Link>
          )}
        </div>

        <PanelsWrapper>
          {account && (
            <Panel>
              <PanelHeader
                header={{ title: t("recentActivity") }}
                customFilters={
                  <Link href={`${portal}/facility${unitQuery}`}>
                    {t("viewWallet")}
                  </Link>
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
    </OwnerUnitPage>
  );
}
