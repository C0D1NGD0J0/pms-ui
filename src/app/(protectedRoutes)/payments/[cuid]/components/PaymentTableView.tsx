import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency, formatDate } from "@utils/index";
import { renderTruncatedText } from "@src/components/Utils";
import { isPartiallyRefunded } from "@utils/paymentHelpers";
import { PAYMENT_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentListItem,
} from "@interfaces/payment.interface";

interface PaymentPropertyGroup {
  key: string;
  property: string;
  payments: PaymentListItem[];
  statusCounts: Partial<Record<string, number>>;
  totalAmount: number;
  currency: string;
  count: number;
}

interface PaymentTableViewProps {
  payments: PaymentListItem[];
  isLoading: boolean;
  cuid: string;
  currency: string;
  pagination: {
    current: number;
    pageSize: number;
    total: number;
    onChange: (page: number, pageSize?: number) => void;
  };
  filterOptions: Array<{ label: string; value: string }>;
  searchOpts: {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  };
  handleSortByChange: (value: string) => void;
  handleSortDirectionChange?: (direction: "asc" | "desc") => void;
  pendingReview?: boolean;
  onPendingReviewToggle?: () => void;
}

export const PaymentTableView: React.FC<PaymentTableViewProps> = ({
  payments,
  isLoading,
  cuid,
  currency,
  pagination,
  filterOptions,
  searchOpts,
  handleSortByChange,
  handleSortDirectionChange,
  pendingReview,
  onPendingReviewToggle,
}) => {
  const router = useRouter();
  const t = useTranslations("payments");

  const handleView = (record: PaymentListItem) => {
    router.push(`/payments/${cuid}/${record.pytuid}`);
  };

  // ── Group payments by property ──────────────────────────────────────────────

  const grouped = useMemo<PaymentPropertyGroup[]>(() => {
    const map = new Map<string, PaymentPropertyGroup>();
    for (const p of payments) {
      const property = p.property || "Unknown Property";
      const paymentCurrency = p.currency || currency;
      // One group per currency, so a total never adds naira and USD together
      const key = `${property}::${paymentCurrency}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          property,
          payments: [],
          statusCounts: {},
          totalAmount: 0,
          currency: paymentCurrency,
          count: 0,
        });
      }
      const group = map.get(key)!;
      group.payments.push(p);
      group.statusCounts[p.status] = (group.statusCounts[p.status] ?? 0) + 1;
      group.totalAmount += p.baseAmount ?? 0;
      group.count++;
    }
    return Array.from(map.values());
  }, [payments, currency]);

  // ── Group-level columns (parent rows) ───────────────────────────────────────

  const groupColumns = useMemo<TableColumn<PaymentPropertyGroup>[]>(
    () => [
      {
        title: t("table.property"),
        dataIndex: "property",
        // A property with leases in two currencies gets two rows; label the one in the other currency
        render: (value: string, group: PaymentPropertyGroup) => (
          <span className="pmt-group-name">
            {renderTruncatedText(
              group.currency !== currency
                ? `${value} (${group.currency})`
                : value,
              "150px"
            )}
          </span>
        ),
      },
      {
        title: t("pageTitle"),
        dataIndex: "count",
        width: 120,
        render: (value: number) => (
          <span className="pmt-group-count">
            {value} {value === 1 ? "payment" : "payments"}
          </span>
        ),
      },
      {
        title: t("table.total"),
        dataIndex: "totalAmount",
        width: 140,
        render: (value: number, group: PaymentPropertyGroup) => (
          <span className="pmt-group-total">
            {formatCurrency(value, group.currency)}
          </span>
        ),
      },
      {
        title: t("table.statusSummary"),
        dataIndex: "statusCounts",
        render: (counts: Partial<Record<string, number>>) => (
          <div className="pmt-group-status-pills">
            {(Object.entries(counts) as [string, number][]).map(
              ([status, count]) => {
                const badge = STATUS_BADGE_MAP[status] ?? {
                  status: "inactive" as const,
                  label: status,
                };
                return (
                  <StatusBadge key={status} status={badge.status}>
                    {count} {badge.label}
                  </StatusBadge>
                );
              }
            )}
          </div>
        ),
      },
    ],
    [currency, t]
  );

  // ── Nested payment columns (child rows) ─────────────────────────────────────

  const paymentColumns = useMemo<TableColumn<PaymentListItem>[]>(
    () => [
      {
        title: t("table.tenant"),
        dataIndex: "tenant",
        key: "tenant",
        render: (tenant: PaymentListItem["tenant"]) => {
          if (!tenant) {
            return <span className="text-muted">-</span>;
          }
          return (
            <div>
              <div className="table-primary-text">
                {tenant.fullName || "Unknown"}
              </div>
              {tenant.email && (
                <div className="table-secondary-text">{tenant.email}</div>
              )}
            </div>
          );
        },
      },
      {
        title: t("table.type"),
        dataIndex: "paymentType",
        key: "paymentType",
        width: 120,
        render: (type: PaymentRecordType, record: PaymentListItem) => {
          const labelMap: Record<string, string> = {
            [PaymentRecordType.RENT]: "Rent",
            [PaymentRecordType.MAINTENANCE]: "Maintenance",
            [PaymentRecordType.LATE_FEE]: "Late Fee",
            [PaymentRecordType.SECURITY_DEPOSIT]: "Deposit",
            [PaymentRecordType.DEPOSIT_REFUND]: "Refund",
            [PaymentRecordType.FACILITY_TOPUP]: "Service Charge Top-up",
          };
          return (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.25rem",
              }}
            >
              <StatusBadge
                status={
                  type === PaymentRecordType.MAINTENANCE
                    ? "warning"
                    : "inactive"
                }
              >
                {labelMap[type] || type || "Rent"}
              </StatusBadge>
              {record.managerReviewRequired && (
                <StatusBadge status="warning">Needs Review</StatusBadge>
              )}
            </div>
          );
        },
      },
      {
        title: t("table.amount"),
        dataIndex: "baseAmount",
        key: "baseAmount",
        render: (amount: number, record: PaymentListItem) => {
          const isRefunded = record.status === PaymentRecordStatus.REFUNDED;
          const displayAmount = isRefunded
            ? (record.refundAmount ?? amount)
            : amount;
          return (
            <span
              className={`payment-amount${isRefunded ? " payment-amount--refunded" : ""}`}
            >
              {isRefunded ? "- " : ""}
              {formatCurrency(displayAmount, record.currency || currency)}
            </span>
          );
        },
      },
      {
        title: t("table.dueDate"),
        dataIndex: "dueDate",
        key: "dueDate",
        render: (date: string) =>
          date ? formatDate(date, { displayFormat: "shortMonth" }) : "-",
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        key: "status",
        render: (value: string, record: PaymentListItem) => {
          const { status, label } = STATUS_BADGE_MAP[value] ?? {
            status: "inactive" as const,
            label: value,
          };
          if (isPartiallyRefunded(record.status, record.refundAmount)) {
            return (
              <div className="flex-col space-y-1">
                <StatusBadge status={status}>{label}</StatusBadge>
                <StatusBadge status="warning">
                  {t("badges.partiallyRefunded")}
                </StatusBadge>
              </div>
            );
          }
          return <StatusBadge status={status}>{label}</StatusBadge>;
        },
      },
      {
        title: t("table.actions"),
        dataIndex: "pytuid",
        key: "actions",
        render: (_: string, record: PaymentListItem) => (
          <div className="table-actions">
            <button
              className="table-action-btn"
              title="View payment"
              onClick={(e) => {
                e.stopPropagation();
                handleView(record);
              }}
            >
              <Icon name="bx-show" />
            </button>
            {record.status === PaymentRecordStatus.PENDING && (
              <button
                className="table-action-btn"
                title="Send payment reminder"
                onClick={(e) => e.stopPropagation()}
              >
                <Icon name="bx-envelope" />
              </button>
            )}
          </div>
        ),
      },
    ],
    [currency, cuid, t]
  );

  const emptyState = (
    <EmptyState
      icon={{ name: "bx-receipt", variant: "boxicon" }}
      title={t("noPayments")}
      description={t("noPaymentsDesc")}
    />
  );

  const pendingReviewChip = onPendingReviewToggle ? (
    <button
      type="button"
      className={`filter-chip${pendingReview ? " active" : ""}`}
      onClick={onPendingReviewToggle}
      title="Show payments requiring manager review"
    >
      <Icon name="bx-time-five" />
      <span>Pending Review</span>
    </button>
  ) : null;

  return (
    <Table<PaymentPropertyGroup>
      columns={groupColumns}
      dataSource={grouped}
      loading={isLoading}
      rowKey="key"
      tableVariant="alt-2"
      withHeader
      headerTitle={t("pageTitle")}
      emptyText={emptyState}
      customFilters={pendingReviewChip}
      searchOpts={{
        isVisible: true,
        placeholder: t("search"),
        value: searchOpts.value,
        onChange: searchOpts.onChange,
      }}
      filterOpts={{
        isVisible: true,
        value: filterOptions[0]?.value || "all",
        options: filterOptions,
        onFilterChange: handleSortByChange,
        sortDirection: "desc",
        filterPlaceholder: t("allPayments"),
        onSortDirectionChange: handleSortDirectionChange
          ? () => handleSortDirectionChange("desc")
          : undefined,
      }}
      pagination={{
        ...pagination,
        showTotal: (total) => `${total} propert${total !== 1 ? "ies" : "y"}`,
      }}
      expandable={{
        expandedRowRender: (group) => (
          <Table<PaymentListItem>
            columns={paymentColumns}
            dataSource={group.payments}
            rowKey="pytuid"
            tableVariant="alt-2"
            pagination={false}
          />
        ),
        defaultExpandAllRows: grouped.length === 1,
        rowExpandable: (group) => group.payments.length > 0,
      }}
    />
  );
};
