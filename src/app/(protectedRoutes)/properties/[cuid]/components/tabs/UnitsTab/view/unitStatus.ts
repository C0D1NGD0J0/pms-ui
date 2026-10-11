import { UnitFormValues } from "@interfaces/unit.interface";

export type UnitStatus = "invalid" | "new" | "changed" | "saved";

type BadgeVariant = "success" | "warning" | "danger" | "primary";

// Most actionable first: a draft with errors reads "Needs fixing", not "New"
export function getUnitStatus({
  isValid,
  isDraft,
  hasChanges,
}: {
  isValid: boolean;
  isDraft: boolean;
  hasChanges: boolean;
}): UnitStatus {
  if (!isValid) return "invalid";
  if (isDraft) return "new";
  if (hasChanges) return "changed";
  return "saved";
}

export const UNIT_STATUS_BADGE: Record<
  UnitStatus,
  { variant: BadgeVariant; labelKey: string }
> = {
  invalid: { variant: "danger", labelKey: "statusInvalid" },
  new: { variant: "primary", labelKey: "statusNew" },
  changed: { variant: "warning", labelKey: "statusChanged" },
  saved: { variant: "success", labelKey: "statusSaved" },
};

export const isDraftUnit = (unit: UnitFormValues) =>
  !unit.id || !unit.propertyId;

// A staff member's high-impact edit is waiting for a manager's approval
export const isUnitPendingApproval = (unit: UnitFormValues) =>
  (unit as { approvalStatus?: string }).approvalStatus === "pending";
