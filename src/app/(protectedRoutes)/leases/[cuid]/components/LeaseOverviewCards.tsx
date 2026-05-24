import React from "react";
import { Icon } from "@components/Icon";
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
}

export const LeaseOverviewCards: React.FC<LeaseOverviewCardsProps> = ({
  startDate,
  endDate,
  rentAmount,
  securityDeposit,
  currency = "USD",
  dateFormat = "shortMonth",
  rentDueDay = 1,
}) => {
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
        label="LEASE START"
        value={formatDate(startDate, { displayFormat: dateFormat })}
        icon={<Icon name="bx-calendar" />}
        description="Commencement date"
      />
      <Card
        label="LEASE END"
        value={formatDate(endDate, { displayFormat: dateFormat })}
        icon={<Icon name="bx-calendar-x" />}
        color="warning"
        description="Expiration date"
      />
      <Card
        label="BASE RENT"
        value={formatCurrency(rentAmount, currency)}
        icon={<i className={`bx ${currencyInfo.icon}`}></i>}
        color="revenue"
        description={`Due on ${rentDueDay}${ordinal} of month`}
      />
      <Card
        label="SECURITY DEPOSIT"
        value={formatCurrency(securityDeposit, currency)}
        icon={<Icon name="bx-shield" />}
        color="success"
        description={`${depositRatio}x monthly rent`}
      />
    </CardGrid>
  );
};
