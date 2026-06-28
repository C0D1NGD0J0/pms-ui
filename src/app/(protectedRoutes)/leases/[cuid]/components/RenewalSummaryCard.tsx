import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { LeaseDetailData } from "@interfaces/lease.interface";

interface RenewalSummaryCardProps {
  renewalLease: LeaseDetailData;
  newRent?: number;
  newStartDate?: string;
  newEndDate?: string;
}

export const RenewalSummaryCard = React.memo(
  ({
    renewalLease,
    newRent,
    newStartDate,
    newEndDate,
  }: RenewalSummaryCardProps) => {
    const t = useTranslations("leases");
    const rentChange = newRent ? newRent - renewalLease.fees.rentAmount : 0;
    const rentChangePercent = renewalLease.fees.rentAmount
      ? ((rentChange / renewalLease.fees.rentAmount) * 100).toFixed(1)
      : 0;

    const currency = renewalLease.fees.currency || "USD";

    const propertyAddress =
      typeof renewalLease.property.address === "string"
        ? renewalLease.property.address
        : renewalLease.property.address?.fullAddress || "N/A";

    return (
      <div className="banner banner-warning">
        <div className="banner-content">
          <div className="banner-content__icon">
            <Icon name="bx-info-circle" />
          </div>
          <div className="banner-content__info">
            <h3 className="title" style={{ marginBottom: "1.5rem" }}>
              {t("renewal.currentSummary")}
            </h3>
            <div className="summary-row">
              <span className="summary-item">
                <Icon name="bx-user" />
                <strong>Tenant:</strong>{" "}
                {renewalLease.tenant?.fullname || "N/A"}
              </span>
              <span className="summary-item">
                <Icon name="bx-home" />
                <strong>Property:</strong> {propertyAddress}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-item">
                <Icon name="bx-calendar" />
                <strong>Current Term:</strong>{" "}
                {formatDate(renewalLease.duration.startDate as string, {
                  displayFormat: "shortMonth",
                })}{" "}
                -{" "}
                {formatDate(renewalLease.duration.endDate as string, {
                  displayFormat: "shortMonth",
                })}
              </span>
              {newStartDate && newEndDate && (
                <span className="summary-item summary-item--highlight">
                  <Icon name="bx-calendar-check" />
                  <strong>{t("renewal.newTerm")}:</strong>{" "}
                  {formatDate(newStartDate, { displayFormat: "shortMonth" })} -{" "}
                  {formatDate(newEndDate, { displayFormat: "shortMonth" })}
                </span>
              )}
            </div>
            <div className="summary-row">
              <span className="summary-item">
                <Icon name="bx-dollar" />
                <strong>Monthly Rent:</strong>{" "}
                {formatCurrency(renewalLease.fees.rentAmount, currency)}
              </span>
              {newRent && newRent !== renewalLease.fees.rentAmount && (
                <span
                  className={`summary-item ${
                    rentChange > 0
                      ? "summary-item--increase"
                      : "summary-item--decrease"
                  }`}
                >
                  <Icon name="bx-dollar-circle" />
                  <strong>{t("renewal.newRent")}:</strong>{" "}
                  {formatCurrency(newRent, currency)}
                  {rentChange > 0 ? (
                    <span>
                      {" "}
                      (+{formatCurrency(rentChange, currency)} / +
                      {rentChangePercent}%)
                    </span>
                  ) : (
                    <span>
                      {" "}
                      ({formatCurrency(rentChange, currency)} /{" "}
                      {rentChangePercent}%)
                    </span>
                  )}
                </span>
              )}
            </div>
            <div className="summary-row">
              <span className="summary-item">
                <Icon name="bx-shield" />
                <strong>Security Deposit:</strong>{" "}
                {formatCurrency(renewalLease.fees.securityDeposit, currency)}
              </span>
              <span className="summary-item">
                <Icon name="bx-file" />
                <strong>Lease Type:</strong>{" "}
                {renewalLease.type.replace("_", " ").toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

RenewalSummaryCard.displayName = "RenewalSummaryCard";
