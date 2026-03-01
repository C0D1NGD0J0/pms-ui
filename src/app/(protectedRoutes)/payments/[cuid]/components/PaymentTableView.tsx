import React from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency, formatDate } from "@utils/index";
import {
  PaymentRecordStatus,
  PaymentRecord,
} from "@interfaces/payment.interface";

interface PaymentTableViewProps {
  payments: PaymentRecord[];
  isLoading: boolean;
  cuid: string;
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
  pagination,
  filterOptions,
  searchOpts,
  handleSortByChange,
  handleSortDirectionChange,
}) => {
  const router = useRouter();

  const handleView = (record: PaymentRecord) => {
    router.push(`/payments/${cuid}/${record.pytuid}`);
  };

  const columns: TableColumn<PaymentRecord>[] = [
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
      render: (property: any, record: PaymentRecord) => {
        if (!property) {
          return <span className="text-muted">-</span>;
        }

        const propertyAddress =
          typeof property === "string"
            ? property
            : property.name || property.address;

        const unitNumber = record.leaseInfo?.unitNumber;

        return (
          <div>
            <div className="table-primary-text">
              {propertyAddress || "Unknown Property"}
            </div>
            {unitNumber && (
              <div className="table-secondary-text">Unit {unitNumber}</div>
            )}
          </div>
        );
      },
    },
    {
      title: "Amount",
      dataIndex: "baseAmount",
      key: "baseAmount",
      render: (amount: number, record: PaymentRecord) => (
        <span className="payment-amount">
          {formatCurrency(amount, record.currency)}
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
      isStatus: true,
    },
    {
      title: "Actions",
      dataIndex: "pytuid",
      key: "actions",
      render: (_: any, record: PaymentRecord) => (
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
