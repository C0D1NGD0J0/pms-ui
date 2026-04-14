"use client";
import { useAuth } from "@store/index";
import { Button } from "@components/FormElements";
import { useEntitlements } from "@hooks/contexts";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { invitationService } from "@services/invite";
import { PageHeader } from "@components/PageElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { useNotification } from "@hooks/useNotification";
import { UsageIndicator } from "@components/UsageIndicator";
import { withPageAccess } from "@src/components/PageAccessHOC";
import { useSSENotifications } from "@store/sseNotification.store";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IInvitationTableData } from "@interfaces/invitation.interface";
import { CsvUploadConfig, CsvUploadModal } from "@components/CsvUploadModal";
import { InvitationFormValues } from "@src/validations/invitation.validations";

import { InvitationPreview } from "./components/InvitationPreview";
import {
  InvitationPreviewModal,
  InvitationTableView,
  InvitationFormView,
} from "./view";
import {
  useInvitationFormBase,
  useInvitationPreview,
  useInvitationForm,
  useInvitationEdit,
  useGetInvitations,
} from "./hooks";

const SEAT_CONSUMING_ROLES = ["staff", "manager", "admin", "super_admin"];

const InviteUsers: React.FC = () => {
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);
  const [csvPreviewData, setCsvPreviewData] = useState<
    Array<Record<string, string | number>>
  >([]);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isRoleLocked, setIsRoleLocked] = useState(false);
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [editingInvitation, setEditingInvitation] =
    useState<IInvitationTableData | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const searchParams = useSearchParams();
  const { confirm, message } = useNotification();
  const queryClient = useQueryClient();
  const { client, user } = useAuth();
  const permission = useUnifiedPermissions();
  const { notifications } = useSSENotifications();
  const { canCreate, showUpgradeModal } = useEntitlements();

  const {
    filterOptions,
    invitations,
    totalCount,
    pagination,
    handlePageChange,
    handleSortByChange,
    handleSortDirectionChange,
  } = useGetInvitations(client?.cuid || "");

  const { handleSubmit, isSubmitting } = useInvitationForm();
  const { handleUpdate, isUpdating } = useInvitationEdit();

  const {
    showPreview,
    handleShowPreview,
    handleClosePreview,
    getRenderedEmailContent,
    isTemplateLoading,
    templateError,
  } = useInvitationPreview();
  const formBase = useInvitationFormBase();

  // Listen for CSV validation and import completion notifications
  useEffect(() => {
    const latestNotification = notifications[0];
    if (!latestNotification) return;

    const { metadata } = latestNotification;
    if (!metadata?.isTransient) return;

    // Handle CSV validation notifications
    if (metadata.jobType === "csv_validation") {
      // if validation completed successfully and has valid data
      if (metadata.stage === "completed" && metadata.validData) {
        setCsvPreviewData(metadata.validData);
      }
      // clear preview if validation failed
      if (metadata.stage === "failed") {
        setCsvPreviewData([]);
      }
    }

    // Handle CSV import completion - refresh invitation list
    if (
      metadata.jobType === "csv_invitation" &&
      metadata.stage === "completed"
    ) {
      setCsvPreviewData([]); // Clear preview if showing
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    }
  }, [notifications, queryClient, client?.cuid]);

  useEffect(() => {
    const email = searchParams.get("email");
    const role = searchParams.get("role");
    const firstName = searchParams.get("firstName");
    const lastName = searchParams.get("lastName");
    if (!email) return;

    setIsFormVisible(true);
    if (role) {
      formBase.handleRoleSelect(role as any);
      setIsRoleLocked(true);
    }
    formBase.invitationForm.setValues((prev: any) => ({
      ...prev,
      inviteeEmail: email,
      role: role || prev.role,
      personalInfo: {
        ...prev.personalInfo,
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
      },
    }));
    formBase.setActiveTab("details");
  }, []);

  const handleOpenCSVModal = () => {
    if (!canCreate("user")) {
      showUpgradeModal("Upgrade your plan to invite more users.");
      return;
    }
    setIsCSVModalOpen(true);
  };

  const handleCloseCSVModal = () => {
    setIsCSVModalOpen(false);
  };

  // const handlePreviewData = (data: any[]) => {
  //   setCsvPreviewData(data);
  // };

  const toggleFormVisibility = () => {
    setIsFormVisible(!isFormVisible);
  };

  const csvUploadConfig: CsvUploadConfig = {
    title: "Upload User Invitations via CSV",
    description:
      "Upload a CSV file containing user invitation information. The file should include the following columns: inviteeEmail, role, firstName, lastName and optionally phoneNumber, inviteMessage, expectedStartDate, cuid. For tenants, you can also include employer and emergency contact information.",
    templateUrl: "/templates/user-invitation.csv",
    templateName: "Download CSV Template",
    // showPreview: true,
    columns: [
      {
        name: "inviteeEmail",
        description: "Valid email address",
        required: true,
      },
      {
        name: "role",
        description: "manager, vendor, tenant, staff, or admin",
        required: true,
      },
      {
        name: "firstName",
        description: "User's first name (2-50 characters)",
        required: true,
      },
      {
        name: "lastName",
        description: "User's last name (2-50 characters)",
        required: true,
      },
      {
        name: "phoneNumber",
        description: "Phone number (10-20 digits)",
        required: false,
      },
      {
        name: "inviteMessage",
        description: "Custom message (max 500 chars)",
        required: false,
      },
      {
        name: "expectedStartDate",
        description: "Date in YYYY-MM-DD or MM/DD/YYYY format",
        required: false,
      },
      {
        name: "cuid",
        description: "Client unique identifier",
        required: false,
      },
      {
        name: "employerCompanyName",
        description: "Tenant only: Company name",
        required: false,
      },
      {
        name: "employerPosition",
        description: "Tenant only: Job position",
        required: false,
      },
      {
        name: "employerMonthlyIncome",
        description: "Tenant only: Monthly income (numeric)",
        required: false,
      },
      {
        name: "employerCompanyRef",
        description: "Tenant only: Company reference/contact name",
        required: false,
      },
      {
        name: "employerRefContactEmail",
        description: "Tenant only: Reference contact email",
        required: false,
      },
      {
        name: "emergencyContactName",
        description: "Tenant only: Emergency contact full name",
        required: false,
      },
      {
        name: "emergencyContactPhone",
        description: "Tenant only: Emergency contact phone",
        required: false,
      },
      {
        name: "emergencyContactRelationship",
        description: "Tenant only: Relationship (e.g., Spouse, Parent)",
        required: false,
      },
      {
        name: "emergencyContactEmail",
        description: "Tenant only: Emergency contact email",
        required: false,
      },
    ],
    serviceMethods: {
      validateCsv: (file: File) =>
        invitationService.validateInvitationCsv(client?.cuid || "", file),
      importCsv: (file: File) =>
        invitationService.importInvitationsFromCsv(client?.cuid || "", file),
    },
  };

  const onSubmit = (values: InvitationFormValues) => {
    // Tenants and vendors don't consume seats — only check limit for team members
    if (SEAT_CONSUMING_ROLES.includes(values.role) && !canCreate("user")) {
      showUpgradeModal("Upgrade your plan to invite more team members.");
      return;
    }

    if (isEditMode && editingInvitation) {
      handleUpdate(editingInvitation.iuid, values).then(() => {
        setIsEditMode(false);
        setEditingInvitation(null);
        setIsFormVisible(false);
        formBase.resetForm();
      });
    } else {
      handleSubmit(values);
      formBase.resetForm();
    }
  };

  const onSaveDraft = (values: InvitationFormValues) => {
    if (SEAT_CONSUMING_ROLES.includes(values.role) && !canCreate("user")) {
      showUpgradeModal("Upgrade your plan to invite more team members.");
      return;
    }

    const draftValues = {
      ...values,
      status: "draft" as const,
    };

    if (isEditMode && editingInvitation) {
      handleUpdate(editingInvitation.iuid, draftValues).then(() => {
        setIsEditMode(false);
        setEditingInvitation(null);
        setIsFormVisible(false);
        formBase.resetForm();
      });
    } else {
      handleSubmit(draftValues);
      formBase.resetForm();
    }
  };

  const onCancel = () => {
    const hasChanges = isEditMode || formBase.invitationForm.isDirty();

    if (hasChanges) {
      confirm({
        title: "Are you sure?",
        message: "Any unsaved changes will be lost.",
        onConfirm: () => {
          if (isEditMode) {
            setIsEditMode(false);
            setEditingInvitation(null);
          }
          setIsFormVisible(false);
          formBase.resetForm();
        },
        confirmText: "Yes, Cancel",
        cancelText: "Keep Editing",
        type: "warning",
      });
    } else {
      if (isEditMode) {
        setIsEditMode(false);
        setEditingInvitation(null);
      }
      setIsFormVisible(false);
      formBase.resetForm();
    }
  };

  const onPreview = () => {
    handleShowPreview(formBase.invitationForm.values, formBase.selectedRole);
  };

  const resendMutation = useMutation({
    mutationFn: ({
      iuid,
      cuid,
      customMessage,
    }: {
      iuid: string;
      cuid: string;
      customMessage?: string;
    }) => {
      setLoadingItemId(iuid);
      return invitationService.resendInvitation(cuid, iuid, {
        iuid,
        customMessage,
      });
    },
    onSuccess: () => {
      message.success("Invitation resent successfully");
      setLoadingItemId(null);
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    },
    onError: (error: any) => {
      setLoadingItemId(null);
      message.error(
        error?.response?.data?.message || "Failed to resend invitation"
      );
    },
  });

  const revokeMutation = useMutation({
    mutationFn: ({
      cuid,
      iuid,
      reason,
    }: {
      iuid: string;
      reason: string;
      cuid: string;
    }) => {
      setLoadingItemId(iuid);
      return invitationService.revokeInvitation(cuid, iuid, { reason });
    },
    onSuccess: () => {
      message.success("Invitation revoked successfully");
      setLoadingItemId(null);
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    },
    onError: (error: any) => {
      setLoadingItemId(null);
      message.error(
        error?.response?.data?.message || "Failed to revoke invitation"
      );
    },
  });

  const handleResend = (cuid: string, iuid: string, customMessage?: string) => {
    resendMutation.mutate({ cuid, iuid, customMessage });
  };

  const handleRevoke = (cuid: string, iuid: string, reason: string) => {
    revokeMutation.mutate({ cuid, iuid, reason });
  };

  const handleEdit = (invitation: IInvitationTableData) => {
    setEditingInvitation(invitation);
    setIsEditMode(true);
    setIsFormVisible(true);

    formBase.handleRoleSelect(invitation.role);
    formBase.invitationForm.setValues({
      inviteeEmail: invitation.inviteeEmail,
      role: invitation.role,
      status: invitation.status,
      personalInfo: {
        firstName: invitation.personalInfo?.firstName || "",
        lastName: invitation.personalInfo?.lastName || "",
        phoneNumber: invitation.personalInfo?.phoneNumber || "",
      },
      metadata: {
        inviteMessage: invitation.metadata?.inviteMessage || "",
      },
      employeeInfo: invitation.employeeInfo || {},
      vendorInfo: invitation.vendorInfo || {},
      tenantInfo: invitation.tenantInfo || {},
    });

    formBase.setActiveTab("details");
  };

  return (
    <div className="page add-users-page">
      <PageHeader
        title="Invite users"
        headerBtn={
          <div className="flex-row">
            <Button
              label={isFormVisible ? "Hide Form" : "Invite User"}
              className="btn-outline"
              icon={
                <i
                  className={`bx ${isFormVisible ? "bx-hide" : "bx-group"}`}
                ></i>
              }
              onClick={toggleFormVisibility}
            />
            <Button
              label="Upload users list"
              className="btn-outline"
              icon={<i className="bx bx-upload"></i>}
              onClick={handleOpenCSVModal}
            />
          </div>
        }
      />
      <UsageIndicator resource="user" />

      {isFormVisible && (
        <InvitationFormView
          onSubmit={onSubmit}
          formBase={formBase}
          onCancel={onCancel}
          permission={permission}
          onPreview={onPreview}
          onSaveDraft={onSaveDraft}
          isRoleLocked={isRoleLocked}
          isSubmitting={isEditMode ? isUpdating : isSubmitting}
          currentUserRole={user?.client?.role}
          editingInvitation={editingInvitation ?? undefined}
        />
      )}

      {!isFormVisible && (
        <InvitationTableView
          cuid={client?.cuid || ""}
          invitations={invitations}
          onResend={handleResend}
          onRevoke={handleRevoke}
          onEdit={handleEdit}
          filterOptions={filterOptions}
          totalCount={totalCount}
          pagination={pagination}
          handlePageChange={handlePageChange}
          handleSortByChange={handleSortByChange}
          handleSortDirectionChange={handleSortDirectionChange}
          isResending={resendMutation.isPending}
          isRevoking={revokeMutation.isPending}
          loadingItemId={loadingItemId || undefined}
        />
      )}

      <InvitationPreviewModal
        isOpen={showPreview}
        error={templateError}
        onClose={handleClosePreview}
        isLoading={isTemplateLoading}
        formData={formBase.invitationForm.values}
        renderContent={getRenderedEmailContent()}
      />

      <CsvUploadModal
        isOpen={isCSVModalOpen}
        onClose={handleCloseCSVModal}
        config={csvUploadConfig}
      />

      {csvPreviewData.length > 0 && (
        <InvitationPreview
          data={
            csvPreviewData as Array<{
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
  withPageAccess(InviteUsers, {
    requiredPermission: (p) => p.isStaffOrAbove,
  })
);
