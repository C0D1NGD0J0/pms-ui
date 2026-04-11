"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PageHeader } from "@components/PageElements/Header";
import { useGetVendorTeamMembers } from "@users/vendors/hooks";

interface VendorTeamMembersPageProps {
  params: Promise<{ uid: string }>;
}

interface TeamMemberRow {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  joinedDate: string;
}

export default function VendorTeamMembersPage({
  params,
}: VendorTeamMembersPageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { teamMembers, totalCount, pagination, isLoading, handlePageChange } =
    useGetVendorTeamMembers(cuid, uid);

  const columns: TableColumn<TeamMemberRow>[] = [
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
  ];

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
