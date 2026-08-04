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
