"use client";
import { Panel } from "@components/Panel";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import React, { ChangeEvent, useState } from "react";
import { IInvitationTableData } from "@interfaces/invitation.interface";
import { renderStatusBadge, TableColumn, Table } from "@components/Table";
import { IPaginationQuery, FilterOption } from "@interfaces/utils.interface";

import { RevokeInvitationModal } from "./RevokeInvitationModal";
import { ResendInvitationModal } from "./ResendInvitationModal";

interface InvitationTableViewProps {
  invitations: IInvitationTableData[];
  onResend: (cuid: string, iuid: string, customMessage?: string) => void;
  onRevoke: (cuid: string, iuid: string, reason: string) => void;
  onEdit: (invitation: IInvitationTableData) => void;
  onReinvite: (invitation: IInvitationTableData) => void;
  filterOptions: FilterOption[];
  totalCount: number;
  cuid: string;
  pagination: IPaginationQuery;
  handleSortDirectionChange: () => void;
  handlePageChange: (page: number) => void;
  handleSortByChange: (sortBy: string) => void;
  isResending?: boolean;
  isRevoking?: boolean;
  loadingItemId?: string;
}

export const InvitationTableView: React.FC<InvitationTableViewProps> = ({
  cuid,
  invitations,
  onResend,
  onRevoke,
  onEdit,
  onReinvite,
  filterOptions,
  totalCount,
  pagination,
  handleSortDirectionChange,
  handlePageChange,
  handleSortByChange,
  isResending = false,
  isRevoking = false,
  loadingItemId,
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [revokeModal, setRevokeModal] = useState<{
    isOpen: boolean;
    invitation: IInvitationTableData | null;
  }>({ isOpen: false, invitation: null });
  const [resendModal, setResendModal] = useState<{
    isOpen: boolean;
    invitation: IInvitationTableData | null;
  }>({ isOpen: false, invitation: null });

  const canEditInvitation = (status: string) => {
    return status === "draft";
  };

  const canRevokeInvitation = (status: string) => {
    return ["draft", "pending", "sent"].includes(status);
  };

  // Draft → first send; pending/sent → reminder. Revoked invitations are final.
  const canResendInvitation = (status: string) => {
    return ["draft", "pending", "sent"].includes(status);
  };

  const handleRevokeClick = (record: IInvitationTableData) => {
    if (!canRevokeInvitation(record.status)) return;
    setRevokeModal({ isOpen: true, invitation: record });
  };

  const handleResendClick = (record: IInvitationTableData) => {
    if (!canResendInvitation(record.status)) return;
    setResendModal({ isOpen: true, invitation: record });
  };

  const closeRevokeModal = () => {
    setRevokeModal({ isOpen: false, invitation: null });
  };

  const closeResendModal = () => {
    setResendModal({ isOpen: false, invitation: null });
  };

  const invitationColumns: TableColumn<IInvitationTableData>[] = [
    {
      title: "Recipient",
      dataIndex: "inviteeFullName",
      render: (_, record) => (
        <div>
          <div className="table-primary-text">{record.inviteeFullName}</div>
          <div className="table-secondary-text">{record.inviteeEmail}</div>
        </div>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      render: (role) => (
        <span className={`role-badge ${role.toLowerCase()}`}>{role}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      // Every send attempt failed; the invitation is still pending but nobody got the email
      render: (status, record) =>
        status === "pending" && record.metadata?.emailFailedAt ? (
          <span
            className="status danger"
            title="The invitation email couldn't be delivered. Resend it to try again."
          >
            email failed
          </span>
        ) : (
          renderStatusBadge(status)
        ),
    },
    {
      title: "Date Sent",
      dataIndex: "createdAt",
      render: (date) => formatDate(date, { displayFormat: "shortMonth" }),
    },
    {
      title: "Expires",
      dataIndex: "expiresAt",
      render: (date) => formatDate(date, { displayFormat: "shortMonth" }),
    },
    {
      title: "Actions",
      dataIndex: "actions",
      render: (_, record) => {
        const canEdit = canEditInvitation(record.status);
        const canResend = canResendInvitation(record.status);
        const canRevoke = canRevokeInvitation(record.status);
        const isResendingThis = isResending && loadingItemId === record.iuid;
        const isRevokingThis = isRevoking && loadingItemId === record.iuid;

        if (record.status === "revoked") {
          return (
            <div className="table-actions">
              <Button
                label="Re-invite"
                className="btn-sm btn-outline"
                onClick={() => onReinvite(record)}
                title="Send a new invitation prefilled from this one"
              />
            </div>
          );
        }

        return (
          <div className="table-actions">
            <Button
              label="Edit"
              className={`btn-sm btn-primary ${!canEdit ? "btn-disabled" : ""}`}
              onClick={() => onEdit(record)}
              disabled={!canEdit || isResendingThis || isRevokingThis}
              title={
                !canEdit ? "Can only edit invitations with draft status" : ""
              }
            />

            <Button
              label={record.status === "draft" ? "Send" : "Resend"}
              loading={isResendingThis}
              loadingText="Resending..."
              className={`btn-sm btn-outline ${
                !canResend ? "btn-disabled" : ""
              }`}
              onClick={() => handleResendClick(record)}
              disabled={!canResend || isResendingThis || isRevokingThis}
              title={
                !canResend
                  ? "Can only resend draft, pending, or sent invitations"
                  : ""
              }
            />
            <Button
              label="Revoke"
              loading={isRevokingThis}
              loadingText="Revoking..."
              className={`btn-sm btn-danger ${
                !canRevoke ? "btn-disabled" : ""
              }`}
              onClick={() => handleRevokeClick(record)}
              disabled={!canRevoke || isResendingThis || isRevokingThis}
              title={
                !canRevoke
                  ? "Can only revoke invitations with draft, pending, or sent status"
                  : ""
              }
            />
          </div>
        );
      },
    },
  ];

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
  };

  const _onRevoke = (cuid: string, iuid: string, reason: string) => {
    if (revokeModal.invitation) {
      onRevoke(cuid, iuid, reason);
    }
    closeRevokeModal();
  };

  const _onResend = (cuid: string, iuid: string, customMessage?: string) => {
    if (resendModal.invitation) {
      onResend(cuid, iuid, customMessage);
    }
    closeResendModal();
  };

  return (
    <>
      <div className="flex-row">
        <div className="panels">
          <Panel variant="alt-2">
            <Table
              columns={invitationColumns}
              dataSource={invitations}
              withHeader={true}
              headerTitle="Recent Invitations"
              searchOpts={{
                value: searchValue,
                isVisible: !!invitations.length,
                placeholder: "Search by name or email...",
                onChange: handleSearchChange,
              }}
              filterOpts={{
                value: pagination.sortBy ?? "",
                isVisible: !!invitations.length,
                options: filterOptions,
                filterPlaceholder: "Sort by...",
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
              rowKey="iuid"
              emptyText={
                <EmptyState
                  icon={{ name: "bx-envelope", variant: "boxicon" }}
                  title="No invitations yet"
                  description="Invite team members, tenants, or vendors to get started. They'll appear here once invited."
                />
              }
            />
          </Panel>
        </div>
      </div>

      <RevokeInvitationModal
        cuid={cuid}
        isOpen={revokeModal.isOpen}
        invitation={revokeModal.invitation}
        onClose={closeRevokeModal}
        onConfirm={_onRevoke}
      />

      <ResendInvitationModal
        cuid={cuid}
        isOpen={resendModal.isOpen}
        invitation={resendModal.invitation}
        onClose={closeResendModal}
        onConfirm={_onResend}
      />
    </>
  );
};
