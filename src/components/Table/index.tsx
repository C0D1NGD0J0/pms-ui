import React, { ReactNode, useState } from "react";
import { PanelHeaderProps, PanelContent, PanelHeader } from "@components/Panel";
import {
  TableProps as AntTableProps,
  TablePaginationConfig,
  Table as AntTable,
} from "antd";

export interface TableColumn<T> {
  title: string;
  dataIndex: keyof T | string;
  key?: string;
  render?: (value: any, record: T) => ReactNode;
  isStatus?: boolean;
  sorter?: boolean | ((a: T, b: T) => number);
  width?: number | string;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  dataSource: T[];
  headerTitle?: string;
  searchOpts?: PanelHeaderProps["searchOpts"] | null;
  filterOpts?: PanelHeaderProps["filterOpts"] | null;
  customFilters?: ReactNode;
  loading?: boolean;
  rowKey?: string;
  className?: string;
  emptyText?: string | ReactNode;
  antTableProps?: AntTableProps<T>;
  withHeader?: boolean;
  pagination?: boolean | Partial<TablePaginationConfig>;
  tableVariant?: "default" | "alt-2";
  showRowNumbers?: boolean;
  maxHeight?: string | number;
  rowSelection?: {
    type?: "checkbox" | "radio";
    selectedRowKeys?: React.Key[];
    onChange?: (selectedRowKeys: React.Key[], selectedRows: T[]) => void;
    getCheckboxProps?: (record: T) => { disabled?: boolean; name?: string };
  };
  expandable?: AntTableProps<T>["expandable"];
}

const STATUS_KEYWORDS = {
  success: [
    "active",
    "available",
    "vacant",
    "sent",
    "success",
    "resolved",
    "confirmed",
    "paid",
    "completed",
    "approved",
  ],
  warning: [
    "pending",
    "maintenance",
    "warning",
    "low",
    "draft",
    "in_progress",
    "in progress",
    "medium",
    "scheduled",
    "partially",
  ],
  danger: [
    "error",
    "urgent",
    "danger",
    "open",
    "revoked",
    "not renewing",
    "overdue",
    "high",
    "rejected",
    "occupied",
  ],
  // muted is the default: cancelled, canceled, closed, expired, etc.
};

// Ant Design table element overrides — defined once outside render
// to avoid re-creating on every render cycle.
const CustomThead = React.forwardRef<HTMLTableSectionElement, any>(
  function CustomThead(props, ref) {
    return <thead {...props} ref={ref} className="custom-thead" />;
  }
);

const CustomTr = React.forwardRef<HTMLTableRowElement, any>(
  function CustomTr(props, ref) {
    return <tr {...props} ref={ref} className="custom-tr" />;
  }
);

const CustomTh = React.forwardRef<HTMLTableCellElement, any>(
  function CustomTh(props, ref) {
    const isSortable = props.className?.includes(
      "ant-table-column-has-sorters"
    );
    const { onClick, onKeyDown, ...safeProps } = props;
    return (
      <th
        {...safeProps}
        {...(isSortable && { onClick, onKeyDown })}
        ref={ref}
        className={`${props.className || ""} custom-th`}
      />
    );
  }
);

const CustomTbody = React.forwardRef<HTMLTableSectionElement, any>(
  function CustomTbody(props, ref) {
    return <tbody {...props} ref={ref} className="custom-tbody" />;
  }
);

const CustomTd = React.forwardRef<HTMLTableCellElement, any>(
  function CustomTd(props, ref) {
    return <td {...props} ref={ref} className="custom-td" />;
  }
);

/** The badge `isStatus` columns render, for columns that need a custom render around it. */
export const renderStatusBadge = (status: string) => {
  if (!status) return null;
  const s = status.toLowerCase();
  let cls = "muted";

  if (STATUS_KEYWORDS.success.some((k) => s.includes(k))) cls = "success";
  else if (STATUS_KEYWORDS.warning.some((k) => s.includes(k))) cls = "warning";
  else if (STATUS_KEYWORDS.danger.some((k) => s.includes(k))) cls = "danger";

  return <span className={`status ${cls}`}>{status}</span>;
};

export function Table<T extends object>({
  columns,
  dataSource,
  loading = false,
  rowKey = "id",
  pagination = true,
  withHeader = false,
  headerTitle,
  emptyText = "No data found",
  antTableProps,
  searchOpts,
  filterOpts,
  customFilters,
  rowSelection,
  expandable,
  tableVariant = "default",
  showRowNumbers = false,
  maxHeight,
}: TableProps<T>) {
  const [searchValue, setSearchValue] = useState(searchOpts?.value || "");

  let tableColumns = columns.map((column, index) => ({
    title: column.title,
    dataIndex: column.dataIndex as string,
    key: column.key || `${String(column.dataIndex)}-${index}`,
    sorter: column.sorter,
    width: column.width,
    render:
      column.render ||
      (column.isStatus
        ? (value: string) => renderStatusBadge(value)
        : undefined),
  }));

  if (showRowNumbers) {
    const rowNumberColumn = {
      title: "#",
      dataIndex: "rowIndex",
      key: "rowIndex",
      width: 60,
      sorter: undefined,
      render: (value: unknown, record: T, index?: number) => {
        let rowNum = index !== undefined ? index + 1 : 1;

        if (
          pagination &&
          typeof pagination !== "boolean" &&
          pagination.current &&
          pagination.pageSize &&
          index !== undefined
        ) {
          rowNum = (pagination.current - 1) * pagination.pageSize + index + 1;
        }

        return rowNum;
      },
    };

    tableColumns = [rowNumberColumn, ...tableColumns];
  }

  const paginationConfig: false | TablePaginationConfig =
    pagination === false
      ? false
      : typeof pagination === "boolean"
        ? {
            position: ["bottomCenter"],
            className: "pagination",
          }
        : {
            total: pagination.total,
            pageSize: pagination.pageSize,
            current: pagination.current,
            onChange: pagination.onChange,
            position: ["bottomCenter"],
            className: "pagination",
            ...pagination,
          };

  // Table variant wrapper — needs to read tableVariant prop,
  // so we use useMemo to avoid recreating on every render.
  const VariantTable = React.useMemo(
    () =>
      React.forwardRef<HTMLTableElement, any>(
        function VariantTable(props, ref) {
          return (
            <table
              {...props}
              ref={ref}
              className={
                tableVariant === "alt-2" ? "table-alt-2" : "custom-table"
              }
            />
          );
        }
      ),
    [tableVariant]
  );

  const scrollConfig = maxHeight ? { y: maxHeight } : undefined;

  const tableComponent = (
    <AntTable
      columns={tableColumns}
      dataSource={dataSource}
      rowKey={rowKey}
      loading={loading}
      pagination={paginationConfig}
      locale={{ emptyText }}
      rowSelection={rowSelection}
      expandable={expandable}
      scroll={scrollConfig}
      className="panel-content-table custom-table-wrapper"
      {...antTableProps}
      components={{
        table: VariantTable,
        header: {
          wrapper: CustomThead,
          row: CustomTr,
          cell: CustomTh,
        },
        body: {
          wrapper: CustomTbody,
          row: CustomTr,
          cell: CustomTd,
        },
      }}
    />
  );

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    searchOpts?.onChange?.(e);
  };

  const handleFilterChange = (value: string) => {
    filterOpts?.onFilterChange(value);
  };

  return (
    <>
      {withHeader && (
        <PanelHeader
          header={{
            title: headerTitle || "",
          }}
          customFilters={customFilters}
          searchOpts={{
            isVisible: searchOpts?.isVisible || false,
            placeholder: searchOpts?.placeholder || "Search...",
            value: searchValue,
            onChange: handleSearch,
          }}
          filterOpts={{
            value: filterOpts?.value || "all",
            isVisible: filterOpts?.isVisible || false,
            options: filterOpts?.options || [],
            onFilterChange: handleFilterChange,
            sortDirection: filterOpts?.sortDirection || "desc",
            filterPlaceholder: filterOpts?.filterPlaceholder || "Filter by...",
            onSortDirectionChange: filterOpts?.onSortDirectionChange,
            ...filterOpts,
          }}
        />
      )}
      {!withHeader && customFilters && (
        <div className="panel-filters">{customFilters}</div>
      )}
      <PanelContent>{tableComponent}</PanelContent>
    </>
  );
}

Table.displayName = "Table";

export type PaginationType = false | TablePaginationConfig;

export { TableActionButton } from "./TableActionButton";
