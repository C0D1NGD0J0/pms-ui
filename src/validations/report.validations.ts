import { z } from "zod";
import {
  MAX_REPORT_EMAIL_RECIPIENTS,
  REPORT_SECTIONS,
} from "@interfaces/report.interface";

// Accepts empty string (no date selected) or a valid YYYY-MM-DD string.
// The .refine() checks on the parent schema enforce required dates when period === "custom".
const isoDateString = z
  .string()
  .refine(
    (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
    "Invalid date format (YYYY-MM-DD)"
  )
  .optional();

export const generateReportSchema = z
  .object({
    period: z.enum(["last_30_days", "last_90_days", "custom"]),
    startDate: isoDateString,
    endDate: isoDateString,
    propertyId: z.string().min(1, "Property is required"),
    sections: z
      .array(z.enum(REPORT_SECTIONS))
      .min(1, "Select at least one section"),
    emailRecipients: z
      .array(z.string().email("Invalid email address"))
      .max(
        MAX_REPORT_EMAIL_RECIPIENTS,
        `Maximum ${MAX_REPORT_EMAIL_RECIPIENTS} recipients`
      )
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      if (data.period === "custom") {
        return !!data.startDate && data.startDate.length > 0;
      }
      return true;
    },
    { message: "Start date is required for custom range", path: ["startDate"] }
  )
  .refine(
    (data) => {
      if (data.period === "custom") {
        return !!data.endDate && data.endDate.length > 0;
      }
      return true;
    },
    { message: "End date is required for custom range", path: ["endDate"] }
  )
  .refine(
    (data) => {
      if (data.period === "custom" && data.startDate && data.endDate) {
        return new Date(data.endDate) > new Date(data.startDate);
      }
      return true;
    },
    { message: "End date must be after start date", path: ["endDate"] }
  );

export type GenerateReportFormValues = z.infer<typeof generateReportSchema>;

export const defaultGenerateReportValues: GenerateReportFormValues = {
  period: "last_30_days",
  startDate: "",
  endDate: "",
  propertyId: "",
  sections: [],
  emailRecipients: [],
};

export const scheduleSchema = z.object({
  frequency: z.enum(["monthly", "quarterly"]),
  sections: z
    .array(z.enum(REPORT_SECTIONS))
    .min(1, "Select at least one section"),
  emailRecipients: z
    .array(z.string().email("Invalid email address"))
    .max(
      MAX_REPORT_EMAIL_RECIPIENTS,
      `Maximum ${MAX_REPORT_EMAIL_RECIPIENTS} recipients`
    )
    .optional()
    .default([]),
  propertyId: z.string().min(1, "Property is required"),
  isActive: z.boolean().default(true),
});

export type ScheduleFormValues = z.infer<typeof scheduleSchema>;

export const defaultScheduleValues: ScheduleFormValues = {
  frequency: "monthly",
  sections: [],
  emailRecipients: [],
  propertyId: "",
  isActive: true,
};
