"use client";

import { TourId } from "@src/tours";
import { Icon } from "@components/Icon";
import { useTour } from "@hooks/useTour";
import { useTranslations } from "next-intl";
import { EventTypes } from "@services/events";
import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { TabItem } from "@components/Tab/interface";
import { DocumentsTab } from "@components/UserDetail";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useGetLeaseByLuid } from "@leases/hooks/index";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useSearchParams, useRouter } from "next/navigation";
import { ActivityTab } from "@leases/components/ActivityTab";
import { FinancialTab } from "@leases/components/FinancialTab";
import { LEASE_QUERY_KEYS, LEASE_STATUS } from "@utils/constants";
import { useGetLeasePreview } from "@leases/hooks/useLeasePreview";
import React, { useCallback, useEffect, useState, use } from "react";
import { LeaseDetailsTab } from "@leases/components/LeaseDetailsTab";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { PropertyTenantTab } from "@leases/components/PropertyTenantTab";
import type { TerminateLeasePayload } from "@interfaces/lease.interface";
import type { OffboardingStatus } from "@interfaces/offboarding.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

import { PaymentsTab } from "../../components/PaymentsTab";

interface UseLeaseDetailLogicProps {
  params: Promise<{
    cuid: string;
    luid: string;
  }>;
}

export function useLeaseDetailLogic({ params }: UseLeaseDetailLogicProps) {
  const router = useRouter();
  const t = useTranslations("leases");
  const permissions = useUnifiedPermissions();
  useCurrentUser();
  const { luid, cuid } = use(params);
  const queryClient = useQueryClient();

  useEvent(
    EventTypes.LEASE_UPDATED,
    useCallback(
      (data: any) => {
        if (data?.luid === luid || data?.resourceUId === luid) {
          queryClient.invalidateQueries({
            queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
          });
        }
      },
      [queryClient, cuid, luid]
    )
  );

  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const {
    data: responseData,
    isLoading,
    error,
  } = useGetLeaseByLuid(cuid, luid);
  const lease = responseData?.lease;

  const { data: paymentsData } = useQuery({
    queryKey: ["lease-payments", cuid, luid],
    queryFn: () => paymentService.listPayments(cuid, { luid, limit: 50 }),
    enabled: !!cuid && !!luid && !!lease,
    throwOnError: false,
  });
  const leasePayments = paymentsData?.data?.items ?? [];

  const { previewHtml, isLoadingPreview, fetchPreview } = useGetLeasePreview(
    cuid,
    luid
  );

  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [showManualActivationModal, setShowManualActivationModal] =
    useState(false);
  const [showTerminateModal, setShowTerminateModal] = useState(false);
  const [showCancelSignatureModal, setShowCancelSignatureModal] =
    useState(false);
  const [showRenewalConfirmationModal, setShowRenewalConfirmationModal] =
    useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    if (lease && lease.status === LEASE_STATUS.DRAFT_RENEWAL) {
      router.replace(`/leases/${cuid}/${luid}/renew`);
    }
  }, [lease, cuid, luid, router]);

  useEffect(() => {
    const showChanges = searchParams.get("showChanges");
    if (
      showChanges === "true" &&
      responseData?.lease?.pendingChangesPreview &&
      !isChangesModalOpen
    ) {
      setIsChangesModalOpen(true);

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete("showChanges");
      router.replace(newUrl.pathname, { scroll: false });
    }
  }, [
    searchParams,
    responseData?.lease?.pendingChangesPreview,
    isChangesModalOpen,
    router,
  ]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleViewChanges = useCallback(() => {
    setIsChangesModalOpen(true);
  }, []);

  const closeChangesModal = useCallback(() => {
    setIsChangesModalOpen(false);
  }, []);

  const sendForSignatureMutation = useMutation({
    mutationFn: () => leaseService.signatureRequest(cuid, luid, "send"),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Sent for Signature",
        "Lease has been sent for signature successfully."
      );
      setShowSignatureModal(false);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to send lease for signature."),
  });

  const approveLeaseChangesMutation = useMutation({
    mutationFn: (notes?: string) =>
      leaseService.approveLease(cuid, luid, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Changes Approved",
        "Lease changes have been approved."
      );
      setIsChangesModalOpen(false);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to approve lease changes."),
  });

  const rejectLeaseChangesMutation = useMutation({
    mutationFn: (reason: string) =>
      leaseService.rejectLease(cuid, luid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Changes Rejected",
        "Lease changes have been rejected."
      );
      setIsChangesModalOpen(false);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to reject lease changes."),
  });

  const handleApproveChanges = useCallback(
    async (notes?: string) => {
      await approveLeaseChangesMutation.mutateAsync(notes);
    },
    [approveLeaseChangesMutation]
  );

  const handleRejectChanges = useCallback(
    async (reason: string) => {
      await rejectLeaseChangesMutation.mutateAsync(reason);
    },
    [rejectLeaseChangesMutation]
  );

  const handleModalSuccess = useCallback(() => {
    setIsChangesModalOpen(false);
    queryClient.invalidateQueries({
      queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
    });
  }, [queryClient, cuid, luid]);

  const handleSendForSignature = useCallback(async () => {
    await sendForSignatureMutation.mutateAsync();
  }, [sendForSignatureMutation]);

  const handlePreviewLease = useCallback(() => {
    setShowPreviewModal(true);
  }, []);

  const handleGeneratePreview = useCallback(() => {
    fetchPreview();
  }, [fetchPreview]);

  const manualActivationMutation = useMutation({
    mutationFn: (data: { notes?: string }) =>
      leaseService.manuallyActivateLease(cuid, luid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Lease Activated",
        "Lease has been manually activated. Tenant can now access their portal."
      );
      setShowManualActivationModal(false);
    },
    onError: (error) => handleMutationError(error, "Failed to activate lease."),
  });

  const terminateMutation = useMutation({
    mutationFn: (data: TerminateLeasePayload) =>
      leaseService.terminateLease(cuid, luid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Lease Terminated",
        "Lease has been terminated. Security deposit processing has been initiated."
      );
      setShowTerminateModal(false);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to terminate lease."),
  });

  const cancelSignatureMutation = useMutation({
    mutationFn: () => leaseService.signatureRequest(cuid, luid, "cancel"),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Signature Request Cancelled",
        "The signature request has been cancelled successfully."
      );
      setShowCancelSignatureModal(false);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to cancel signature request."),
  });

  const decideVacateRequestMutation = useMutation({
    mutationFn: (data: {
      approved: boolean;
      adjustedMoveOutDate?: string;
      rejectionReason?: string;
    }) => leaseService.decideVacateRequest(cuid, luid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      });
      openNotification(
        "success",
        "Vacate Request Updated",
        "The vacate request decision has been saved."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to process vacate request."),
  });

  const { data: offboardingStatusData } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getOffboardingStatus(cuid, luid),
    queryFn: () => leaseService.getOffboardingStatus(cuid, luid),
    enabled: !!cuid && !!luid && lease?.status === LEASE_STATUS.TERMINATED,
  });
  const offboardingStatus =
    (offboardingStatusData as { data?: OffboardingStatus } | undefined)?.data ??
    null;

  const handleApproveVacateRequest = useCallback(
    async (data: { adjustedMoveOutDate?: string }) => {
      await decideVacateRequestMutation.mutateAsync({
        approved: true,
        adjustedMoveOutDate: data.adjustedMoveOutDate,
      });
    },
    [decideVacateRequestMutation]
  );

  const handleRejectVacateRequest = useCallback(
    async (data: { rejectionReason: string }) => {
      await decideVacateRequestMutation.mutateAsync({
        approved: false,
        rejectionReason: data.rejectionReason,
      });
    },
    [decideVacateRequestMutation]
  );

  const handleManualActivation = useCallback(
    async (notes?: string) => {
      await manualActivationMutation.mutateAsync({ notes });
    },
    [manualActivationMutation]
  );

  const handleTerminateLease = useCallback(
    async (data: TerminateLeasePayload) => {
      await terminateMutation.mutateAsync(data);
    },
    [terminateMutation]
  );

  const handleCancelSignatureRequest = useCallback(async () => {
    await cancelSignatureMutation.mutateAsync();
  }, [cancelSignatureMutation]);

  const isDraftStatus = lease?.status === LEASE_STATUS.DRAFT;
  const isPendingSignatureStatus =
    lease?.status === LEASE_STATUS.PENDING_SIGNATURE;
  const isActiveStatus = lease?.status === LEASE_STATUS.ACTIVE;
  const isTerminatedStatus = lease?.status === LEASE_STATUS.TERMINATED;
  const isExpiredStatus = lease?.status === LEASE_STATUS.EXPIRED;
  const isCancelledStatus = lease?.status === LEASE_STATUS.CANCELLED;
  const isReadOnlyStatus =
    isTerminatedStatus || isExpiredStatus || isCancelledStatus;

  const canRenewLease = permissions.isAdmin || permissions.isSuperAdmin;

  const tabItems: TabItem[] = lease
    ? [
        {
          id: "details",
          label: "Lease Details",
          icon: <Icon name="bx-info-circle" />,
          content: <LeaseDetailsTab leaseData={lease} />,
        },
        {
          id: "property",
          label: "Property & Tenant",
          icon: <Icon name="bx-building" />,
          content: (
            <PropertyTenantTab
              tenantInfo={lease.tenant}
              propertyInfo={responseData.property}
              unitInfo={responseData.unit}
              additionalOccupants={lease?.coTenants || []}
            />
          ),
        },
        {
          id: "financial",
          label: "Financial",
          icon: <Icon name="bx-dollar" />,
          content: (
            <FinancialTab
              financialSummary={responseData.financialSummary}
              leasePayments={leasePayments}
              leaseStatus={lease?.status}
            />
          ),
        },
        {
          id: "payments",
          label: "Payments",
          icon: <Icon name="bx-wallet" />,
          content: <PaymentsTab cuid={cuid} leasePayments={leasePayments} />,
        },
        {
          id: "documents",
          label: "Documents",
          icon: <Icon name="bx-file" />,
          content: (
            <DocumentsTab
              userType="tenant"
              documents={responseData?.documents?.map((doc, i) => ({
                id: `${doc.key}-${i}`,
                title: t.has(`documents.types.${doc.documentType}`)
                  ? t(`documents.types.${doc.documentType}`)
                  : doc.documentType
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (l) => l.toUpperCase()),
                type: doc.documentType,
                subtitle: `${doc.mimeType} • ${(doc.size / 1024).toFixed(
                  0
                )} KB • Uploaded ${new Date(
                  doc.uploadedAt
                ).toLocaleDateString()}`,
                icon: doc.documentType.includes("lease") ? "lease" : "document",
                status: "valid" as const,
                url: doc.url,
              }))}
            />
          ),
        },
        {
          id: "activity",
          label: "Activity",
          icon: <Icon name="bx-time" />,
          content: <ActivityTab activities={responseData.activity} />,
        },
      ]
    : [];

  useTour(TourId.LEASE_DETAIL, { waitForSelector: ".page-header" });

  return {
    cuid,
    luid,
    lease,
    responseData,
    isLoading,
    error,
    permissions,
    previewHtml,
    isLoadingPreview,
    showSignatureModal,
    setShowSignatureModal,
    showPreviewModal,
    setShowPreviewModal,
    isSendingSignature: sendForSignatureMutation.isPending,
    isChangesModalOpen,
    isDraftStatus,
    isPendingSignatureStatus,
    isActiveStatus,
    isReadOnlyStatus,
    showManualActivationModal,
    setShowManualActivationModal,
    showTerminateModal,
    setShowTerminateModal,
    showCancelSignatureModal,
    setShowCancelSignatureModal,
    showRenewalConfirmationModal,
    setShowRenewalConfirmationModal,
    canRenewLease,
    tabItems,
    handleBack,
    handleViewChanges,
    closeChangesModal,
    handleApproveChanges,
    handleRejectChanges,
    handleModalSuccess,
    handleSendForSignature,
    handlePreviewLease,
    handleGeneratePreview,
    handleManualActivation,
    handleTerminateLease,
    handleCancelSignatureRequest,
    isManualActivationLoading: manualActivationMutation.isPending,
    isTerminateLoading: terminateMutation.isPending,
    isCancelSignatureLoading: cancelSignatureMutation.isPending,
    isApproveLoading: approveLeaseChangesMutation.isPending,
    isRejectLoading: rejectLeaseChangesMutation.isPending,
    offboardingStatus,
    handleApproveVacateRequest,
    handleRejectVacateRequest,
    isVacateDecisionLoading: decideVacateRequestMutation.isPending,
  };
}
