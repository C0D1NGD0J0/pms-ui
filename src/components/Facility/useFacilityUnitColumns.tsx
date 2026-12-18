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

export interface FacilityRemindAction<Row> {
  onRemind: (row: Row) => void;
  // Wallets reminded this visit, so a second click can't send a duplicate push
  remindedIds: string[];
  isPending: boolean;
}

/**
 * Balance, status and "open wallet" columns for staff tables of unit wallets. A lease wallet
 * links to the lease, an owner's wallet to the unit page. With `remind`, wallets that aren't
 * healthy also get a top-up reminder bell.
 */
export function useFacilityUnitColumns<Row extends FacilityUnitBalance>(
  cuid: string,
  currency: string,
  pidFor: (row: Row) => string,
  remind?: FacilityRemindAction<Row>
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
      render: (accountId: string, row) => {
        const href = facilityWalletHref(cuid, pidFor(row), row);
        const reminded = !!remind?.remindedIds.includes(accountId);
        return (
          <div className="flex-row gap-xs">
            {remind && row.status !== "healthy" && (
              <button
                type="button"
                className="table-action-btn"
                title={reminded ? t("property.reminded") : t("property.remind")}
                onClick={() => remind.onRemind(row)}
                disabled={reminded || remind.isPending}
              >
                <Icon name={reminded ? "bx-check" : "bx-bell"} />
              </button>
            )}
            {href && (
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
            )}
          </div>
        );
      },
    },
  ];
}
