import { OptimisticMediaFile } from "@hooks/useOptimisticMedia";
import {
  ClientPropertyResponse,
  IPropertyDocument,
} from "@interfaces/property.interface";

type PropertyMediaFields = Partial<
  Pick<IPropertyDocument, "images" | "documents">
>;

const pickedFiles = (entries: unknown, group: string): OptimisticMediaFile[] =>
  (Array.isArray(entries) ? entries : [])
    .map((entry) => (entry as { file?: unknown })?.file)
    .filter((file): file is File => file instanceof File)
    .map((file) => ({ file, group }));

/** New picks in the property form (`{ file }` entries) tagged by the media list they go to. */
export const getPickedPropertyFiles = (
  values: PropertyMediaFields | null | undefined
): OptimisticMediaFile[] => [
  ...pickedFiles(values?.images, "images"),
  ...pickedFiles(values?.documents, "documents"),
];

/** The saved property returned by create/update (`{ success, data: property }`). */
export const getSavedProperty = (
  response: unknown
): PropertyMediaFields | undefined => {
  const data = (response as { data?: unknown } | undefined)?.data;
  return data && typeof data === "object"
    ? (data as PropertyMediaFields)
    : undefined;
};

/**
 * Seeds a cached property detail entry with the saved media. Only the media lists are
 * merged: the rest of the detail payload (populated manager, unit info…) comes from the
 * refetch that follows.
 */
export const mergeSavedPropertyMedia = (
  cached: ClientPropertyResponse,
  response: unknown
): ClientPropertyResponse => {
  const saved = getSavedProperty(response);
  if (!cached?.property || !saved) return cached;

  const media: PropertyMediaFields = {};
  if (Array.isArray(saved.images)) media.images = saved.images;
  if (Array.isArray(saved.documents)) media.documents = saved.documents;
  if (!media.images && !media.documents) return cached;

  return { ...cached, property: { ...cached.property, ...media } };
};
