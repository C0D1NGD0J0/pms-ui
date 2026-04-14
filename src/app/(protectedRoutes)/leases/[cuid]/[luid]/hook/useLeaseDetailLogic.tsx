"use client";

import { leaseService } from "@services/lease";
import { TabItem } from "@components/Tab/interface";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { DocumentsTab } from "@components/UserDetail";
import { useGetLeaseByLuid } from "@leases/hooks/index";
import { useCurrentUser } from "@src/hooks/useCurrentUser";
import { useSearchParams, useRouter } from "next/navigation";
import { useNotification } from "@src/hooks/useNotification";
import { ActivityTab } from "@leases/components/ActivityTab";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { FinancialTab } from "@leases/components/FinancialTab";
import { useGetLeasePreview } from "@leases/hooks/useLeasePreview";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import React, { useCallback, useEffect, useState, use } from "react";
import { LeaseDetailsTab } from "@leases/components/LeaseDetailsTab";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { PropertyTenantTab } from "@leases/components/PropertyTenantTab";

interface UseLeaseDetailLogicProps {
  params: Promise<{
    cuid: string;
    luid: string;
  }>;
}

export function useLeaseDetailLogic({ params }: UseLeaseDetailLogicProps) {
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const { user: currentUser } = useCurrentUser();
  const { luid, cuid } = use(params);
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const {
    data: responseData,
    isLoading,
    error,
  } = useGetLeaseByLuid(cuid, luid);
  const lease = responseData?.lease;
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
    if (lease && lease.status === LeaseStatusEnum.DRAFT_RENEWAL) {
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
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification(
        "success",
        "Sent for Signature",
        "Lease has been sent for signature successfully."
      );
      setShowSignatureModal(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Signature Request Failed",
        error?.response?.data?.message ||
          "Failed to send lease for signature. Please try again."
      );
    },
  });

  const approveLeaseChangesMutation = useMutation({
    mutationFn: (notes?: string) => leaseService.approveLease(cuid, luid, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification("success", "Changes Approved", "Lease changes have been approved.");
      setIsChangesModalOpen(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Approval Failed",
        error?.response?.data?.message || "Failed to approve lease changes."
      );
    },
  });

  const rejectLeaseChangesMutation = useMutation({
    mutationFn: (reason: string) => leaseService.rejectLease(cuid, luid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification("success", "Changes Rejected", "Lease changes have been rejected.");
      setIsChangesModalOpen(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Rejection Failed",
        error?.response?.data?.message || "Failed to reject lease changes."
      );
    },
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
    queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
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
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification(
        "success",
        "Lease Activated",
        "Lease has been manually activated. Tenant can now access their portal."
      );
      setShowManualActivationModal(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Activation Failed",
        error?.response?.data?.message ||
          "Failed to activate lease. Please try again."
      );
    },
  });

  const terminateMutation = useMutation({
    mutationFn: (data: {
      terminationDate: string;
      reason: string;
      refundAmount?: number;
      notes?: string;
    }) => leaseService.terminateLease(cuid, luid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification(
        "success",
        "Lease Terminated",
        "Lease has been terminated. Security deposit processing has been initiated."
      );
      setShowTerminateModal(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Termination Failed",
        error?.response?.data?.message ||
          "Failed to terminate lease. Please try again."
      );
    },
  });

  const cancelSignatureMutation = useMutation({
    mutationFn: () => leaseService.signatureRequest(cuid, luid, "cancel"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid) });
      openNotification(
        "success",
        "Signature Request Cancelled",
        "The signature request has been cancelled successfully."
      );
      setShowCancelSignatureModal(false);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Cancellation Failed",
        error?.response?.data?.message ||
          "Failed to cancel signature request. Please try again."
      );
    },
  });

  const handleManualActivation = useCallback(
    async (notes?: string) => {
      await manualActivationMutation.mutateAsync({ notes });
    },
    [manualActivationMutation]
  );

  const handleTerminateLease = useCallback(
    async (data: {
      terminationDate: string;
      reason: string;
      refundAmount?: number;
      notes?: string;
    }) => {
      await terminateMutation.mutateAsync(data);
    },
    [terminateMutation]
  );

  const handleCancelSignatureRequest = useCallback(async () => {
    await cancelSignatureMutation.mutateAsync();
  }, [cancelSignatureMutation]);

  const isDraftStatus = lease?.status === "draft";
  const isPendingSignatureStatus = lease?.status === "pending_signature";
  const isActiveStatus = lease?.status === "active";
  const isTerminatedStatus = lease?.status === "terminated";
  const isExpiredStatus = lease?.status === "expired";
  const isCancelledStatus = lease?.status === "cancelled";
  const isReadOnlyStatus =
    isTerminatedStatus || isExpiredStatus || isCancelledStatus;

  // Check if current user can renew the lease (admin or lease creator)
  const canRenewLease = Boolean(
    permissions.isAdmin ||
    (lease?.createdBy?._id && currentUser?.sub === lease.createdBy._id)
  );

  const tabItems: TabItem[] = lease
    ? [
        {
          id: "details",
          label: "Lease Details",
          icon: <i className="bx bx-info-circle"></i>,
          content: <LeaseDetailsTab leaseData={lease} />,
        },
        {
          id: "property",
          label: "Property & Tenant",
          icon: <i className="bx bx-building"></i>,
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
          icon: <i className="bx bx-dollar"></i>,
          content: (
            <FinancialTab financialSummary={responseData.financialSummary} />
          ),
        },
        {
          id: "documents",
          label: "Documents",
          icon: <i className="bx bx-file"></i>,
          content: (
            <DocumentsTab
              userType="tenant"
              documents={responseData?.documents?.map((doc) => ({
                id: doc.key,
                title: doc.documentType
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
          icon: <i className="bx bx-time"></i>,
          content: <ActivityTab activities={responseData.activity} />,
        },
      ]
    : [];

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
  };
}
