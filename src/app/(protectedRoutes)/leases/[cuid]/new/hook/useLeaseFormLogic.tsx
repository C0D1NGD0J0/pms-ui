"use client";

import { useAuth } from "@store/index";
import { useRouter } from "next/navigation";
import { leaseService } from "@services/lease";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import React, { useCallback, useState } from "react";
import { useNotification } from "@hooks/useNotification";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  getPickedLeaseFiles,
  getLeaseMediaKey,
} from "@leases/utils/leaseMedia";

import { useLeaseFormManagement } from "../../hooks";

interface UseLeaseFormLogicProps {
  params: Promise<{
    cuid: string;
  }>;
}

export function useLeaseFormLogic({ params }: UseLeaseFormLogicProps) {
  const { cuid } = React.use(params);
  const router = useRouter();
  const { client } = useAuth();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const formManagement = useLeaseFormManagement({
    cuid,
    mode: "create",
  });

  // A new lease has no cached detail yet — only the lists are refreshed
  const leaseMedia = useOptimisticMedia({
    queryKey: getLeaseMediaKey(cuid),
    invalidateKeys: [
      LEASE_QUERY_KEYS.getFilteredLeases(cuid),
      LEASE_QUERY_KEYS.getLeaseStats(cuid),
    ],
  });

  const [showCoTenantWarning, setShowCoTenantWarning] = useState(false);
  const [showAutoRenewalWarning, setShowAutoRenewalWarning] = useState(false);

  const createLeaseMutation = useMutation({
    mutationFn: (data: Partial<LeaseFormValues>) =>
      leaseService.createLease(client?.cuid || "", data),
    onSuccess: (result) => {
      if (result.data.success) {
        openNotification(
          "success",
          "Lease Created",
          "Lease has been created successfully!"
        );
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getFilteredLeases(client?.cuid || cuid),
        });
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseStats(client?.cuid || cuid),
        });
        router.push(`/leases/${client?.cuid}`);
      } else {
        const errors = result.data.errors as { message: string }[] | undefined;
        const errorMessage = errors?.length
          ? errors.map((e) => `• ${e.message}`).join("\n")
          : result.data.message || "Failed to create lease";
        openNotification("error", "Creation Failed", errorMessage);
      }
    },
    onError: (error: any) => {
      const errors = error.response?.data?.errors as
        | { message: string }[]
        | undefined;
      const errorMessage = errors?.length
        ? errors.map((e) => `• ${e.message}`).join("\n")
        : error.response?.data?.message ||
          "Failed to create lease. Please try again.";
      openNotification("error", "Creation Failed", errorMessage);
    },
  });

  const handleCreateSubmit = useCallback(async () => {
    if (!client?.cuid) {
      openNotification("error", "Error", "Client information not found");
      return;
    }

    formManagement.setHasAttemptedSubmit(true);
    const validation = formManagement.leaseForm.validate();
    if (validation.hasErrors) {
      openNotification(
        "error",
        "Validation Error",
        "Please fix all form errors before submitting"
      );
      return;
    }

    const submitLease = async () => {
      try {
        const { values } = formManagement.leaseForm;
        // The API rejects an empty move-in date and late fee days below 1, so leave
        // both out when they're not set (the form defaults them to "" and 0)
        const { moveInDate, ...duration } = values.duration;
        const { lateFeeDays, ...fees } = values.fees;
        const leaseData = {
          ...values,
          cuid: client.cuid,
          duration: {
            ...duration,
            ...(moveInDate && { moveInDate }),
          },
          fees: {
            ...fees,
            ...(lateFeeDays && lateFeeDays > 0 ? { lateFeeDays } : {}),
          },
          coTenants: formManagement.leaseForm.values.coTenants?.filter(
            (ct) => ct.name && ct.email && ct.phone
          ),
        };

        await leaseMedia.upload(getPickedLeaseFiles(leaseData), () =>
          createLeaseMutation.mutateAsync(leaseData)
        );
      } catch {
        // Error already handled by createLeaseMutation onError
      }
    };

    formManagement.confirmAutoAdjustments(() => void submitLease());
  }, [
    client,
    formManagement.leaseForm,
    formManagement.confirmAutoAdjustments,
    createLeaseMutation,
    leaseMedia,
    openNotification,
  ]);

  const proceedToCoTenantCheck = useCallback(() => {
    const hasCoTenants =
      formManagement.leaseForm.values.coTenants &&
      formManagement.leaseForm.values.coTenants.length > 0;

    if (!hasCoTenants) {
      setShowCoTenantWarning(true);
      return;
    }

    handleCreateSubmit();
  }, [formManagement.leaseForm.values.coTenants, handleCreateSubmit]);

  const handleCreateLease = useCallback(() => {
    const autoRenew = formManagement.leaseForm.values.renewalOptions?.autoRenew;

    if (!autoRenew) {
      setShowAutoRenewalWarning(true);
      return;
    }

    proceedToCoTenantCheck();
  }, [
    formManagement.leaseForm.values.renewalOptions?.autoRenew,
    proceedToCoTenantCheck,
  ]);

  const handleConfirmAutoRenewalWarning = useCallback(() => {
    setShowAutoRenewalWarning(false);
    proceedToCoTenantCheck();
  }, [proceedToCoTenantCheck]);

  const handleConfirmWithoutCoTenants = useCallback(() => {
    setShowCoTenantWarning(false);
    handleCreateSubmit();
  }, [handleCreateSubmit]);

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  // Section the accordion shows; kept in sync with clicks inside the accordion
  const [openSectionId, setOpenSectionId] = useState("property");

  // From the "needs attention" hint: open the section and show its inline errors
  const handleGoToSection = useCallback(
    (sectionId: string) => {
      setOpenSectionId(sectionId);
      formManagement.setHasAttemptedSubmit(true);
      formManagement.leaseForm.validate();
    },
    [formManagement]
  );

  return {
    cuid,
    autoAdjustmentsConfirm: formManagement.autoAdjustmentsConfirm,
    leaseForm: formManagement.leaseForm,
    isSubmitting: createLeaseMutation.isPending,
    isFormValid: formManagement.isFormValid,
    incompleteSections: formManagement.incompleteSections,
    openSectionId,
    setOpenSectionId,
    handleGoToSection,
    accordionItems: formManagement.accordionItems,
    showCoTenantWarning,
    setShowCoTenantWarning,
    showAutoRenewalWarning,
    setShowAutoRenewalWarning,
    isDuplicating: formManagement.isDuplicating,
    duplicateSource: formManagement.duplicateSource,
    duplicateError: formManagement.duplicateError,
    handleCreateLease,
    handleConfirmAutoRenewalWarning,
    handleConfirmWithoutCoTenants,
    handleCancel,
  };
}
