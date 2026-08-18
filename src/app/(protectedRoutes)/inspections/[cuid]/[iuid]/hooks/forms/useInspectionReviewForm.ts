"use client";

import { useCallback } from "react";
import { useForm } from "@mantine/form";
import { zodResolver } from "mantine-form-zod-resolver";
import { CURRENCY_INPUT_REGEX } from "@utils/constants";
import { useFormattedInput } from "@hooks/useFormattedInput";
import { InspectionType, IInspection } from "@interfaces/inspection.interface";
import {
  defaultInspectionReviewValues,
  defaultInspectionRejectValues,
  inspectionApproveSchema,
  InspectionApproveValues,
  inspectionReviewSchema,
  inspectionRejectSchema,
  InspectionReviewValues,
  InspectionRejectValues,
} from "@validations/inspection.validations";

import {
  useApproveInspection,
  useReviewInspection,
  useRejectInspection,
} from "../mutations";

export function useInspectionReviewForm(
  cuid: string,
  inspection: IInspection | undefined
) {
  const reviewMutation = useReviewInspection(cuid);
  const approveMutation = useApproveInspection(cuid);
  const rejectMutation = useRejectInspection(cuid);

  const depositMaxCents = inspection?.refundInfo?.amount ?? 0;
  const hasRefund =
    !!inspection?.refundInfo &&
    !inspection.refundInfo.isRefunded &&
    inspection.type === InspectionType.MOVE_OUT;

  // ─── Review form ────────────────────────────────────────────────────

  const reviewForm = useForm<InspectionReviewValues>({
    initialValues: {
      ...defaultInspectionReviewValues,
      overallCondition: inspection?.overallCondition || "",
      assessmentNotes: inspection?.aiAnalysis?.overallSummary || "",
      refundAmount: hasRefund
        ? (inspection?.refundInfo?.proposedRefund ?? depositMaxCents)
        : undefined,
    },
    validate: zodResolver(inspectionReviewSchema),
    validateInputOnBlur: true,
  });

  const refundInput = useFormattedInput({
    value: reviewForm.values.refundAmount ?? 0,
    onChange: (cents: number) =>
      reviewForm.setFieldValue("refundAmount", cents),
    formatForDisplay: (cents) => ((cents ?? 0) / 100).toFixed(2),
    parseFromInput: (str) => Math.round(parseFloat(str || "0") * 100),
    validateInput: (str) => str === "" || CURRENCY_INPUT_REGEX.test(str),
  });

  const refundError =
    hasRefund && (reviewForm.values.refundAmount ?? 0) > depositMaxCents
      ? `Amount cannot exceed original deposit (${(depositMaxCents / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })})`
      : "";

  const handleReviewSubmit = useCallback(
    (onSuccess?: () => void) => {
      const validation = reviewForm.validate();
      if (validation.hasErrors || refundError) return;

      const { overallCondition, assessmentNotes, refundAmount } =
        reviewForm.values;

      reviewMutation.mutate(
        {
          iuid: inspection!.iuid,
          data: {
            overallCondition,
            overallNotes: {
              text: assessmentNotes.replace(/<[^>]*>/g, "").trim(),
              html: assessmentNotes,
            },
            refundAmount: hasRefund ? refundAmount : undefined,
          },
        },
        { onSuccess }
      );
    },
    [reviewForm, reviewMutation, inspection, hasRefund, refundError]
  );

  // ─── Approve form ───────────────────────────────────────────────────

  const approveForm = useForm<InspectionApproveValues>({
    initialValues: {
      refundAmount: hasRefund
        ? (inspection?.refundInfo?.proposedRefund ?? depositMaxCents)
        : undefined,
    },
    validate: zodResolver(inspectionApproveSchema),
    validateInputOnBlur: true,
  });

  const approveRefundInput = useFormattedInput({
    value: approveForm.values.refundAmount ?? 0,
    onChange: (cents: number) =>
      approveForm.setFieldValue("refundAmount", cents),
    formatForDisplay: (cents) => ((cents ?? 0) / 100).toFixed(2),
    parseFromInput: (str) => Math.round(parseFloat(str || "0") * 100),
    validateInput: (str) => str === "" || CURRENCY_INPUT_REGEX.test(str),
  });

  const approveRefundError =
    hasRefund && (approveForm.values.refundAmount ?? 0) > depositMaxCents
      ? `Amount cannot exceed original deposit (${(depositMaxCents / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })})`
      : "";

  const handleApproveSubmit = useCallback(
    (onSuccess?: () => void) => {
      if (approveRefundError) return;
      const amount = hasRefund ? approveForm.values.refundAmount : undefined;
      approveMutation.mutate(
        { iuid: inspection!.iuid, refundAmount: amount },
        { onSuccess }
      );
    },
    [approveForm, approveMutation, inspection, hasRefund, approveRefundError]
  );

  // ─── Reject form ────────────────────────────────────────────────────

  const rejectForm = useForm<InspectionRejectValues>({
    initialValues: { ...defaultInspectionRejectValues },
    validate: zodResolver(inspectionRejectSchema),
    validateInputOnBlur: true,
  });

  const handleRejectSubmit = useCallback(
    (onSuccess?: () => void) => {
      const validation = rejectForm.validate();
      if (validation.hasErrors) return;

      rejectMutation.mutate(
        {
          iuid: inspection!.iuid,
          disputeNotes: rejectForm.values.reason,
        },
        { onSuccess }
      );
    },
    [rejectForm, rejectMutation, inspection]
  );

  return {
    // Review
    reviewForm,
    refundInput,
    refundError,
    isReviewing: reviewMutation.isPending,
    handleReviewSubmit,

    // Approve
    approveForm,
    approveRefundInput,
    approveRefundError,
    isApproving: approveMutation.isPending,
    handleApproveSubmit,

    // Reject
    rejectForm,
    isRejecting: rejectMutation.isPending,
    handleRejectSubmit,

    // Shared
    hasRefund,
    depositMaxCents,
  };
}
