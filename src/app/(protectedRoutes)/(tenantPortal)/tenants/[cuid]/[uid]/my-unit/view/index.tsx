import React from "react";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { ListItem } from "@components/ListItem";
import { Select } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import type { OwnedUnit } from "@interfaces/facility.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface MyUnitViewProps {
  unitOptions: { value: string; label: string }[];
  changeUnit: (puid: string) => void;
  unit: OwnedUnit | undefined;
  selectedPuid: string;
  isLoading: boolean;
}

export function MyUnitView({
  selectedPuid,
  unitOptions,
  changeUnit,
  isLoading,
  unit,
}: MyUnitViewProps) {
  const t = useTranslations("ownerPortal.myUnit");
  const tFacility = useTranslations("facility");

  // Details the property manager never filled in
  const orNotProvided = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === "" ? (
      <span className="text-muted">{t("notProvided")}</span>
    ) : (
      value
    );

  const header = (
    <>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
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
            title={t("emptyTitle")}
            description={t("emptyDescription")}
          />
        </div>
      </div>
    );
  }

  const currency = unit.facility.currency ?? "USD";
  const frequency = unit.facility.billingFrequency
    ? tFacility(`frequency.${unit.facility.billingFrequency}`)
    : "";
  const manager = unit.property.manager;

  return (
    <div className="page">
      {header}
      <PanelsWrapper>
        <Panel>
          <PanelHeader header={{ title: t("details") }} />
          <PanelContent>
            <div className="info-list">
              <ListItem
                variant="info"
                icon="bx-building"
                title={t("property")}
                subtitle={orNotProvided(unit.property.name)}
              />
              <ListItem
                variant="info"
                icon="bx-map"
                title={t("address")}
                subtitle={orNotProvided(unit.property.address)}
              />
              <ListItem
                variant="info"
                icon="bx-door-open"
                title={t("unitNumber")}
                subtitle={orNotProvided(unit.unitNumber)}
              />
              <ListItem
                variant="info"
                icon="bx-category"
                title={t("unitType")}
                subtitle={orNotProvided(unit.unitType)}
              />
              <ListItem
                variant="info"
                icon="bx-layer"
                title={t("floor")}
                subtitle={orNotProvided(unit.floor)}
              />
              <ListItem
                variant="info"
                icon="bx-area"
                title={t("size")}
                subtitle={orNotProvided(unit.totalArea)}
              />
              <ListItem
                variant="info"
                icon="bx-bed"
                title={t("bedrooms")}
                subtitle={orNotProvided(unit.bedrooms)}
              />
              <ListItem
                variant="info"
                icon="bx-bath"
                title={t("bathrooms")}
                subtitle={orNotProvided(unit.bathrooms)}
              />
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader header={{ title: t("manager") }} />
          <PanelContent>
            <div className="info-list">
              <ListItem
                variant="info"
                icon="bx-user"
                title={t("managerName")}
                subtitle={orNotProvided(manager?.fullName)}
              />
              <ListItem
                variant="info"
                icon="bx-envelope"
                title={t("managerEmail")}
                subtitle={orNotProvided(manager?.email)}
              />
              <ListItem
                variant="info"
                icon="bx-phone"
                title={t("managerPhone")}
                subtitle={orNotProvided(manager?.phoneNumber)}
              />
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader header={{ title: t("billedItems") }} />
          <PanelContent>
            {unit.facility.enabled && unit.facility.items.length > 0 ? (
              <div className="info-list">
                {unit.facility.items.map((item) => (
                  <ListItem
                    key={item.key}
                    variant="info"
                    icon="bx-droplet"
                    title={`${item.name} (${tFacility(`kinds.${item.kind}`)})`}
                    subtitle={
                      item.kind === "fixed"
                        ? t("perPeriod", {
                            amount: formatCurrency(
                              item.amountInCents,
                              currency
                            ),
                            frequency,
                          })
                        : t("varies")
                    }
                  />
                ))}
              </div>
            ) : (
              <p className="text-muted">{t("noBilledItems")}</p>
            )}
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
}
