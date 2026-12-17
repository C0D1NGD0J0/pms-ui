import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { TableColumn } from "@components/Table";
import { facilityWalletHref } from "@utils/helpers";
import { formatCurrency } from "@utils/currencyMapper";
import { FACILITY_BALANCE_BADGE_MAP } from "@utils/statusMaps";
import type {
  FacilityBalanceStatus,
  FacilityUnitBalance,
} from "@interfaces/facility.interface";

/**
 * Balance, status and "open wallet" columns for staff tables of unit wallets. A lease wallet
 * links to the lease, an owner's wallet to the unit page.
 */
export function useFacilityUnitColumns<Row extends FacilityUnitBalance>(
  cuid: string,
  currency: string,
  pidFor: (row: Row) => string
): TableColumn<Row>[] {
  const t = useTranslations("facility");

  return [
    {
      title: t("property.balance"),
      dataIndex: "balanceInCents",
      key: "balanceInCents",
      render: (balance: number) => (
        <span className="payment-amount">
          {formatCurrency(balance, currency)}
        </span>
      ),
    },
    {
      title: t("property.status"),
      dataIndex: "status",
      key: "status",
      render: (status: FacilityBalanceStatus) => (
        <StatusBadge status={FACILITY_BALANCE_BADGE_MAP[status]}>
          {t(`status.${status}`)}
        </StatusBadge>
      ),
    },
    {
      title: "",
      dataIndex: "accountId",
      key: "actions",
      render: (_accountId: string, row) => {
        const href = facilityWalletHref(cuid, pidFor(row), row);
        return href ? (
          <Link
            href={href}
            className="table-action-btn"
            title={
              row.accountType === "owner"
                ? t("property.viewUnit")
                : t("property.viewLease")
            }
          >
            <Icon name="bx-chevron-right" />
          </Link>
        ) : null;
      },
    },
  ];
}
