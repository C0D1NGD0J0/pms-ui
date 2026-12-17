import React from "react";
import { Icon } from "@components/Icon";
import { Card } from "@components/Cards";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { formatCurrency } from "@utils/currencyMapper";
import type { FacilityBalanceStatus } from "@interfaces/facility.interface";
import {
  FACILITY_BALANCE_BADGE_MAP,
  facilityStatusColor,
} from "@utils/statusMaps";

interface FacilityBalanceCardProps {
  status: FacilityBalanceStatus;
  balanceInCents: number;
  currency: string;
  // Staff pages show the status as a badge; residents get plain text
  showBadge?: boolean;
  label?: string;
}

export function FacilityBalanceCard({
  balanceInCents,
  showBadge = false,
  currency,
  status,
  label,
}: FacilityBalanceCardProps) {
  const t = useTranslations("facility");
  const statusLabel = t(`status.${status}`);

  return (
    <Card
      label={label ?? t("lease.balance")}
      value={formatCurrency(balanceInCents, currency)}
      subText={showBadge ? undefined : statusLabel}
      description={
        showBadge ? (
          <StatusBadge status={FACILITY_BALANCE_BADGE_MAP[status]}>
            {statusLabel}
          </StatusBadge>
        ) : undefined
      }
      icon={<Icon name="bx-wallet" />}
      color={facilityStatusColor(status)}
    />
  );
}
