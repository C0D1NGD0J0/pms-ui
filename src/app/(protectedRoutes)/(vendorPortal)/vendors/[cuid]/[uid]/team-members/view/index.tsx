import React, { useMemo } from "react";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";

interface TeamMemberRow {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  joinedDate: string;
}

interface VendorTeamMembersViewProps {
  teamMembers: unknown[];
  totalCount: number;
  pagination: { page: number; limit: number };
  isLoading: boolean;
  handlePageChange: (page: number, pageSize?: number) => void;
}

export function VendorTeamMembersView({
  teamMembers,
  totalCount,
  pagination,
  isLoading,
  handlePageChange,
}: VendorTeamMembersViewProps) {
  const columns: TableColumn<TeamMemberRow>[] = useMemo(
    () => [
      {
        title: "Name",
        dataIndex: "uid",
        render: (_: string, record: TeamMemberRow) => (
          <span>
            {record.firstName} {record.lastName}
          </span>
        ),
      },
      {
        title: "Email",
        dataIndex: "email",
      },
      {
        title: "Phone",
        dataIndex: "phoneNumber",
        render: (value: string) => value || "—",
      },
      {
        title: "Status",
        dataIndex: "isActive",
        render: (_: string, record: TeamMemberRow) => (
          <span className={`badge ${record.isActive ? "success" : "danger"}`}>
            {record.isActive ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        title: "Joined",
        dataIndex: "joinedDate",
        render: (value: string) =>
          value
            ? new Date(value).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "—",
      },
    ],
    [],
  );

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
            <Table<TeamMemberRow>
              columns={columns}
              dataSource={teamMembers as TeamMemberRow[]}
              loading={isLoading}
              rowKey="uid"
              withHeader
              headerTitle={`Team Members (${totalCount})`}
              showRowNumbers
              emptyText="No team members linked to your account"
              pagination={{
                total: totalCount,
                current: pagination.page,
                pageSize: pagination.limit,
                onChange: handlePageChange,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} member${total !== 1 ? "s" : ""}`,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}
