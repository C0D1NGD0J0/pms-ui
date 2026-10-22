import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type {
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";

/** Key of the request whose media is being saved (a new request has none yet). */
export const getRequestMediaKey = (cuid: string, mruid?: string | null) =>
  mruid
    ? MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid)
    : [`/maintenance_requests/${cuid}`, "new"];

/** Saved media from a create/update response (`{ success, data: request }`). */
export const getSavedRequestMedia = (
  response: unknown
): MRMedia[] | undefined => {
  const media = (response as { data?: { media?: MRMedia[] } } | undefined)?.data
    ?.media;
  return Array.isArray(media)
    ? media.filter((item) => item.status !== "deleted")
    : undefined;
};

export const mergeSavedRequestMedia = (
  cached: MaintenanceRequest,
  response: unknown
): MaintenanceRequest => {
  const media = getSavedRequestMedia(response);
  return cached && media ? { ...cached, media } : cached;
};
