import type {
  IGuestPassPropertyRef,
  IGuestPassUnitRef,
  IGuestPass,
} from "@interfaces/guestPass.interface";

// Read endpoints populate these refs; the create response returns raw ObjectId strings.

export function getGuestPassProperty(
  pass: IGuestPass
): IGuestPassPropertyRef | null {
  return typeof pass.propertyId === "object" ? pass.propertyId : null;
}

export function getGuestPassPropertyKey(pass: IGuestPass): string {
  return typeof pass.propertyId === "object"
    ? pass.propertyId._id
    : pass.propertyId;
}

export function getGuestPassUnit(pass: IGuestPass): IGuestPassUnitRef | null {
  return pass.propertyUnitId && typeof pass.propertyUnitId === "object"
    ? pass.propertyUnitId
    : null;
}

export function getGuestPassCreatorName(pass: IGuestPass): string {
  if (typeof pass.createdBy !== "object") return "";
  return pass.createdBy.fullname || pass.createdBy.email || "";
}

/** The named host for passes issued on someone's behalf, otherwise the creator. */
export function getGuestPassHostName(pass: IGuestPass): string {
  return pass.hostInfo?.name || getGuestPassCreatorName(pass);
}
