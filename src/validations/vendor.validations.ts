import { z } from "zod";

// ── Edit Team Member ────────────────────────────────────────────────────────

export const editTeamMemberSchema = z.object({
  firstName: z.string().min(1, "First name is required").trim(),
  lastName: z.string().min(1, "Last name is required").trim(),
  phoneNumber: z
    .string()
    .optional()
    .refine((val) => !val || val.trim().length >= 7, {
      message: "Phone number must be at least 7 characters",
    }),
});

export type EditTeamMemberFormValues = z.infer<typeof editTeamMemberSchema>;

export const defaultEditTeamMemberValues: EditTeamMemberFormValues = {
  firstName: "",
  lastName: "",
  phoneNumber: "",
};
