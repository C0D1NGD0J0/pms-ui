import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { InfoGrid } from "@components/InfoGrid";
import { formatDate } from "@utils/dateFormatter";
import { Tooltip } from "@components/FormElements";
import { IPropertyDocument } from "@interfaces/property.interface";
import { dollarsToCents, formatCurrency } from "@utils/currencyMapper";

interface FinancialRow {
  label: string;
  value: string | null;
  tooltip?: string;
}

// Rent, fees and valuation figures entered on the edit page's Financials tab. Only
// shown to managers+ and accounting / operations / management staff (TAB_DEPARTMENT_ACCESS).
export function PropertyFinancialsTab({
  property,
}: {
  property: IPropertyDocument;
}) {
  const t = useTranslations("properties");
  const currency = property.fees?.currency ?? "USD";

  // Money fields come from the API as major units (dollars), so 0 / empty is "not set"
  const formatMoney = (amount: string | number | undefined | null) =>
    amount && Number(amount) > 0
      ? formatCurrency(dollarsToCents(amount), currency)
      : null;
  const perMonth = (amount: string | null) =>
    amount ? t("financialsTab.perMonth", { amount }) : null;
  const formatDay = (date: string | undefined) =>
    date ? formatDate(date, { displayFormat: "shortMonth" }) : null;

  const rentAndFees: FinancialRow[] = [
    {
      label: t("financialsTab.targetRent"),
      value: perMonth(formatMoney(property.fees?.rentAmount)),
      tooltip: t("financialsTab.targetRentHint"),
    },
    {
      label: t("form.securityDeposit"),
      value: formatMoney(property.fees?.securityDeposit),
    },
    {
      label: t("form.managementFees"),
      value: perMonth(formatMoney(property.fees?.managementFees)),
    },
  ];

  const ownershipAndValuation: FinancialRow[] = [
    {
      label: t("form.purchasePrice"),
      value: formatMoney(property.financialDetails?.purchasePrice),
    },
    {
      label: t("form.purchaseDate"),
      value: formatDay(property.financialDetails?.purchaseDate),
    },
    {
      label: t("form.marketValue"),
      value: formatMoney(property.financialDetails?.marketValue),
    },
    {
      label: t("form.propertyTax"),
      value: formatMoney(property.financialDetails?.propertyTax),
    },
    {
      label: t("form.lastAssessment"),
      value: formatDay(property.financialDetails?.lastAssessmentDate),
    },
  ];

  const toGridItems = (rows: FinancialRow[]) =>
    rows.map((row) => ({
      label: row.tooltip ? (
        <Tooltip content={row.tooltip} placement="top">
          <span>
            {row.label}: <Icon name="bx-info-circle" />
          </span>
        </Tooltip>
      ) : (
        `${row.label}:`
      ),
      value: row.value ?? (
        <span className="text-muted">{t("financialsTab.notSet")}</span>
      ),
    }));

  return (
    <div className="user-detail-tab">
      <h3 className="section-title">{t("financialsTab.rentAndFees")}</h3>
      <InfoGrid items={toGridItems(rentAndFees)} />

      <h3 className="section-title">{t("financialsTab.ownership")}</h3>
      <InfoGrid items={toGridItems(ownershipAndValuation)} />
    </div>
  );
}
