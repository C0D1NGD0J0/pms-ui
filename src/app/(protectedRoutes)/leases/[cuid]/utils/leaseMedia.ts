import { LEASE_QUERY_KEYS } from "@utils/constants";
import { OptimisticMediaFile } from "@hooks/useOptimisticMedia";
import {
  LeaseDetailResponse,
  LeaseDocumentItem,
  LeaseFormValues,
} from "@interfaces/lease.interface";

type LeaseDetailData = LeaseDetailResponse["data"];
type SavedLease = {
  leaseDocuments?: (LeaseDocumentItem & { status?: string })[];
};
type SavedLeasePayload = {
  documents?: LeaseDocumentItem[];
  lease?: SavedLease;
  data?: SavedLease;
} & SavedLease;

/** Key of the lease whose documents are being saved (a new lease has none yet). */
export const getLeaseMediaKey = (cuid: string, luid?: string | null) =>
  luid
    ? LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid)
    : ["/getLeaseByLuid", cuid, "new"];

export const getPickedLeaseFiles = (
  values: Partial<LeaseFormValues> | null | undefined
): OptimisticMediaFile[] =>
  (values?.leaseDocument ?? [])
    .map((entry) => entry?.file)
    .filter((file): file is File => file instanceof File)
    .map((file) => ({ file, group: "documents" }));

/**
 * Saved lease documents from a create/update response. Update returns
 * `{ data: { lease } }`, create `{ data: { data: lease } }`; a response that already
 * carries the detail-shaped `documents` list is used as is.
 */
export const getSavedLeaseDocuments = (
  response: unknown
): LeaseDocumentItem[] | undefined => {
  const payload = (response as { data?: SavedLeasePayload } | undefined)?.data;
  if (!payload) return undefined;
  if (Array.isArray(payload.documents)) return payload.documents;

  const lease = payload.lease ?? payload.data ?? payload;
  if (!Array.isArray(lease.leaseDocuments)) return undefined;
  return lease.leaseDocuments.filter((doc) => doc.status !== "deleted");
};

export const mergeSavedLeaseDocuments = (
  cached: LeaseDetailData,
  response: unknown
): LeaseDetailData => {
  const documents = getSavedLeaseDocuments(response);
  return cached && documents ? { ...cached, documents } : cached;
};
