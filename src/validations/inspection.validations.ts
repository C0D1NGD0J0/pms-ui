import { z } from "zod";

export const scheduleInspectionSchema = z
  .object({
    type: z.string().min(1, "Inspection type is required"),
    leaseId: z.string().optional(),
    propertyId: z.string().optional(),
    propertyUnitId: z.string().optional(),
    scheduledDate: z.string().min(1, "Scheduled date is required"),
    inspectorId: z.string().optional(),
    notes: z.string().optional(),
    refundDeposit: z.boolean().optional(),
  })
  .refine((data) => !!data.leaseId || !!data.propertyId, {
    message: "Either a lease or property must be selected",
    path: ["leaseId"],
  });

export type ScheduleInspectionValues = z.infer<typeof scheduleInspectionSchema>;

export const tenantDisputeSchema = z
  .object({
    responseType: z.enum(["acknowledge", "dispute"], {
      required_error: "Please select a response",
    }),
    disputeNotes: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.responseType !== "dispute") return true;
      const trimmed = (data.disputeNotes || "").trim();
      return trimmed.length >= 10;
    },
    {
      message: "Dispute notes must be at least 10 characters",
      path: ["disputeNotes"],
    }
  )
  .refine(
    (data) => {
      if (data.responseType !== "dispute") return true;
      const trimmed = (data.disputeNotes || "").trim();
      return trimmed.length <= 2000;
    },
    {
      message: "Dispute notes cannot exceed 2000 characters",
      path: ["disputeNotes"],
    }
  );

export type TenantDisputeValues = z.infer<typeof tenantDisputeSchema>;

// ─── PM Review / Approve / Reject ──────────────────────────────────────────

export const inspectionReviewSchema = z.object({
  overallCondition: z.string().min(1, "Overall condition is required"),
  assessmentNotes: z
    .string()
    .min(10, "Assessment notes must be at least 10 characters")
    .max(2000, "Assessment notes cannot exceed 2000 characters"),
  refundAmount: z
    .number()
    .min(0, "Refund amount cannot be negative")
    .optional(),
});

export type InspectionReviewValues = z.infer<typeof inspectionReviewSchema>;

export const defaultInspectionReviewValues: InspectionReviewValues = {
  overallCondition: "",
  assessmentNotes: "",
  refundAmount: undefined,
};

export const inspectionApproveSchema = z.object({
  refundAmount: z
    .number()
    .min(0, "Refund amount cannot be negative")
    .optional(),
});

export type InspectionApproveValues = z.infer<typeof inspectionApproveSchema>;

export const inspectionRejectSchema = z.object({
  reason: z
    .string()
    .min(10, "Rejection reason must be at least 10 characters")
    .max(2000, "Rejection reason cannot exceed 2000 characters"),
});

export type InspectionRejectValues = z.infer<typeof inspectionRejectSchema>;

export const defaultInspectionRejectValues: InspectionRejectValues = {
  reason: "",
};
