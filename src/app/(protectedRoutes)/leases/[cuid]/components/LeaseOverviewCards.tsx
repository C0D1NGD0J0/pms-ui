import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { CardGrid, Card } from "@components/Cards";
import {
  DateDisplayFormat,
  getCurrencyInfo,
  formatCurrency,
  formatDate,
} from "@utils/index";

interface LeaseOverviewCardsProps {
  startDate: string;
  endDate: string;
  rentAmount: number;
  securityDeposit: number;
  currency?: string;
  dateFormat?: DateDisplayFormat;
  rentDueDay?: number;
  // Set for leases paid yearly (cents): the card shows the yearly amount instead
  annualRentAmount?: number;
  isExpiringSoon?: boolean;
  daysUntilExpiry?: number | null;
  /** endDate is then the termination date */
  isTerminated?: boolean;
}

export const LeaseOverviewCards: React.FC<LeaseOverviewCardsProps> = ({
  startDate,
  endDate,
  rentAmount,
  securityDeposit,
  currency = "USD",
  dateFormat = "shortMonth",
  rentDueDay = 1,
  annualRentAmount,
  isExpiringSoon,
  daysUntilExpiry,
  isTerminated = false,
}) => {
  const t = useTranslations("leases");
  const currencyInfo = getCurrencyInfo(currency);
  const depositRatio = (securityDeposit / rentAmount).toFixed(1);
  const ordinal =
    rentDueDay === 1
      ? "st"
      : rentDueDay === 2
        ? "nd"
        : rentDueDay === 3
          ? "rd"
          : "th";

  return (
    <CardGrid>
      <Card
        label={t("detail.leaseStart").toUpperCase()}
        value={formatDate(startDate, { displayFormat: dateFormat })}
        icon={<Icon name="bx-calendar" />}
        description={t("detail.commencementDate")}
      />
      <Card
        label={(isTerminated
          ? t("detail.terminated")
          : t("detail.leaseEnd")
        ).toUpperCase()}
        value={formatDate(endDate, { displayFormat: dateFormat })}
        icon={<Icon name="bx-calendar-x" />}
        color={isExpiringSoon ? "danger" : "warning"}
        description={
          isExpiringSoon && daysUntilExpiry != null
            ? daysUntilExpiry <= 0
              ? "Lease has expired"
              : `${daysUntilExpiry} day${daysUntilExpiry === 1 ? "" : "s"} remaining`
            : isTerminated
              ? t("detail.terminatedSub")
              : t("detail.expirationDate")
        }
      />
      <Card
        label={t("detail.baseRent").toUpperCase()}
        value={
          annualRentAmount
            ? t("detail.perYear", {
                amount: formatCurrency(annualRentAmount, currency),
              })
            : formatCurrency(rentAmount, currency)
        }
        icon={<i className={`bx ${currencyInfo.icon}`}></i>}
        color="revenue"
        description={
          annualRentAmount
            ? t("detail.dueYearly")
            : `Due on ${rentDueDay}${ordinal} of month`
        }
      />
      <Card
        label={t("form.securityDeposit").toUpperCase()}
        value={formatCurrency(securityDeposit, currency)}
        icon={<Icon name="bx-shield" />}
        color="success"
        description={`${depositRatio}x monthly rent`}
      />
    </CardGrid>
  );
};
