"use client";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { Button } from "@components/FormElements";
import { TableColumn, Table } from "@components/Table";
import React, { ChangeEvent, ReactNode, useState } from "react";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { IPaginationQuery, FilterOption } from "@interfaces/utils.interface";

interface VendorTableViewProps {
  vendors: FilteredUserTableData[];
  filterOptions: FilterOption[];
  handlePageChange: (page: number) => void;
  handleSortByChange: (sortBy: string) => void;
  handleSortDirectionChange: () => void;
  handleSearch: (search: string) => void;
  isLoading?: boolean;
  onEdit: (vendor: FilteredUserTableData) => void;
  onDeactivate: (vendor: FilteredUserTableData) => void;
  onReconnect: (vendor: FilteredUserTableData) => void;
  onViewDetails: (vendor: FilteredUserTableData) => void;
  pagination: IPaginationQuery;
  totalCount: number;
  permissions: ReturnType<typeof useUnifiedPermissions>;
  emptyText?: string | ReactNode;
  isReconnecting?: boolean;
  reconnectingUid?: string;
}

export const VendorTableView: React.FC<VendorTableViewProps> = ({
  vendors,
  filterOptions,
  handlePageChange,
  handleSortByChange,
  handleSortDirectionChange,
  handleSearch,
  isLoading = false,
  onEdit,
  onDeactivate,
  onReconnect,
  onViewDetails,
  pagination,
  totalCount,
  permissions,
  emptyText,
  isReconnecting = false,
  reconnectingUid,
}) => {
  const [searchValue, setSearchValue] = useState("");

  const formatPhone = (phone?: string) => {
    if (!phone) return "N/A";
    return phone;
  };

  const renderRating = (rating?: number) => {
    if (!rating) return <span className="text-muted">No rating</span>;

    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    return (
      <div className="vendor-rating">
        <div className="stars">
          {Array.from({ length: fullStars }, (_, i) => (
            <Icon key={i} name="bxs-star" />
          ))}
          {hasHalfStar && <Icon name="bxs-star-half" />}
          {Array.from(
            { length: 5 - fullStars - (hasHalfStar ? 1 : 0) },
            (_, i) => (
              <Icon key={`empty-${i}`} name="bx-star" />
            )
          )}
        </div>
      </div>
    );
  };

  const vendorColumns: TableColumn<FilteredUserTableData>[] = [
    {
      title: "Company",
      dataIndex: "company",
      render: (_, record) => (
        <div>
          <div className="table-primary-text">
            {record.vendorInfo?.companyName || record.displayName}
          </div>
        </div>
      ),
    },
    {
      title: "Contact Person",
      dataIndex: "contactPerson",
      render: (_, record) => (
        <div className="table-primary-text">
          {record.vendorInfo?.contactPerson ||
            record.fullName ||
            record.displayName}
        </div>
      ),
    },
    {
      title: "Phone",
      dataIndex: "phoneNumber",
      render: (_, record) => formatPhone(record.phoneNumber),
    },
    {
      title: "Email",
      dataIndex: "email",
      render: (_, record) => (
        <div className="table-secondary-text">{record.email}</div>
      ),
    },
    {
      title: "Rating",
      dataIndex: "rating",
      render: (_, record) => renderRating(record.vendorInfo?.rating),
    },
    {
      title: "Actions",
      dataIndex: "actions",
      render: (_, record) => {
        const isReconnectingThis =
          isReconnecting && reconnectingUid === record.uid;

        return (
          <div className="table-actions vendor-actions">
            <Button
              className="btn-sm btn-default"
              onClick={() => onViewDetails(record)}
              title="View vendor details"
              label="View"
              disabled={isReconnectingThis}
            />
            {permissions.isAdmin && record.isConnected && (
              <Button
                className="btn-sm btn-primary"
                onClick={() => onEdit(record)}
                title="Edit vendor information"
                label="Edit"
              />
            )}
            {permissions.canRemoveUser() &&
              (record.isConnected ? (
                <Button
                  label="Remove"
                  className="btn-sm btn-danger"
                  onClick={() => onDeactivate(record)}
                  title="Remove vendor (disconnect)"
                />
              ) : (
                <Button
                  label="Reconnect"
                  className="btn-sm btn-success"
                  onClick={() => onReconnect(record)}
                  title="Reconnect vendor"
                  loading={isReconnectingThis}
                  disabled={isReconnecting}
                />
              ))}
          </div>
        );
      },
    },
  ];

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
    handleSearch(e.target.value);
  };

  return (
    <Panel variant="alt-2">
      <Table
        columns={vendorColumns}
        dataSource={vendors}
        loading={isLoading}
        withHeader={true}
        headerTitle="Vendor Directory"
        searchOpts={{
          value: searchValue,
          isVisible: true,
          placeholder: "Search vendors...",
          onChange: handleSearchChange,
        }}
        filterOpts={{
          value: pagination.sortBy ?? "",
          isVisible: true,
          options: filterOptions,
          filterPlaceholder: "All Vendors",
          onFilterChange: (value: string) => {
            handleSortByChange(value);
          },
          sortDirection: pagination.sort,
          onSortDirectionChange: handleSortDirectionChange,
        }}
        pagination={{
          total: totalCount,
          current: pagination.page,
          pageSize: pagination.limit,
          onChange: (page: number) => {
            handlePageChange(page);
          },
        }}
        tableVariant="alt-2"
        rowKey="uid"
        emptyText={emptyText}
      />
    </Panel>
  );
};
