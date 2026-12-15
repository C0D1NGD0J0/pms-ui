"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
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
import {
  DiscardInvitationModal,
  InvitationPreviewModal,
  InvitationTableView,
  InvitationFormView,
} from "./view";

const InviteUsers: React.FC = () => {
  const logic = useAddUsersLogic();
  const t = useTranslations("users.invitePage");

  return (
    <div className="page add-users-page">
      <PageHeader
        title={t("title")}
        headerBtn={
          <div className="flex-row">
            <Button
              label={logic.isFormVisible ? t("hideForm") : t("inviteUser")}
              className="btn-outline"
              icon={
                <i
                  className={`bx ${logic.isFormVisible ? "bx-hide" : "bx-group"}`}
                ></i>
              }
              onClick={logic.toggleFormVisibility}
              disabled={logic.isSubmittingForm}
            />
            <Button
              label={t("uploadList")}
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
          onPreview={logic.onPreview}
          onSaveDraft={logic.onSaveDraft}
          isRoleLocked={logic.isRoleLocked}
          isSubmitting={logic.isSubmittingForm}
          currentUserRole={logic.user?.client?.role}
          editingInvitation={logic.editingInvitation ?? undefined}
          adminSupervisorOptions={logic.adminSupervisorOptions}
          managerSupervisorOptions={logic.managerSupervisorOptions}
          staffSupervisorOptions={logic.staffSupervisorOptions}
          ownerUnitOptions={logic.ownerUnitOptions}
        />
      )}

      {!logic.isFormVisible && (
        <InvitationTableView
          cuid={logic.client?.cuid || ""}
          invitations={logic.invitations}
          onResend={logic.handleResend}
          onRevoke={logic.handleRevoke}
          onEdit={logic.handleEdit}
          onReinvite={logic.handleReinvite}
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

      <DiscardInvitationModal
        isOpen={logic.isDiscardOpen}
        onKeepEditing={logic.keepEditing}
        onDiscard={logic.discardChanges}
      />

      <CsvUploadModal
        isOpen={logic.isCSVModalOpen}
        onClose={logic.handleCloseCSVModal}
        config={logic.csvUploadConfig}
      />
    </div>
  );
};

export default withClientAccess(
  withPageAccess(withActiveSubscription(InviteUsers), {
    requiredPermission: (p) => p.isManagerOrAbove,
  }),
  { navKey: "users.add" }
);
