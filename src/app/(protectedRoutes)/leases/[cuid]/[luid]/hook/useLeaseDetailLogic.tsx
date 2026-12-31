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
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { TAB_DEPARTMENT_ACCESS } from "@utils/permissions";
import { useSearchParams, useRouter } from "next/navigation";
import { ActivityTab } from "@leases/components/ActivityTab";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { FinancialTab } from "@leases/components/FinancialTab";
import { getOverduePaymentSummary } from "@utils/paymentHelpers";
import { LEASE_QUERY_KEYS, LEASE_STATUS } from "@utils/constants";
import { useGetLeasePreview } from "@leases/hooks/useLeasePreview";
import { PaymentRecordStatus } from "@interfaces/payment.interface";
import { LeaseDetailsTab } from "@leases/components/LeaseDetailsTab";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { PropertyTenantTab } from "@leases/components/PropertyTenantTab";
import type { OffboardingStatus } from "@interfaces/offboarding.interface";
import React, { useCallback, useEffect, useState, useMemo, use } from "react";
import { useLeaseDocumentRows, useGetLeaseByLuid } from "@leases/hooks/index";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  canManuallyActivateLease,
  canSendLeaseForSignature,
} from "@utils/leaseHelpers";
import type {
  ManualActivationPayload,
  TerminateLeasePayload,
} from "@interfaces/lease.interface";

import { PaymentsTab } from "../../components/PaymentsTab";
import { FacilityTab } from "../../components/FacilityTab";
import {
  useManualActivationMutation,
  useRenewalDecisionMutation,
} from "./useLeaseRequestMutations";

interface UseLeaseDetailLogicProps {
  params: Promise<{
    cuid: string;
    luid: string;
  }>;
}

export function useLeaseDetailLogic({ params }: UseLeaseDetailLogicProps) {
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const tFacility = useTranslations("facility");
  const t = useTranslations("leases");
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

  const { openNotification, confirm } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const {
    data: responseData,
    isLoading,
    error,
  } = useGetLeaseByLuid(cuid, luid);
  const lease = responseData?.lease;
  // Per-lease rights from the API (management staff only on leases under their control)
  const leasePermissions = responseData?.permissions;

  const { data: paymentsData } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getLeasePayments(cuid, luid),
    queryFn: () => paymentService.listPayments(cuid, { luid, limit: 50 }),
    enabled: !!cuid && !!luid && !!lease,
    throwOnError: false,
  });
  const leasePayments = paymentsData?.data?.items ?? [];

  // Missed charges surface above the tabs instead of only inside Payments.
  // Fetched on their own so they aren't cut off by the Payments tab's page size.
  const { data: overduePaymentsData } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getLeaseOverduePayments(cuid, luid),
    queryFn: () =>
      paymentService.listPayments(cuid, {
        luid,
        status: PaymentRecordStatus.OVERDUE,
        limit: 100,
      }),
    enabled: !!cuid && !!luid && !!lease,
    throwOnError: false,
  });
  const overdueSummary = useMemo(
    () => getOverduePaymentSummary(overduePaymentsData?.data?.items ?? []),
    [overduePaymentsData]
  );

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

  const manualActivationMutation = useManualActivationMutation({
    cuid,
    luid,
    onSuccess: () => setShowManualActivationModal(false),
  });

  const decideRenewalRequestMutation = useRenewalDecisionMutation({
    cuid,
    luid,
  });

  const handleApproveRenewalRequest = useCallback(async () => {
    await decideRenewalRequestMutation.mutateAsync({ approved: true });
  }, [decideRenewalRequestMutation]);

  const handleRejectRenewalRequest = useCallback(
    async (data: { rejectionReason: string }) => {
      await decideRenewalRequestMutation.mutateAsync({
        approved: false,
        rejectionReason: data.rejectionReason,
      });
    },
    [decideRenewalRequestMutation]
  );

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

  const deleteLeaseMutation = useMutation({
    mutationFn: () => leaseService.deleteLease(cuid, luid),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeaseStats(cuid),
      });
      openNotification("success", t("deleteLease.deletedTitle"), "");
      router.push(`/leases/${cuid}`);
    },
    onError: (error: any) => {
      const openCases: string[] | undefined =
        error?.response?.data?.errorInfo?.openCases;
      if (openCases?.length) {
        openNotification(
          "error",
          t("deleteLease.blockedTitle"),
          t("deleteLease.blockedMessage", { items: openCases.join("; ") })
        );
        return;
      }
      handleMutationError(error, t("deleteLease.failed"));
    },
  });

  const handleDeleteLease = useCallback(() => {
    confirm({
      type: "warning",
      title: t("deleteLease.confirmTitle"),
      message: t("deleteLease.confirmMessage"),
      confirmText: t("deleteLease.action"),
      onConfirm: () => deleteLeaseMutation.mutate(),
    });
  }, [confirm, deleteLeaseMutation, t]);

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
    async (payload: ManualActivationPayload) => {
      await manualActivationMutation.mutateAsync(payload);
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

  const canSendForSignature =
    !!lease &&
    !!leasePermissions?.canManageSignatures &&
    canSendLeaseForSignature(lease);
  const canEditLease = !!lease && !!leasePermissions?.canEdit;
  const canDeleteLease = !!lease && !!leasePermissions?.canDelete;
  const canManuallyActivate =
    !!lease && permissions.isManagerOrAbove && canManuallyActivateLease(lease);
  const canDecideRenewalRequest = permissions.isManagerOrAbove;
  const isPendingSignatureStatus =
    lease?.status === LEASE_STATUS.PENDING_SIGNATURE;
  const isActiveStatus = lease?.status === LEASE_STATUS.ACTIVE;
  const isTerminatedStatus = lease?.status === LEASE_STATUS.TERMINATED;
  const isExpiredStatus = lease?.status === LEASE_STATUS.EXPIRED;
  const isCancelledStatus = lease?.status === LEASE_STATUS.CANCELLED;
  const isReadOnlyStatus =
    isTerminatedStatus || isExpiredStatus || isCancelledStatus;

  const canRenewLease = permissions.isManagerOrAbove;

  const documentRows = useLeaseDocumentRows(responseData?.documents);

  // Links from the property Facility tab and notifications open a tab with ?tab=;
  // the overdue banner asks for Payments the same way. Cleared on every tab change
  // so asking for the same tab again still switches to it.
  const tabFromUrl = searchParams.get("tab") ?? undefined;
  const [requestedTab, setRequestedTab] = useState<string | undefined>(
    tabFromUrl
  );
  useEffect(() => {
    if (tabFromUrl) setRequestedTab(tabFromUrl);
  }, [tabFromUrl]);
  const handleTabChange = useCallback(() => setRequestedTab(undefined), []);
  const handleViewOverduePayments = useCallback(
    () => setRequestedTab("payments"),
    []
  );
  const facilityAccess = useFacilityAccess();
  const canViewFacility = facilityAccess.walletOn && facilityAccess.canCharge;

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
              processingFeePayer={lease?.fees?.processingFeePayer}
            />
          ),
        },
        {
          id: "payments",
          label: "Payments",
          icon: <Icon name="bx-wallet" />,
          content: <PaymentsTab cuid={cuid} leasePayments={leasePayments} />,
        },
        ...(canViewFacility
          ? [
              {
                id: "facility",
                label: tFacility("title"),
                icon: <Icon name="bx-droplet" />,
                content: (
                  <FacilityTab
                    cuid={cuid}
                    wallet={{ luid }}
                    canManage={permissions.isManagerOrAbove}
                    hasEnded={isTerminatedStatus || isExpiredStatus}
                  />
                ),
              },
            ]
          : []),
        {
          id: "documents",
          label: "Documents",
          icon: <Icon name="bx-file" />,
          content: <DocumentsTab userType="tenant" documents={documentRows} />,
        },
        {
          id: "activity",
          label: "Activity",
          icon: <Icon name="bx-time" />,
          content: <ActivityTab activities={responseData.activity} />,
        },
      ]
    : [];

  // Staff only see the money tabs if their department works with lease finances
  const visibleTabItems = permissions.isStaff
    ? tabItems.filter((tab) => {
        const departments = TAB_DEPARTMENT_ACCESS[tab.id];
        return !departments || permissions.inDepartment(departments);
      })
    : tabItems;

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
    canSendForSignature,
    canManuallyActivate,
    canDecideRenewalRequest,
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
    canEditLease,
    canDeleteLease,
    handleDeleteLease,
    isDeleteLoading: deleteLeaseMutation.isPending,
    tabItems: visibleTabItems,
    requestedTab,
    handleTabChange,
    overdueSummary,
    handleViewOverduePayments,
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
    handleApproveRenewalRequest,
    handleRejectRenewalRequest,
    isRenewalDecisionLoading: decideRenewalRequestMutation.isPending,
  };
}
