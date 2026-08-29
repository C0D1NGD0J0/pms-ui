"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { PageHeader } from "@components/PageElements";
import { CsvUploadModal } from "@components/CsvUploadModal";
import { UsageIndicator } from "@components/UsageIndicator";
import { withPageAccess } from "@src/components/PageAccessHOC";
import {
  withActiveSubscription,
  withClientAccess,
} from "@hooks/permissionHOCs";

import { useAddUsersLogic } from "./hook";
import { InvitationPreview } from "./components/InvitationPreview";
import {
  InvitationPreviewModal,
  InvitationTableView,
  InvitationFormView,
} from "./view";

const InviteUsers: React.FC = () => {
  const logic = useAddUsersLogic();

  return (
    <div className="page add-users-page">
      <PageHeader
        title="Invite users"
        headerBtn={
          <div className="flex-row">
            <Button
              label={logic.isFormVisible ? "Hide Form" : "Invite User"}
              className="btn-outline"
              icon={
                <i
                  className={`bx ${logic.isFormVisible ? "bx-hide" : "bx-group"}`}
                ></i>
              }
              onClick={logic.toggleFormVisibility}
            />
            <Button
              label="Upload users list"
              className="btn-outline"
              icon={<Icon name="bx-upload" />}
              onClick={logic.handleOpenCSVModal}
            />
          </div>
        }
      />
      <UsageIndicator resource="user" />

      {logic.isFormVisible && (
        <InvitationFormView
          onSubmit={logic.onSubmit}
          formBase={logic.formBase}
          onCancel={logic.onCancel}
          permission={logic.permission}
          onPreview={logic.onPreview}
          onSaveDraft={logic.onSaveDraft}
          isRoleLocked={logic.isRoleLocked}
          isSubmitting={logic.isSubmittingForm}
          currentUserRole={logic.user?.client?.role}
          editingInvitation={logic.editingInvitation ?? undefined}
          adminOptions={logic.adminOptions}
          managerOptions={logic.managerOptions}
        />
      )}

      {!logic.isFormVisible && (
        <InvitationTableView
          cuid={logic.client?.cuid || ""}
          invitations={logic.invitations}
          onResend={logic.handleResend}
          onRevoke={logic.handleRevoke}
          onEdit={logic.handleEdit}
          filterOptions={logic.filterOptions}
          totalCount={logic.totalCount}
          pagination={logic.pagination}
          handlePageChange={logic.handlePageChange}
          handleSortByChange={logic.handleSortByChange}
          handleSortDirectionChange={logic.handleSortDirectionChange}
          isResending={logic.resendMutation.isPending}
          isRevoking={logic.revokeMutation.isPending}
          loadingItemId={logic.loadingItemId || undefined}
        />
      )}

      <InvitationPreviewModal
        isOpen={logic.showPreview}
        error={logic.templateError}
        onClose={logic.handleClosePreview}
        isLoading={logic.isTemplateLoading}
        formData={logic.formBase.invitationForm.values}
        renderContent={logic.getRenderedEmailContent()}
      />

      <CsvUploadModal
        isOpen={logic.isCSVModalOpen}
        onClose={logic.handleCloseCSVModal}
        config={logic.csvUploadConfig}
      />

      {logic.csvPreviewData.length > 0 && (
        <InvitationPreview
          data={
            logic.csvPreviewData as Array<{
              inviteeEmail: string;
              role: string;
              firstName: string;
              lastName: string;
              phoneNumber?: string;
              inviteMessage?: string;
              expectedStartDate?: string;
              cuid?: string;
            }>
          }
        />
      )}
    </div>
  );
};

export default withClientAccess(
  withPageAccess(withActiveSubscription(InviteUsers), {
    requiredPermission: (p) => p.isStaffOrAbove,
  }),
  { navKey: "users.add" }
);
