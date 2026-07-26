import { z } from "zod";

export const scheduleInspectionSchema = z.object({
  type: z.string().min(1, "Inspection type is required"),
  leaseId: z.string().min(1, "Lease is required"),
  scheduledDate: z.string().min(1, "Scheduled date is required"),
  inspectorId: z.string().optional(),
  notes: z.string().optional(),
  refundDeposit: z.boolean().optional(),
});

export type ScheduleInspectionValues = z.infer<typeof scheduleInspectionSchema>;
