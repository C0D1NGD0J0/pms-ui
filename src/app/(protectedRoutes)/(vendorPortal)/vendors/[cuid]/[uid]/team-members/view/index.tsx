import React, { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { EditTeamMemberModal } from "@users/vendors/components/EditTeamMemberModal";
import { ToggleTeamMemberStatusModal } from "@users/vendors/components/ToggleTeamMemberStatusModal";

import type { VendorUserData } from "../hooks/useVendorTeamMembersLogic";

interface VendorTeamMembersViewProps {
  teamMembers: unknown[];
  totalCount: number;
  pagination: { page: number; limit: number; sortBy?: string; sort?: string };
  sortOptions: { label: string; value: string }[];
  isLoading: boolean;
  isPrimaryVendor: boolean;
  searchValue: string;
  editingMember: VendorUserData | null;
  isUpdating: boolean;
  isToggling: boolean;
  togglingMember: VendorUserData | null;
  setTogglingMember: (member: VendorUserData | null) => void;
  handlePageChange: (page: number, pageSize?: number) => void;
  handleSortByChange: (value: string) => void;
  handleSortDirectionChange: () => void;
  handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleEditUser: (record: VendorUserData) => void;
  handleSaveEdit: (data: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  }) => void;
  handleRequestToggle: (record: VendorUserData) => void;
  handleConfirmToggle: () => void;
  setEditingMember: (member: VendorUserData | null) => void;
}

export function VendorTeamMembersView({
  teamMembers,
  totalCount,
  pagination,
  sortOptions,
  isLoading,
  isPrimaryVendor,
  searchValue,
  editingMember,
  isUpdating,
  isToggling,
  togglingMember,
  setTogglingMember,
  handlePageChange,
  handleSortByChange,
  handleSortDirectionChange,
  handleSearchChange,
  handleEditUser,
  handleSaveEdit,
  handleRequestToggle,
  handleConfirmToggle,
  setEditingMember,
}: VendorTeamMembersViewProps) {
  const t = useTranslations("vendorPortal.teamMembers");

  const columns: TableColumn<VendorUserData>[] = useMemo(() => {
    const base: TableColumn<VendorUserData>[] = [
      {
        title: t("name"),
        dataIndex: "fullName",
        render: (_: string, record: VendorUserData) => (
          <span className="table-primary-text">
            {record.firstName} {record.lastName}
          </span>
        ),
      },
      {
        title: t("contact"),
        dataIndex: "email",
        render: (_: string, record: VendorUserData) => (
          <div>
            <div className="table-primary-text">{record.email}</div>
            <div className="table-secondary-text">
              {record.phoneNumber || "N/A"}
            </div>
          </div>
        ),
      },
      {
        title: t("status"),
        dataIndex: "status",
        render: (_: string, record: VendorUserData) => (
          <StatusBadge status={record.isActive ? "active" : "error"}>
            {record.isActive ? "Active" : "Inactive"}
          </StatusBadge>
        ),
      },
      {
        title: t("joinDate"),
        dataIndex: "joinDate",
        render: (_: string, record: VendorUserData) =>
          record.joinedDate
            ? formatDate(record.joinedDate, { displayFormat: "shortMonth" })
            : "N/A",
      },
    ];

    if (isPrimaryVendor) {
      base.push({
        title: t("actions"),
        dataIndex: "actions",
        render: (_: string, record: VendorUserData) => {
          return (
            <div className="table-actions">
              <Button
                label="Edit"
                className="btn-sm btn-outline"
                onClick={() => handleEditUser(record)}
                disabled={isUpdating || isToggling}
              />
              <Button
                label={record.isActive ? "Deactivate" : "Activate"}
                className={`btn-sm ${record.isActive ? "btn-danger" : "btn-success"}`}
                onClick={() => handleRequestToggle(record)}
                disabled={isToggling}
              />
            </div>
          );
        },
      });
    }

    return base;
  }, [
    isPrimaryVendor,
    isUpdating,
    isToggling,
    handleEditUser,
    handleRequestToggle,
    t,
  ]);

  if (isLoading && teamMembers.length === 0) {
    return <Loading description="Loading your team..." size="regular" />;
  }

  return (
    <div className="page vendor-portal-team-members">
      <PageHeader
        title="My Team"
        subtitle="Members linked to your vendor account"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<VendorUserData>
              columns={columns}
              dataSource={teamMembers as VendorUserData[]}
              loading={isLoading}
              rowKey="uid"
              withHeader
              headerTitle={`Team Members (${totalCount})`}
              showRowNumbers
              emptyText={
                <EmptyState
                  icon={{ name: "bx-group", variant: "boxicon" }}
                  title="No team members"
                  description="Team members linked to your vendor account will appear here."
                />
              }
              searchOpts={{
                value: searchValue,
                isVisible: true,
                placeholder: t("search"),
                onChange: handleSearchChange,
              }}
              filterOpts={{
                value: pagination.sortBy ?? "",
                isVisible: true,
                options: sortOptions,
                filterPlaceholder: "Sort by...",
                onFilterChange: handleSortByChange,
                sortDirection: pagination.sort as
                  | ""
                  | "asc"
                  | "desc"
                  | undefined,
                onSortDirectionChange: handleSortDirectionChange,
              }}
              pagination={{
                total: totalCount,
                current: pagination.page,
                pageSize: pagination.limit,
                onChange: handlePageChange,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} member${total !== 1 ? "s" : ""}`,
              }}
              tableVariant="alt-2"
            />
          </Panel>
        </PanelsWrapper>
      </div>

      {isPrimaryVendor && (
        <>
          <EditTeamMemberModal
            isOpen={!!editingMember}
            onClose={() => setEditingMember(null)}
            onSave={handleSaveEdit}
            member={
              editingMember
                ? {
                    uid: editingMember.uid,
                    firstName: editingMember.firstName,
                    lastName: editingMember.lastName,
                    phoneNumber: editingMember.phoneNumber,
                  }
                : null
            }
            isLoading={isUpdating}
          />
          <ToggleTeamMemberStatusModal
            isOpen={!!togglingMember}
            memberName={
              togglingMember
                ? `${togglingMember.firstName} ${togglingMember.lastName}`
                : ""
            }
            isActive={togglingMember?.isActive ?? true}
            onClose={() => setTogglingMember(null)}
            onConfirm={handleConfirmToggle}
            isSubmitting={isToggling}
          />
        </>
      )}
    </div>
  );
}
