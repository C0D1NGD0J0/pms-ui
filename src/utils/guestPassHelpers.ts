import type { IGuestPass } from "@interfaces/guestPass.interface";

export function getGuestPassCreatorName(pass: IGuestPass): string {
  return pass.createdBy?.fullname || pass.createdBy?.email || "";
}

/** The named host for passes issued on someone's behalf, otherwise the creator. */
export function getGuestPassHostName(pass: IGuestPass): string {
  return pass.hostInfo?.name || getGuestPassCreatorName(pass);
}
