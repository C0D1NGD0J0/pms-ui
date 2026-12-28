import React from "react";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem";
import { OwnerUnitPage } from "@components/Facility";
import { formatCurrency } from "@utils/currencyMapper";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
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

  return (
    <OwnerUnitPage
      title={t("title")}
      subtitle={t("subtitle")}
      unitOptions={unitOptions}
      selectedPuid={selectedPuid}
      changeUnit={changeUnit}
      isLoading={isLoading}
      isEmpty={!unit}
      empty={{
        icon: "bx-building-house",
        title: t("emptyTitle"),
        description: t("emptyDescription"),
      }}
    >
      {unit && <UnitDetails unit={unit} />}
    </OwnerUnitPage>
  );
}

function UnitDetails({ unit }: { unit: OwnedUnit }) {
  const t = useTranslations("ownerPortal.myUnit");
  const tFacility = useTranslations("facility");
  const { walletOn } = useFacilityAccess();

  // Details the property manager never filled in
  const orNotProvided = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === "" ? (
      <span className="text-muted">{t("notProvided")}</span>
    ) : (
      value
    );

  const currency = unit.facility.currency ?? "USD";
  const frequency = unit.facility.billingFrequency
    ? tFacility(`frequency.${unit.facility.billingFrequency}`)
    : "";
  const manager = unit.property.manager;

  return (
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

      {walletOn && (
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
      )}
    </PanelsWrapper>
  );
}
