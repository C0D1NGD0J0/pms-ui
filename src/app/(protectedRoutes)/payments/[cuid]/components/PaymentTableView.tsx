import React from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@components/Badge";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency, formatDate } from "@utils/index";
import {
  PaymentRecordStatus,
  PaymentListItem,
} from "@interfaces/payment.interface";

const STATUS_BADGE_MAP: Record<
  string,
  { status: "active" | "inactive" | "warning" | "completed" | "error"; label: string }
> = {
  pending:   { status: "warning",   label: "Pending" },
  paid:      { status: "completed", label: "Paid" },
  overdue:   { status: "error",     label: "Overdue" },
  failed:    { status: "error",     label: "Failed" },
  cancelled: { status: "inactive",  label: "Cancelled" },
  refunded:  { status: "active",    label: "Refunded" },
};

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
}) => {
  const router = useRouter();

  const handleView = (record: PaymentListItem) => {
    router.push(`/payments/${cuid}/${record.pytuid}`);
  };

  const columns: TableColumn<PaymentListItem>[] = [
    {
      title: "Tenant",
      dataIndex: "tenant",
      key: "tenant",
      render: (tenant: any) => {
        if (!tenant) {
          return <span className="text-muted">-</span>;
        }

        return (
          <div>
            <div className="table-primary-text">
              {tenant.fullName || "Unknown"}
            </div>
            <div className="table-secondary-text">{tenant.email || "-"}</div>
          </div>
        );
      },
    },
    {
      title: "Property",
      dataIndex: "property",
      key: "property",
      render: (property: string) => {
        if (!property) {
          return <span className="text-muted">-</span>;
        }
        return (
          <div className="table-primary-text">{property}</div>
        );
      },
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      key: "baseAmount",
      render: (amount: number) => (
        <span className="payment-amount">
          {formatCurrency(amount, currency)}
        </span>
      ),
    },
    {
      title: "Due Date",
      dataIndex: "dueDate",
      key: "dueDate",
      render: (date: string) =>
        date ? formatDate(date, { displayFormat: "shortMonth" }) : "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (value: string) => {
        const { status, label } = STATUS_BADGE_MAP[value] ?? {
          status: "inactive" as const,
          label: value,
        };
        return <StatusBadge status={status}>{label}</StatusBadge>;
      },
    },
    {
      title: "Actions",
      dataIndex: "pytuid",
      key: "actions",
      render: (_: any, record: PaymentListItem) => (
        <div className="table-actions">
          <button
            className="table-action-btn"
            title="View payment"
            onClick={(e) => {
              e.stopPropagation();
              handleView(record);
            }}
          >
            <i className="bx bx-show" />
          </button>
          {record.status === PaymentRecordStatus.PENDING && (
            <button
              className="table-action-btn"
              title="Send payment reminder"
              onClick={(e) => e.stopPropagation()}
            >
              <i className="bx bx-envelope" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const emptyState = (
    <EmptyState
      icon={{ name: "bx-receipt", variant: "boxicon" }}
      title="No Payments Found"
      description="There are no payment records available at this time. Create a payment request or record a manual payment to get started."
    />
  );

  return (
    <Table
      columns={columns}
      dataSource={payments}
      loading={isLoading}
      rowKey="pytuid"
      pagination={pagination}
      withHeader={true}
      headerTitle="Tenant Payments"
      emptyText={emptyState}
      searchOpts={{
        isVisible: true,
        placeholder: "Search tenant...",
        value: searchOpts.value,
        onChange: searchOpts.onChange,
      }}
      filterOpts={{
        isVisible: true,
        value: filterOptions[0]?.value || "all",
        options: filterOptions,
        onFilterChange: handleSortByChange,
        sortDirection: "desc",
        filterPlaceholder: "All Status",
        onSortDirectionChange: handleSortDirectionChange
          ? () => handleSortDirectionChange("desc")
          : undefined,
      }}
      tableVariant="alt-2"
      showRowNumbers={true}
    />
  );
};
