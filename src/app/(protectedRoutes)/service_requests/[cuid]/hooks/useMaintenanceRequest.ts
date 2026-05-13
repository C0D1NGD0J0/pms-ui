import { useCallback, useMemo } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { vendorService } from "@services/vendors";
import { paymentService } from "@services/payment";
import { useNotification } from "@hooks/useNotification";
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

export function useMaintenanceRequest(cuid: string, mruid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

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
    meta: {
      onError: (err: unknown) =>
        console.error("[maintenance] detail query failed:", err),
    },
  });

  const request: MaintenanceRequest | null = data ?? null;

  // Refetch when SSE notifies of changes (e.g. vendor accepts/declines)
  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(
      (eventData: any) => {
        if (eventData?.mruid === mruid) {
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

  const mapVendorToOption = useCallback(
    (v: any) => ({
      value: v.vendorInfo?.vuid || v.uid,
      label: v.vendorInfo?.companyName || v.displayName,
    }),
    []
  );

  const {
    options: vendors,
    hasMore: hasMoreVendors,
    isLoadingMore: isLoadingMoreVendors,
    fetchNextPage: fetchNextVendors,
  } = useInfiniteSelectOptions({
    queryKey: ["mr-vendors", cuid],
    queryFn: (page) =>
      vendorService.getFilteredVendors(cuid, { limit: 25, page }),
    mapToOption: mapVendorToOption,
    enabled: !!cuid,
  });

  // ── Helper: invalidate relevant caches ──────────────────────────────────────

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

  // ── Assign vendor ────────────────────────────────────────────────────────────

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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Assignment Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to assign vendor."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Accept Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to accept assignment."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Decline Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to decline assignment."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Submission Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to submit work order."
      );
    },
  });

  const reviewWorkOrderMutation = useMutation({
    mutationFn: (payload: ReviewWorkOrderPayload) =>
      maintenanceService.reviewWorkOrder(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Work Order Reviewed",
        "The work order has been reviewed."
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Review Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to review work order."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Completion Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to complete request."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Finalization Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to finalize request."
      );
    },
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Invoice Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to submit invoice."
      );
    },
  });

  const approveInvoiceMutation = useMutation({
    mutationFn: () =>
      maintenanceService.reviewInvoice(cuid, mruid, { action: "approve" }),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Invoice Approved",
        "The invoice has been approved."
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Approval Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to approve invoice."
      );
    },
  });

  const rejectInvoiceMutation = useMutation({
    mutationFn: (payload: RejectInvoicePayload) =>
      maintenanceService.reviewInvoice(cuid, mruid, {
        action: "reject",
        rejectionReason: payload.rejectionReason,
      }),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Invoice Rejected",
        "The invoice has been rejected."
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Rejection Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to reject invoice."
      );
    },
  });

  // ── AI suggestions ───────────────────────────────────────────────────────────

  const acceptAISuggestionMutation = useMutation({
    mutationFn: () => maintenanceService.acceptAISuggestion(cuid, mruid),
    onSuccess: () => {
      invalidateSingle();
      openNotification("success", "Suggestion Accepted", "AI triage suggestion has been applied.");
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      openNotification("error", "Action Failed", err?.response?.data?.message || err?.message || "Failed to accept suggestion.");
    },
  });

  const dismissAISuggestionMutation = useMutation({
    mutationFn: () => maintenanceService.dismissAISuggestion(cuid, mruid),
    onSuccess: () => {
      invalidateSingle();
      openNotification("success", "Suggestion Dismissed", "AI triage suggestion has been dismissed.");
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      openNotification("error", "Action Failed", err?.response?.data?.message || err?.message || "Failed to dismiss suggestion.");
    },
  });

  // ── Pay vendor ───────────────────────────────────────────────────────────────

  const payVendorMutation = useMutation({
    mutationFn: () => paymentService.payVendor(cuid, mruid),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Vendor Paid",
        "The vendor has been paid successfully."
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Payment Failed",
        err?.response?.data?.message || err?.message || "Failed to pay vendor."
      );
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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Cancellation Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to cancel request."
      );
    },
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
    acceptAssignment: acceptAssignmentMutation.mutateAsync,
    declineAssignment: declineAssignmentMutation.mutateAsync,
    submitWorkOrder: submitWorkOrderMutation.mutateAsync,
    reviewWorkOrder: reviewWorkOrderMutation.mutateAsync,
    isReviewingWorkOrder: reviewWorkOrderMutation.isPending,
    markWorkDone: markWorkDoneMutation.mutateAsync,
    finalizeCompletion: finalizeCompletionMutation.mutateAsync,
    isFinalizingCompletion: finalizeCompletionMutation.isPending,
    submitInvoice: submitInvoiceMutation.mutateAsync,
    approveInvoice: approveInvoiceMutation.mutateAsync,
    rejectInvoice: rejectInvoiceMutation.mutateAsync,
    cancelRequest: cancelRequestMutation.mutateAsync,
    payVendor: payVendorMutation.mutateAsync,
    isPayingVendor: payVendorMutation.isPending,
    acceptAISuggestion: acceptAISuggestionMutation.mutateAsync,
    dismissAISuggestion: dismissAISuggestionMutation.mutateAsync,
    isAcceptingAI: acceptAISuggestionMutation.isPending,
    isDismissingAI: dismissAISuggestionMutation.isPending,
  };
}
