"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type { MediaItem } from "@components/ImageGallery";
import { maintenanceService } from "@services/maintenance";
import { buildServiceRequestTimeline } from "@utils/timelineBuilders";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  SubmitWorkOrderPayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

export const buildTimeline = (r: MaintenanceRequest) =>
  buildServiceRequestTimeline(r, "vendor");

export { formatCurrency as centsToDisplay };

export function useWorkOrderForm(
  onSubmit: (payload: SubmitWorkOrderPayload) => void
) {
  const [scope, setScope] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<MRWorkOrderLineItem[]>([
    { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
  ]);

  const scopeValid = scope.trim().length >= 10;
  const costValid = parseFloat(estimatedCost) > 0;

  const addLineItem = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);

  const removeLineItem = (idx: number) =>
    setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const updateLineItem = (
    idx: number,
    field: keyof MRWorkOrderLineItem,
    value: string
  ) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "description" ? value : parseFloat(value) || 0,
        };
        updated.amountInCents = Math.round(
          updated.quantity * updated.unitPriceInCents
        );
        return updated;
      })
    );
  };

  const handleSubmit = () => {
    if (!scopeValid || !costValid) return;
    onSubmit({
      scope: scope.trim(),
      estimatedCostInCents: Math.round(parseFloat(estimatedCost) * 100),
      notes: notes.trim() || undefined,
      lineItems: lineItems.filter((l) => l.description),
    });
    setScope("");
    setEstimatedCost("");
    setNotes("");
    setLineItems([
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);
  };

  return {
    scope,
    setScope,
    estimatedCost,
    setEstimatedCost,
    notes,
    setNotes,
    lineItems,
    scopeValid,
    costValid,
    addLineItem,
    removeLineItem,
    updateLineItem,
    handleSubmit,
  };
}

export function useVendorServiceRequestDetailLogic(
  cuid: string,
  uid: string,
  mruid: string
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const backUrl = `/vendors/${cuid}/${uid}/service-requests`;

  const requestKey = useMemo(
    () => MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
    [cuid, mruid]
  );

  const { data, isLoading } = useQuery({
    queryKey: requestKey,
    queryFn: async () => {
      const res = await maintenanceService.getRequest(cuid, mruid);
      return (res as { data: MaintenanceRequest }).data;
    },
    enabled: !!cuid && !!mruid,
    throwOnError: false,
  });

  const request: MaintenanceRequest | null = data ?? null;

  // ── Media ─────────────────────────────────────────────────────────────────

  const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

  const mediaItems = useMemo<MediaItem[]>(
    () =>
      (request?.media ?? []).map((m: MRMedia) => ({
        url: m.url,
        type: VIDEO_EXT_RE.test(m.url)
          ? ("video" as const)
          : ("image" as const),
        filename: m.filename ?? m.url.split("/").pop(),
        uploadedAt: m.uploadedAt,
      })),
    [request?.media]
  );

  const [showGalleryModal, setShowGalleryModal] = useState(false);

  const invalidateSingle = () =>
    queryClient.invalidateQueries({ queryKey: requestKey });
  const invalidateList = () =>
    queryClient.invalidateQueries({
      queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
    });

  // ── Accept assignment ───────────────────────────────────────────────────────

  const [showAcceptConfirm, setShowAcceptConfirm] = useState(false);
  const [techName, setTechName] = useState("");
  const [techPhone, setTechPhone] = useState("");
  const [techEmail, setTechEmail] = useState("");

  const acceptMutation = useMutation({
    mutationFn: () =>
      maintenanceService.respondToAssignment(cuid, mruid, {
        action: "accept",
        technician: techName.trim()
          ? {
              name: techName.trim(),
              ...(techPhone.trim() && { phone: techPhone.trim() }),
              ...(techEmail.trim() && { email: techEmail.trim() }),
            }
          : undefined,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      setShowAcceptConfirm(false);
      setTechName("");
      setTechPhone("");
      setTechEmail("");
      openNotification(
        "success",
        "Assignment Accepted",
        "You have accepted this job. Status is now In Progress."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Accept Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to accept assignment."
      );
    },
  });

  // ── Decline assignment ──────────────────────────────────────────────────────

  const [showDeclineConfirm, setShowDeclineConfirm] = useState(false);
  const [declineReason, setDeclineReason] = useState("");

  const declineMutation = useMutation({
    mutationFn: () =>
      maintenanceService.respondToAssignment(cuid, mruid, {
        action: "decline",
        reason: declineReason.trim() || undefined,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      setShowDeclineConfirm(false);
      setDeclineReason("");
      openNotification(
        "success",
        "Assignment Declined",
        "The assignment has been declined and returned to the property manager."
      );
      router.push(backUrl);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Decline Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to decline assignment."
      );
    },
  });

  // ── Submit work order ───────────────────────────────────────────────────────

  const submitWorkOrderMutation = useMutation({
    mutationFn: (payload: SubmitWorkOrderPayload) =>
      maintenanceService.submitWorkOrder(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      openNotification(
        "success",
        "Work Order Submitted",
        "Your work order is pending PM review."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Submission Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to submit work order."
      );
    },
  });

  const woStatus = request?.workOrder?.status;
  const canAccept =
    request?.status === "assigned" &&
    (!request.workOrder || woStatus === "approved");
  const canDecline = request?.status === "assigned";

  const handleBack = () => router.push(backUrl);

  return {
    cuid,
    uid,
    mruid,
    backUrl,
    request,
    isLoading,
    mediaItems,
    showGalleryModal,
    setShowGalleryModal,
    canAccept,
    canDecline,
    woStatus,
    // Accept
    showAcceptConfirm,
    setShowAcceptConfirm,
    techName,
    setTechName,
    techPhone,
    setTechPhone,
    techEmail,
    setTechEmail,
    handleAcceptConfirm: () => acceptMutation.mutate(),
    isAccepting: acceptMutation.isPending,
    // Decline
    showDeclineConfirm,
    setShowDeclineConfirm,
    declineReason,
    setDeclineReason,
    handleDeclineConfirm: () => declineMutation.mutate(),
    isDeclining: declineMutation.isPending,
    // Work order
    submitWorkOrder: submitWorkOrderMutation.mutateAsync,
    isSubmittingWorkOrder: submitWorkOrderMutation.isPending,
    // Navigation
    handleBack,
  };
}
