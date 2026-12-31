"use client";

import { useAuth } from "@store/index";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { leaseService } from "@services/lease";
import { extractChanges } from "@utils/helpers";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import React, { useCallback, useState } from "react";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useLeaseFormManagement, useGetLeaseByLuid } from "@leases/hooks";
import { LeaseValidationResult, canEditLease } from "@utils/leaseHelpers";
import {
  mergeSavedLeaseDocuments,
  getPickedLeaseFiles,
  getLeaseMediaKey,
} from "@leases/utils/leaseMedia";

interface UseLeaseEditLogicProps {
  params: Promise<{
    cuid: string;
    luid: string;
  }>;
}

export function useLeaseEditLogic({ params }: UseLeaseEditLogicProps) {
  const { cuid, luid } = React.use(params);
  const router = useRouter();
  const { client } = useAuth();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const { currentRole, isStaff } = useUnifiedPermissions();
  const t = useTranslations("leases");

  const formManagement = useLeaseFormManagement({
    cuid,
    mode: "edit",
    luid,
  });

  // Staff may only edit leases under their control; the detail response says which
  const { data: leaseDetail } = useGetLeaseByLuid(
    isStaff ? cuid : "",
    isStaff ? luid : ""
  );
  const isOutsideStaffControl =
    isStaff && leaseDetail?.permissions?.canEdit === false;

  const validationResult: LeaseValidationResult = isOutsideStaffControl
    ? {
        canProceed: false,
        reason: t("editNotUnderControl"),
        action: "error",
      }
    : formManagement.leaseData && !formManagement.isLoadingEdit
      ? canEditLease(formManagement.leaseData, currentRole)
      : { canProceed: true };

  const isLimitedEdit = formManagement.isLimitedEdit;

  const leaseData = formManagement.leaseData;

  // Seeds the lease detail cache with the saved documents and refetches it (and the lists)
  const leaseMedia = useOptimisticMedia({
    queryKey: getLeaseMediaKey(cuid, luid),
    mergeSaved: mergeSavedLeaseDocuments,
    invalidateKeys: [
      LEASE_QUERY_KEYS.getFilteredLeases(cuid),
      LEASE_QUERY_KEYS.getLeaseStats(cuid),
    ],
  });

  const [showCoTenantWarning, setShowCoTenantWarning] = useState(false);
  // Section the accordion shows; the "needs attention" links open sections here
  const [openSectionId, setOpenSectionId] = useState("property");
  const handleGoToSection = useCallback(
    (sectionId: string) => {
      setOpenSectionId(sectionId);
      formManagement.leaseForm.validate();
    },
    [formManagement.leaseForm]
  );
  const [showPropertyChangeWarning, setShowPropertyChangeWarning] =
    useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  const updateLeaseMutation = useMutation({
    mutationFn: ({
      cuid,
      luid,
      data,
    }: {
      cuid: string;
      luid: string;
      data: Partial<LeaseFormValues>;
    }) => leaseService.updateLease(cuid, luid, data),
    onSuccess: (result) => {
      if (result.success) {
        openNotification(
          "success",
          "Lease Updated",
          "Lease has been updated successfully!"
        );
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getFilteredLeases(client?.cuid || cuid),
        });
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseStats(client?.cuid || cuid),
        });
        router.push(`/leases/${client?.cuid}`);
      } else {
        openNotification(
          "error",
          "Update Failed",
          result.message || "Failed to update lease"
        );
      }
    },
    onError: (error) => handleMutationError(error, "Failed to update lease."),
  });

  const signatureRequestMutation = useMutation({
    mutationFn: ({
      cuid,
      luid,
      action,
    }: {
      cuid: string;
      luid: string;
      action: "send" | "cancel";
    }) => leaseService.signatureRequest(cuid, luid, action),
    onSuccess: (result) => {
      if (result.success) {
        openNotification(
          "success",
          "Signature Request Sent",
          result?.message || "Signature request has been sent successfully!"
        );
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getFilteredLeases(client?.cuid || cuid),
        });
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseStats(client?.cuid || cuid),
        });
        router.push(`/leases/${client?.cuid}`);
      } else {
        openNotification(
          "error",
          "Signature Request Failed",
          result.message || "Failed to send signature request"
        );
      }
    },
    onError: (error) =>
      handleMutationError(error, "Failed to send signature request."),
  });

  const handleUpdateSubmit = useCallback(async () => {
    const { originalValues } = formManagement;
    if (!originalValues) {
      return;
    }

    const validation = formManagement.leaseForm.validate();
    if (validation.hasErrors) {
      openNotification(
        "error",
        "Validation Error",
        "Please fix all form errors before submitting"
      );
      return;
    }

    const submitChanges = async () => {
      try {
        const changedValues: Partial<LeaseFormValues> | null = extractChanges(
          originalValues,
          formManagement.leaseForm.values,
          {
            ignoreKeys: [
              "cuid",
              "tenantInfo",
              "luid",
              "leaseNumber",
              "createdAt",
              "createdBy",
            ],
          }
        );

        if (changedValues && Object.keys(changedValues).length > 0) {
          await leaseMedia.upload(getPickedLeaseFiles(changedValues), () =>
            updateLeaseMutation.mutateAsync({
              cuid,
              luid,
              data: changedValues,
            })
          );
        } else {
          openNotification(
            "info",
            "No Changes",
            "No changes detected to update"
          );
        }
      } catch {
        // handled by mutation onError
      }
    };

    formManagement.confirmAutoAdjustments(() => void submitChanges());
  }, [
    cuid,
    luid,
    formManagement.leaseForm,
    formManagement.originalValues,
    formManagement.confirmAutoAdjustments,
    updateLeaseMutation,
    leaseMedia,
    openNotification,
    router,
  ]);

  const handleUpdateLease = useCallback(() => {
    const propertyAddressChanged =
      formManagement.originalValues?.property?.address !==
      formManagement.leaseForm.values.property.address;

    if (propertyAddressChanged) {
      setShowPropertyChangeWarning(true);
      return;
    }

    const hasCoTenants =
      formManagement.leaseForm.values.coTenants &&
      formManagement.leaseForm.values.coTenants.length > 0;

    if (!hasCoTenants) {
      setShowCoTenantWarning(true);
      return;
    }

    handleUpdateSubmit();
  }, [
    formManagement.leaseForm.values.coTenants,
    formManagement.leaseForm.values.property.address,
    formManagement.originalValues?.property?.address,
    handleUpdateSubmit,
  ]);

  const handleSignatureRequest = useCallback(
    async (action: "send" | "cancel") => {
      await signatureRequestMutation.mutateAsync({ cuid, luid, action });
      setShowSignatureModal(false);
    },
    [cuid, luid, signatureRequestMutation]
  );

  const handleConfirmPropertyChange = useCallback(() => {
    setShowPropertyChangeWarning(false);

    const hasCoTenants =
      formManagement.leaseForm.values.coTenants &&
      formManagement.leaseForm.values.coTenants.length > 0;

    if (!hasCoTenants) {
      setShowCoTenantWarning(true);
      return;
    }

    handleUpdateSubmit();
  }, [formManagement.leaseForm.values.coTenants, handleUpdateSubmit]);

  const handleConfirmWithoutCoTenants = useCallback(() => {
    setShowCoTenantWarning(false);
    handleUpdateSubmit();
  }, [handleUpdateSubmit]);

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  return {
    cuid,
    luid,
    autoAdjustmentsConfirm: formManagement.autoAdjustmentsConfirm,
    leaseForm: formManagement.leaseForm,
    isSubmitting: updateLeaseMutation.isPending,
    html: formManagement.html,
    isLoadingPreview: formManagement.isLoadingPreview,
    isFormValid: formManagement.isFormValid,
    incompleteSections: formManagement.incompleteSections,
    openSectionId,
    setOpenSectionId,
    handleGoToSection,
    accordionItems: formManagement.accordionItems,
    showCoTenantWarning,
    setShowCoTenantWarning,
    showPropertyChangeWarning,
    setShowPropertyChangeWarning,
    showSignatureModal,
    setShowSignatureModal,
    isEditing: formManagement.isEditing,
    editLuid: formManagement.editLuid || null,
    leaseStatus: formManagement.leaseStatus,
    leaseData,
    isLoadingEdit: formManagement.isLoadingEdit,
    editError: formManagement.editError,
    hasUnsavedChanges: formManagement.hasUnsavedChanges,
    validationResult,
    isLimitedEdit,
    handleUpdateLease,
    handleConfirmPropertyChange,
    handleConfirmWithoutCoTenants,
    handlePreviewClick: formManagement.handlePreviewClick,
    handleCancel,
    clearPreview: formManagement.clearPreview,
    existingDocuments: formManagement.existingDocuments,

    requestSignatures: handleSignatureRequest,
    signatureRequestError: signatureRequestMutation.error,
    isSignatureRequestLoading: signatureRequestMutation.isPending,
  };
}
