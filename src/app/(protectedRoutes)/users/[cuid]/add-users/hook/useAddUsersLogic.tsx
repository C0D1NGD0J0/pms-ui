"use client";
import { TourId } from "@src/tours";
import { useAuth } from "@store/index";
import { useTour } from "@hooks/useTour";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { EventTypes } from "@services/events";
import { useEvent } from "@hooks/event/useEvent";
import { useSearchParams } from "next/navigation";
import { useEntitlements } from "@hooks/contexts";
import { getApiErrorMessage } from "@utils/helpers";
import { invitationService } from "@services/invite";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { IInvitationTableData } from "@interfaces/invitation.interface";
import { SEAT_CONSUMING_ROLES, INVITATION_STATUS } from "@utils/constants";
import { InvitationFormValues } from "@src/validations/invitation.validations";
import { useGetClientPropertyManagers } from "@properties/hooks/queries/useGetClientPropertyManagers";

import { getUserCsvUploadConfig } from "../utils/csvUploadConfig";
import {
  useInvitationFormBase,
  useInvitationPreview,
  useOwnerUnitOptions,
  useInvitationForm,
  useInvitationEdit,
  useGetInvitations,
} from "../hooks";

// Saved invitations keep role info under metadata; its reportsTo is the supervisor's uid
const getInvitationEmployeeInfo = (invitation: IInvitationTableData) => {
  const employeeInfo =
    invitation.employeeInfo || invitation.metadata?.employeeInfo;
  if (!employeeInfo) return {};
  return {
    ...employeeInfo,
    startDate: employeeInfo.startDate
      ? new Date(employeeInfo.startDate)
      : undefined,
  };
};

export function useAddUsersLogic() {
  const tCsv = useTranslations("users.csvUpload");
  const t = useTranslations("users.invitePage");
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isRoleLocked, setIsRoleLocked] = useState(false);
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [editingInvitation, setEditingInvitation] =
    useState<IInvitationTableData | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const searchParams = useSearchParams();
  const { message } = useNotification();
  const queryClient = useQueryClient();
  const { client, user } = useAuth();
  const { canCreate, showUpgradeModal } = useEntitlements();
  const cuid = client?.cuid || "";

  useEvent(EventTypes.INVITATION_UPDATED, () => {
    queryClient.invalidateQueries({ queryKey: [`/invitations/${cuid}`, cuid] });
  });

  // Supervisor options for employeeInfo.reportsTo — values are user uids
  const { propertyManagers: superAdminOptions } = useGetClientPropertyManagers(
    cuid,
    { role: "super-admin" }
  );
  const { propertyManagers: adminOptions } = useGetClientPropertyManagers(
    cuid,
    { role: "admin" }
  );
  const { propertyManagers: managerOptions } = useGetClientPropertyManagers(
    cuid,
    { role: "manager" }
  );
  // An admin reports to the account owner, a manager to an admin or the owner,
  // and staff can also report to a manager
  const adminSupervisorOptions = superAdminOptions;
  const managerSupervisorOptions = [...superAdminOptions, ...adminOptions];
  const staffSupervisorOptions = [
    ...managerSupervisorOptions,
    ...managerOptions,
  ];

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

  const formBase = useInvitationFormBase({
    hasSuperAdmin: adminSupervisorOptions.length > 0,
  });

  // An owner is invited for one unit: property → unit choices for the owner tab
  const ownerUnitOptions = useOwnerUnitOptions(
    cuid,
    formBase.invitationForm.values.ownerInfo?.propertyId ?? "",
    formBase.selectedRole === "owner"
  );

  useTour(TourId.USER_MANAGEMENT, { waitForSelector: ".page-header" });

  useEffect(() => {
    const email = searchParams.get("email");
    const role = searchParams.get("role");
    const firstName = searchParams.get("firstName");
    const lastName = searchParams.get("lastName");
    if (!email && !role) return;

    setIsFormVisible(true);
    if (role) {
      formBase.handleRoleSelect(role as any);
      // Lock only when re-inviting a specific person; a bare ?role= (e.g. the
      // tenants page "Add new tenant" button) just preselects it.
      setIsRoleLocked(!!email);
    }
    if (!email) return;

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

  // No seat gate here: tenant/vendor rows don't use seats, and the import trims
  // employee rows beyond the plan's seats and reports them as row errors.
  const handleOpenCSVModal = () => {
    setIsCSVModalOpen(true);
  };

  const handleCloseCSVModal = () => {
    setIsCSVModalOpen(false);
  };

  const toggleFormVisibility = () => {
    setIsFormVisible(!isFormVisible);
  };

  const csvUploadConfig = getUserCsvUploadConfig(cuid, tCsv, ({ action }) => {
    if (action === "import") {
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${cuid}`, cuid],
      });
    }
  });

  const onSubmit = (values: InvitationFormValues) => {
    if (SEAT_CONSUMING_ROLES.includes(values.role) && !canCreate("user")) {
      showUpgradeModal(t("upgradeForSeats"));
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
      showUpgradeModal(t("upgradeForSeats"));
      return;
    }

    const draftValues = {
      ...values,
      status: INVITATION_STATUS.DRAFT,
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

  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const closeForm = () => {
    if (isEditMode) {
      setIsEditMode(false);
      setEditingInvitation(null);
    }
    setIsFormVisible(false);
    formBase.resetForm();
  };

  const onCancel = () => {
    const hasChanges = isEditMode || formBase.invitationForm.isDirty();
    if (hasChanges) {
      setIsDiscardOpen(true);
    } else {
      closeForm();
    }
  };

  const discardChanges = () => {
    setIsDiscardOpen(false);
    closeForm();
  };

  const keepEditing = () => setIsDiscardOpen(false);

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
      message.success(t("resent"));
      setLoadingItemId(null);
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    },
    onError: (error: any) => {
      setLoadingItemId(null);
      message.error(getApiErrorMessage(error, t("resendFailed")));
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
      message.success(t("revoked"));
      setLoadingItemId(null);
      queryClient.invalidateQueries({
        queryKey: [`/invitations/${client?.cuid}`, client?.cuid],
      });
    },
    onError: (error: any) => {
      setLoadingItemId(null);
      message.error(getApiErrorMessage(error, t("revokeFailed")));
    },
  });

  const handleResend = (cuid: string, iuid: string, customMessage?: string) => {
    resendMutation.mutate({ cuid, iuid, customMessage });
  };

  const handleRevoke = (cuid: string, iuid: string, reason: string) => {
    revokeMutation.mutate({ cuid, iuid, reason });
  };

  const fillFormFromInvitation = (
    invitation: IInvitationTableData,
    status: IInvitationTableData["status"]
  ) => {
    setIsFormVisible(true);

    formBase.handleRoleSelect(invitation.role);
    formBase.invitationForm.setValues({
      inviteeEmail: invitation.inviteeEmail,
      role: invitation.role,
      status,
      personalInfo: {
        firstName: invitation.personalInfo?.firstName || "",
        lastName: invitation.personalInfo?.lastName || "",
        phoneNumber: invitation.personalInfo?.phoneNumber || "",
      },
      metadata: {
        inviteMessage: invitation.metadata?.inviteMessage || "",
      },
      employeeInfo: getInvitationEmployeeInfo(invitation),
      vendorInfo: invitation.vendorInfo || {},
      tenantInfo: invitation.tenantInfo || {},
    });

    formBase.setActiveTab("details");
  };

  const handleEdit = (invitation: IInvitationTableData) => {
    setEditingInvitation(invitation);
    setIsEditMode(true);
    fillFormFromInvitation(invitation, invitation.status);
  };

  // A revoked invitation stays final; re-inviting sends a new one prefilled from it
  const handleReinvite = (invitation: IInvitationTableData) => {
    setEditingInvitation(null);
    setIsEditMode(false);
    fillFormFromInvitation(invitation, INVITATION_STATUS.PENDING);
  };

  return {
    client,
    user,
    filterOptions,
    invitations,
    totalCount,
    pagination,
    isFormVisible,
    isRoleLocked,
    isEditMode,
    isSubmittingForm: isEditMode ? isUpdating : isSubmitting,
    editingInvitation,
    formBase,
    adminSupervisorOptions,
    managerSupervisorOptions,
    staffSupervisorOptions,
    ownerUnitOptions,
    showPreview,
    isTemplateLoading,
    templateError,
    isCSVModalOpen,
    loadingItemId,
    resendMutation,
    revokeMutation,
    csvUploadConfig,
    getRenderedEmailContent,
    handleClosePreview,
    toggleFormVisibility,
    handleOpenCSVModal,
    handleCloseCSVModal,
    onSubmit,
    onSaveDraft,
    onCancel,
    isDiscardOpen,
    discardChanges,
    keepEditing,
    onPreview,
    handleResend,
    handleRevoke,
    handleEdit,
    handleReinvite,
    handlePageChange,
    handleSortByChange,
    handleSortDirectionChange,
  };
}
