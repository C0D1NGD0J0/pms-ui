"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type { MediaItem } from "@components/ImageGallery";
import { maintenanceService } from "@services/maintenance";
import { useGetVendorTeamMembers } from "@users/vendors/hooks";
import { buildServiceRequestTimeline } from "@utils/timelineBuilders";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  SubmitWorkOrderPayload,
  SubmitInvoicePayload,
  MRWorkOrderLineItem,
  MaintenanceRequest,
  MRInvoiceSource,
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
  const [invoiceSource, setInvoiceSource] = useState<MRInvoiceSource>("manual");
  const [externalInvoiceId, setExternalInvoiceId] = useState("");
  const [externalInvoiceUrl, setExternalInvoiceUrl] = useState("");
  const [lineItems, setLineItems] = useState<MRWorkOrderLineItem[]>([
    { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
  ]);
  // Track raw dollar strings for unit price inputs to avoid cents↔dollars round-trip issues
  const [priceDisplays, setPriceDisplays] = useState<Record<number, string>>(
    {}
  );

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const scopeValid = scope.replace(/<[^>]*>/g, "").trim().length >= 10;
  const isExternalSource = invoiceSource !== "manual";

  // Active line items = rows with a description filled in
  const activeLineItems = lineItems.filter((l) => l.description.trim());
  const hasLineItems = activeLineItems.length > 0;

  const lineItemsTotal = activeLineItems.reduce(
    (sum, l) => sum + l.amountInCents,
    0
  );

  // If line items exist, estimated cost is auto-calculated from them
  const effectiveCostInCents = hasLineItems
    ? lineItemsTotal
    : Math.round(parseFloat(estimatedCost || "0") * 100);
  const costValid = effectiveCostInCents > 0;

  const lineItemErrors = lineItems.map((item) => ({
    description: !item.description.trim() ? "Description is required" : "",
    quantity: item.quantity <= 0 ? "Must be greater than 0" : "",
    unitPrice: item.unitPriceInCents <= 0 ? "Must be greater than 0" : "",
  }));

  const lineItemsValid =
    !hasLineItems ||
    activeLineItems.every(
      (l) => l.description.trim() && l.quantity > 0 && l.unitPriceInCents > 0
    );

  const formValid = scopeValid && costValid && lineItemsValid;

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
    // For unit price: store raw display string, convert dollars→cents for data
    if (field === "unitPriceInCents") {
      setPriceDisplays((prev) => ({ ...prev, [idx]: value }));
      const dollars = parseFloat(value) || 0;
      const cents = Math.round(dollars * 100);
      setLineItems((prev) =>
        prev.map((item, i) => {
          if (i !== idx) return item;
          return {
            ...item,
            unitPriceInCents: cents,
            amountInCents: item.quantity * cents,
          };
        })
      );
      return;
    }

    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = {
          ...item,
          [field]: field === "description" ? value : parseFloat(value) || 0,
        };
        updated.amountInCents = updated.quantity * updated.unitPriceInCents;
        return updated;
      })
    );
  };

  const handleSubmit = () => {
    setTouched({ scope: true, estimatedCost: true, lineItems: true });
    if (!formValid) return;
    onSubmit({
      scope: scope.trim(),
      estimatedCostInCents: effectiveCostInCents,
      notes: notes.trim() || undefined,
      lineItems: lineItems.filter((l) => l.description),
      invoiceSource,
      externalInvoiceId: isExternalSource
        ? externalInvoiceId.trim() || undefined
        : undefined,
      externalInvoiceUrl: isExternalSource
        ? externalInvoiceUrl.trim() || undefined
        : undefined,
    });
    setScope("");
    setEstimatedCost("");
    setNotes("");
    setInvoiceSource("manual");
    setExternalInvoiceId("");
    setExternalInvoiceUrl("");
    setLineItems([
      { description: "", quantity: 1, unitPriceInCents: 0, amountInCents: 0 },
    ]);
    setPriceDisplays({});
  };

  return {
    scope,
    setScope,
    estimatedCost,
    setEstimatedCost,
    notes,
    setNotes,
    invoiceSource,
    setInvoiceSource,
    externalInvoiceId,
    setExternalInvoiceId,
    externalInvoiceUrl,
    setExternalInvoiceUrl,
    isExternalSource,
    lineItems,
    scopeValid,
    costValid,
    formValid,
    lineItemErrors,
    lineItemsTotal,
    hasLineItems,
    priceDisplays,
    touched,
    setTouched,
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

  // ── Team members (for technician selection) ─────────────────────────────────

  const { user } = useAuth();
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const { teamMembers } = useGetVendorTeamMembers(cuid, vuid);

  const teamMemberOptions = useMemo(
    () =>
      (teamMembers ?? [])
        .filter((m: any) => m.isActive)
        .map((m: any) => ({
          label: `${m.firstName} ${m.lastName}`,
          value: m.uid,
        })),
    [teamMembers]
  );

  // ── Accept assignment ───────────────────────────────────────────────────────

  const [showAcceptConfirm, setShowAcceptConfirm] = useState(false);
  const [selectedTechUid, setSelectedTechUid] = useState("");

  const selectedTechMember = useMemo(
    () =>
      selectedTechUid
        ? (teamMembers ?? []).find((m: any) => m.uid === selectedTechUid)
        : null,
    [selectedTechUid, teamMembers]
  );

  const acceptMutation = useMutation({
    mutationFn: () =>
      maintenanceService.respondToAssignment(cuid, mruid, {
        action: "accept",
        technician: selectedTechMember
          ? {
              name: `${selectedTechMember.firstName} ${selectedTechMember.lastName}`.trim(),
              ...(selectedTechMember.phoneNumber && {
                phone: selectedTechMember.phoneNumber,
              }),
              ...(selectedTechMember.email && {
                email: selectedTechMember.email,
              }),
            }
          : undefined,
      }),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      setShowAcceptConfirm(false);
      setSelectedTechUid("");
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

  // ── Mark work done ──────────────────────────────────────────────────────────

  const [showCompleteModal, setShowCompleteModal] = useState(false);

  const markWorkDoneMutation = useMutation({
    mutationFn: (payload: { completionNotes?: string; actualCost?: number }) =>
      maintenanceService.markWorkDone(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      setShowCompleteModal(false);
      openNotification(
        "success",
        "Work Marked Done",
        "The PM has been notified. Submit your invoice to get paid."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to mark work as done."
      );
    },
  });

  // ── Submit invoice ──────────────────────────────────────────────────────────

  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const submitInvoiceMutation = useMutation({
    mutationFn: (payload: SubmitInvoicePayload) =>
      maintenanceService.submitInvoice(cuid, mruid, payload),
    onSuccess: () => {
      invalidateSingle();
      invalidateList();
      setShowInvoiceModal(false);
      openNotification(
        "success",
        "Invoice Submitted",
        "Your invoice is under PM review."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to submit invoice."
      );
    },
  });

  const woStatus = request?.workOrder?.status;
  const canAccept =
    request?.status === "assigned" &&
    (!request.workOrder || woStatus === "approved");
  const canDecline = request?.status === "assigned";
  const canMarkWorkDone =
    request?.status === "in_progress" && woStatus === "approved";
  const hasInvoice = !!request?.invoice;
  const canSubmitInvoice =
    (request?.status === "in_progress" || request?.status === "awaiting_invoice") &&
    !hasInvoice;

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
    canMarkWorkDone,
    canSubmitInvoice,
    hasInvoice,
    woStatus,
    // Accept
    showAcceptConfirm,
    setShowAcceptConfirm,
    teamMemberOptions,
    selectedTechUid,
    setSelectedTechUid,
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
    // Mark work done
    showCompleteModal,
    setShowCompleteModal,
    handleMarkWorkDone: (payload: { completionNotes?: string; actualCost?: number }) =>
      markWorkDoneMutation.mutate(payload),
    isMarkingWorkDone: markWorkDoneMutation.isPending,
    // Submit invoice
    showInvoiceModal,
    setShowInvoiceModal,
    handleSubmitInvoice: (payload: SubmitInvoicePayload) =>
      submitInvoiceMutation.mutate(payload),
    isSubmittingInvoice: submitInvoiceMutation.isPending,
    // Navigation
    handleBack,
  };
}
