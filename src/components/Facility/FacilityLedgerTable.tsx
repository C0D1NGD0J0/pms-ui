import React from "react";
import { Link } from "@components/Link";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import type { FacilityLedgerEntry } from "@interfaces/facility.interface";

export const FACILITY_LEDGER_PAGE_SIZE = 20;

interface FacilityLedgerTableProps {
  onPageChange: (page: number) => void;
  entries: FacilityLedgerEntry[];
  // Staff see the entry type as its own column, plus any adjustment reason
  audience: "staff" | "resident";
  currency: string;
  total: number;
  page: number;
}

/** A wallet's ledger, newest first, paged by the API. */
export function FacilityLedgerTable({
  onPageChange,
  audience,
  currency,
  entries,
  total,
  page,
}: FacilityLedgerTableProps) {
  const t = useTranslations("facility");
  const isStaff = audience === "staff";

  const columns: TableColumn<FacilityLedgerEntry>[] = [
    {
      title: t("lease.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) =>
        formatDate(date, { displayFormat: "shortMonth" }),
    },
    ...(isStaff
      ? [
          {
            title: t("lease.type"),
            dataIndex: "type",
            key: "type",
            render: (type: FacilityLedgerEntry["type"]) =>
              t(`entryTypes.${type}`),
          },
        ]
      : []),
    {
      title: t("lease.description"),
      dataIndex: "description",
      key: "description",
      render: (description: string, entry) => (
        <div>
          <div>{description}</div>
          {isStaff ? (
            entry.reason && (
              <div className="table-secondary-text">{entry.reason}</div>
            )
          ) : (
            <div className="table-secondary-text">
              {t(`entryTypes.${entry.type}`)}
            </div>
          )}
          {entry.meterReading?.photo?.url && (
            <Link
              href={entry.meterReading.photo.url}
              target="_blank"
              rel="noreferrer"
            >
              {t("readings.viewPhoto")}
            </Link>
          )}
        </div>
      ),
    },
    {
      title: t("lease.amount"),
      dataIndex: "amountInCents",
      key: "amountInCents",
      render: (amount: number) => (
        <span className="payment-amount">
          {amount > 0 ? "+" : ""}
          {formatCurrency(amount, currency)}
        </span>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={entries}
      rowKey="fleuid"
      withHeader={true}
      headerTitle={t("lease.activity")}
      tableVariant="alt-2"
      emptyText={t("lease.noActivity")}
      pagination={{
        current: page,
        pageSize: FACILITY_LEDGER_PAGE_SIZE,
        total,
        onChange: onPageChange,
      }}
    />
  );
}
