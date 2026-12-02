import { useCallback, useMemo } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { vendorService } from "@services/vendors";
import { paymentService } from "@services/payment";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { EventTypes } from "@services/events/eventSystem";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useInfiniteSelectOptions } from "@hooks/useInfiniteSelectOptions";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  CompleteMaintenancePayload,
  DeclineAssignmentPayload,
  CancelMaintenancePayload,
  AcceptAssignmentPayload,
  SubmitWorkOrderPayload,
  ReviewWorkOrderPayload,
  SubmitInvoicePayload,
  RejectInvoicePayload,
  AssignVendorPayload,
  MaintenanceRequest,
} from "@interfaces/maintenanceRequest.interface";

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useMaintenanceRequest(
  cuid: string,
  mruid: string,
  options?: { assignModalOpen?: boolean }
) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const requestKey = useMemo(
    () => MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
    [cuid, mruid]
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: requestKey,
    queryFn: async () => {
      const res = await maintenanceService.getRequest(cuid, mruid);
      return (res as { data: MaintenanceRequest }).data;
    },
    enabled: !!cuid && !!mruid,
    throwOnError: false,
    // Edits and media uploads mark this stale from other pages — refetch on mount
    refetchOnMount: true,
    meta: {
      onError: () =>
        openNotification(
          "error",
          "Failed to Load Request",
          "Unable to load service request details. Please try again."
        ),
    },
  });

  const request: MaintenanceRequest | null = data ?? null;

  // Refetch when SSE notifies of changes (e.g. vendor accepts/declines).
  // eventData is null when triggered by a my-notifications push (no mruid available),
  // so also invalidate on null to handle those blanket maintenance refresh signals.
  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(
      (eventData: any) => {
        if (
          eventData === null ||
          eventData?.mruid === mruid ||
          eventData?.resourceUId === mruid
        ) {
          queryClient.invalidateQueries({ queryKey: requestKey });
        }
      },
      [queryClient, mruid, requestKey]
    )
  );

  // Refetch when a payment is confirmed so tenantPaymentStatus reflects immediately
  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(
      (eventData: any) => {
        if (eventData?.mruid === mruid || !eventData?.mruid) {
          queryClient.invalidateQueries({ queryKey: requestKey });
        }
      },
      [queryClient, mruid, requestKey]
    )
  );

  // Assignment takes the vendor's vuid; a user uid in its place would be rejected
  const mapVendorToOption = useCallback(
    (v: any) => ({
      value: v.vendorInfo?.vuid ?? "",
      label: v.vendorInfo?.companyName || v.displayName,
    }),
    []
  );

  const {
    options: vendorOptions,
    hasMore: hasMoreVendors,
    isLoadingMore: isLoadingMoreVendors,
    fetchNextPage: fetchNextVendors,
  } = useInfiniteSelectOptions({
    queryKey: ["mr-vendors", cuid],
    queryFn: (page) =>
      vendorService.getFilteredVendors(cuid, { limit: 25, page }),
    mapToOption: mapVendorToOption,
    enabled: !!cuid && !!options?.assignModalOpen,
  });
  // Vendors without a vendor entity (no vuid) can't be assigned
  const vendors = useMemo(
    () => vendorOptions.filter((option) => option.value),
    [vendorOptions]
  );

  const invalidateSingle = () =>
    queryClient.invalidateQueries({ queryKey: requestKey });

  const invalidateList = () =>
    queryClient.invalidateQueries({
      queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
    });

  const invalidateStats = () =>
    queryClient.invalidateQueries({
      queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
    });

  const assignVendorMutation = useMutation({
    mutationFn: (payload: AssignVendorPayload) =>
      maintenanceService.assignVendor(cuid, mruid, {
        vuid: payload.vendorId,
        scheduledDate: payload.scheduledDate,
        estimatedCost: payload.estimatedCost,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Vendor Assigned",
        "Vendor has been assigned to this request."
      );
    },
    onError: (error) => handleMutationError(error, "Failed to assign vendor."),
  });

  // ── Accept / decline assignment ──────────────────────────────────────────────

  const acceptAssignmentMutation = useMutation({
    mutationFn: (payload: AcceptAssignmentPayload) =>
      maintenanceService.respondToAssignment(cuid, mruid, {
        action: "accept",
        technician: payload.technician,
      }),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Assignment Accepted",
        "You have accepted this job."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to accept assignment."),
  });

  const declineAssignmentMutation = useMutation({
    mutationFn: (payload: DeclineAssignmentPayload) =>
      maintenanceService.respondToAssignment(cuid, mruid, {
        action: "decline",
        reason: payload.reason,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Assignment Declined",
        "The assignment has been declined."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to decline assignment."),
  });

  // ── Work order ───────────────────────────────────────────────────────────────

  const submitWorkOrderMutation = useMutation({
    mutationFn: (payload: SubmitWorkOrderPayload) =>
      maintenanceService.submitWorkOrder(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Work Order Submitted",
        "Your work order is pending review."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to submit work order."),
  });

  const reviewWorkOrderMutation = useMutation({
    mutationFn: (payload: ReviewWorkOrderPayload) =>
      maintenanceService.reviewWorkOrder(cuid, mruid, payload),
    onSuccess: (response) => {
      // Update cache immediately from API response so the UI reflects the
      // new WO status synchronously, without waiting for a background refetch.
      const updated = (response as { data: MaintenanceRequest }).data;
      queryClient.setQueryData(requestKey, updated);
      invalidateSingle();
      openNotification(
        "success",
        "Work Order Reviewed",
        "The work order has been reviewed."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to review work order."),
  });

  // ── Mark work done (vendor) ───────────────────────────────────────────────

  const markWorkDoneMutation = useMutation({
    mutationFn: (payload: CompleteMaintenancePayload) =>
      maintenanceService.markWorkDone(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Work Marked Done",
        "The vendor has 72 hours to submit their invoice."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to complete request."),
  });

  // ── Finalize completion (PM) ──────────────────────────────────────────────

  const finalizeCompletionMutation = useMutation({
    mutationFn: () => maintenanceService.finalizeCompletion(cuid, mruid),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Request Finalized",
        "The service request has been marked as completed."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to finalize request."),
  });

  // ── Invoice ──────────────────────────────────────────────────────────────────

  const submitInvoiceMutation = useMutation({
    mutationFn: (payload: SubmitInvoicePayload) =>
      maintenanceService.submitInvoice(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Invoice Submitted",
        "Your invoice is pending approval."
      );
    },
    onError: (error) => handleMutationError(error, "Failed to submit invoice."),
  });

  const approveInvoiceMutation = useMutation({
    mutationFn: (options?: { isBillable?: boolean }) =>
      maintenanceService.reviewInvoice(cuid, mruid, {
        action: "approve",
        isBillable: options?.isBillable,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Invoice Approved",
        "The invoice has been approved."
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to approve invoice."),
  });

  const rejectInvoiceMutation = useMutation({
    mutationFn: (payload: RejectInvoicePayload) =>
      maintenanceService.reviewInvoice(cuid, mruid, {
        action: "reject",
        rejectionReason: payload.rejectionReason,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Invoice Rejected",
        "The invoice has been rejected."
      );
    },
    onError: (error) => handleMutationError(error, "Failed to reject invoice."),
  });

  // ── AI suggestions ───────────────────────────────────────────────────────────

  const acceptAISuggestionMutation = useMutation({
    mutationFn: () => maintenanceService.acceptAISuggestion(cuid, mruid),
    onMutate: () => {
      const prev = queryClient.getQueryData<MaintenanceRequest>(requestKey);
      if (prev?.aiAnalysis) {
        queryClient.setQueryData<MaintenanceRequest>(requestKey, {
          ...prev,
          aiAnalysis: { ...prev.aiAnalysis, accepted: true },
        });
      }
      return { prev };
    },
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Suggestion Accepted",
        "AI triage suggestion has been applied."
      );
    },
    onError: (error, _, context) => {
      if (context?.prev) queryClient.setQueryData(requestKey, context.prev);
      handleMutationError(error, "Failed to accept suggestion.");
    },
  });

  const dismissAISuggestionMutation = useMutation({
    mutationFn: () => maintenanceService.dismissAISuggestion(cuid, mruid),
    onMutate: () => {
      const prev = queryClient.getQueryData<MaintenanceRequest>(requestKey);
      if (prev?.aiAnalysis) {
        queryClient.setQueryData<MaintenanceRequest>(requestKey, {
          ...prev,
          aiAnalysis: { ...prev.aiAnalysis, accepted: false },
        });
      }
      return { prev };
    },
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Suggestion Dismissed",
        "AI triage suggestion has been dismissed."
      );
    },
    onError: (error, _, context) => {
      if (context?.prev) queryClient.setQueryData(requestKey, context.prev);
      handleMutationError(error, "Failed to dismiss suggestion.");
    },
  });

  // ── Pay vendor ───────────────────────────────────────────────────────────────

  const payVendorMutation = useMutation({
    mutationFn: () => paymentService.payVendor(cuid, mruid),
    onMutate: () => {
      const prev = queryClient.getQueryData<MaintenanceRequest>(requestKey);
      if (prev?.invoice) {
        queryClient.setQueryData<MaintenanceRequest>(requestKey, {
          ...prev,
          invoice: {
            ...prev.invoice,
            vendorPayoutStatus: "paid",
            vendorPaidAt: new Date().toISOString(),
          },
        });
      }
      return { prev };
    },
    onSuccess: (result) => {
      invalidateSingle();
      // Bank transfers (Nigerian accounts) show as paid once the bank confirms them
      const isTransferSent = result?.data?.status === "processing";
      openNotification(
        "success",
        isTransferSent ? "Transfer Sent" : "Vendor Paid",
        result?.message ?? "The vendor has been paid successfully."
      );
    },
    onError: (error, _, context) => {
      if (context?.prev) queryClient.setQueryData(requestKey, context.prev);
      handleMutationError(error, "Failed to pay vendor.");
    },
  });

  // ── Cancel ───────────────────────────────────────────────────────────────────

  const cancelRequestMutation = useMutation({
    mutationFn: (payload: CancelMaintenancePayload) =>
      maintenanceService.cancelRequest(cuid, mruid, { reason: payload.reason }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      invalidateStats();
      openNotification(
        "success",
        "Request Cancelled",
        "The service request has been cancelled."
      );
    },
    onError: (error) => handleMutationError(error, "Failed to cancel request."),
  });

  return {
    request,
    isLoading,
    isFetching,
    vendors,
    hasMoreVendors,
    isLoadingMoreVendors,
    fetchNextVendors,
    assignVendor: assignVendorMutation.mutateAsync,
    isAssigningVendor: assignVendorMutation.isPending,
    acceptAssignment: acceptAssignmentMutation.mutateAsync,
    isAcceptingAssignment: acceptAssignmentMutation.isPending,
    declineAssignment: declineAssignmentMutation.mutateAsync,
    isDecliningAssignment: declineAssignmentMutation.isPending,
    submitWorkOrder: submitWorkOrderMutation.mutateAsync,
    isSubmittingWorkOrder: submitWorkOrderMutation.isPending,
    reviewWorkOrder: reviewWorkOrderMutation.mutateAsync,
    isReviewingWorkOrder: reviewWorkOrderMutation.isPending,
    markWorkDone: markWorkDoneMutation.mutateAsync,
    isMarkingWorkDone: markWorkDoneMutation.isPending,
    finalizeCompletion: finalizeCompletionMutation.mutateAsync,
    isFinalizingCompletion: finalizeCompletionMutation.isPending,
    submitInvoice: submitInvoiceMutation.mutateAsync,
    isSubmittingInvoice: submitInvoiceMutation.isPending,
    approveInvoice: approveInvoiceMutation.mutateAsync,
    isApprovingInvoice: approveInvoiceMutation.isPending,
    rejectInvoice: rejectInvoiceMutation.mutateAsync,
    isRejectingInvoice: rejectInvoiceMutation.isPending,
    cancelRequest: cancelRequestMutation.mutateAsync,
    isCancellingRequest: cancelRequestMutation.isPending,
    payVendor: payVendorMutation.mutateAsync,
    isPayingVendor: payVendorMutation.isPending,
    acceptAISuggestion: acceptAISuggestionMutation.mutateAsync,
    dismissAISuggestion: dismissAISuggestionMutation.mutateAsync,
    isAcceptingAI: acceptAISuggestionMutation.isPending,
    isDismissingAI: dismissAISuggestionMutation.isPending,
  };
}
