"use client";

import { useShallow } from "zustand/react/shallow";
import type { MediaItem } from "@components/ImageGallery";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient, QueryKey } from "@tanstack/react-query";
import {
  usePendingMediaStore,
  PendingMediaItem,
  PendingMediaType,
} from "@store/pendingMedia.store";

export type {
  PendingMediaItem,
  PendingMediaStatus,
} from "@store/pendingMedia.store";

/**
 * A file to upload, optionally tagged with the record's media list it belongs to.
 * `previewUrl` reuses an object URL the caller already shows (and still owns).
 */
export type OptimisticMediaFile =
  | File
  | { file: File; group?: string; previewUrl?: string };

export interface UseOptimisticMediaOptions<TResult, TData> {
  /**
   * The record's detail query key. Every cached query under it is seeded from the
   * mutation result and invalidated with `refetchType: "all"`, so pages that are not
   * mounted yet (e.g. the detail page after a redirect) still refetch.
   */
  queryKey: QueryKey;
  /** Merges the saved record (with its final media urls) into a cached detail entry. */
  mergeSaved?: (cached: TData, result: TResult) => TData;
  /** Extra queries (lists, stats) to refresh once the record is saved. */
  invalidateKeys?: QueryKey[];
}

/** Gallery items for the image/video previews still being saved. */
export function pendingMediaToMediaItems(
  pendingMedia: PendingMediaItem[] = []
): MediaItem[] {
  return pendingMedia
    .filter((item) => item.type !== "document")
    .map((item) => ({
      url: item.url,
      filename: item.filename,
      type: item.type === "video" ? ("video" as const) : ("image" as const),
      uploadStatus: item.status,
    }));
}

export const getMediaScope = (queryKey: QueryKey) => JSON.stringify(queryKey);

const EMPTY_ITEMS: PendingMediaItem[] = [];

const getMediaType = (file: File): PendingMediaType => {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return "document";
};

let pendingMediaCounter = 0;
const createPendingItem = (entry: OptimisticMediaFile): PendingMediaItem => {
  const file = entry instanceof File ? entry : entry.file;
  const previewUrl = entry instanceof File ? undefined : entry.previewUrl;
  pendingMediaCounter += 1;
  return {
    id: `pending-media-${Date.now()}-${pendingMediaCounter}`,
    file,
    url: previewUrl ?? URL.createObjectURL(file),
    ownsUrl: !previewUrl,
    filename: file.name,
    type: getMediaType(file),
    status: "uploading",
    group: entry instanceof File ? undefined : entry.group,
  };
};

const revokeItems = (items: PendingMediaItem[]) => {
  items
    .filter((item) => item.ownsUrl)
    .forEach((item) => URL.revokeObjectURL(item.url));
};

/**
 * Object URLs for files picked in a form but not submitted yet, keyed by file.
 * Revoked whenever the file list changes and on unmount.
 */
export function useFilePreviewUrls(files: File[]) {
  const urls = useMemo(
    () => new Map(files.map((file) => [file, URL.createObjectURL(file)])),
    [files]
  );
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls]
  );
  return urls;
}

/** Read-only view of the files still being saved for a record (detail pages). */
export function usePendingMedia(queryKey: QueryKey, group?: string) {
  const scope = getMediaScope(queryKey);
  const items = usePendingMediaStore(
    (state) => state.itemsByScope[scope] ?? EMPTY_ITEMS
  );
  return useMemo(
    () => (group ? items.filter((item) => item.group === group) : items),
    [items, group]
  );
}

/**
 * Shows picked files immediately (local object URL, status "uploading") while the
 * mutation that saves them runs; swaps them for the server's saved media on success;
 * marks them "failed" (with retry/remove) on error. Object URLs are always revoked.
 */
export function useOptimisticMedia<TResult = unknown, TData = unknown>({
  queryKey,
  mergeSaved,
  invalidateKeys,
}: UseOptimisticMediaOptions<TResult, TData>) {
  const queryClient = useQueryClient();
  const scope = getMediaScope(queryKey);
  const pendingMedia = usePendingMedia(queryKey);
  const { addItems, setStatus, removeItems } = usePendingMediaStore(
    useShallow((state) => ({
      addItems: state.addItems,
      setStatus: state.setStatus,
      removeItems: state.removeItems,
    }))
  );

  const optionsRef = useRef({ queryKey, mergeSaved, invalidateKeys });
  optionsRef.current = { queryKey, mergeSaved, invalidateKeys };
  const lastFailedRef = useRef<{
    ids: string[];
    task: () => Promise<TResult>;
  } | null>(null);
  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  const dropItems = useCallback(
    (ids: string[]) => {
      const items = usePendingMediaStore.getState().itemsByScope[scope] ?? [];
      revokeItems(items.filter((item) => ids.includes(item.id)));
      removeItems(scope, ids);
    },
    [scope, removeItems]
  );

  const syncSavedRecord = useCallback(
    (result: TResult) => {
      const { queryKey: detailKey, mergeSaved: merge } = optionsRef.current;
      if (merge) {
        queryClient.setQueriesData<TData>({ queryKey: detailKey }, (cached) =>
          cached === undefined ? cached : merge(cached, result)
        );
      }
      const keys = [detailKey, ...(optionsRef.current.invalidateKeys ?? [])];
      return Promise.all(
        keys.map((key) =>
          queryClient.invalidateQueries({ queryKey: key, refetchType: "all" })
        )
      );
    },
    [queryClient]
  );

  const runTask = useCallback(
    async (ids: string[], task: () => Promise<TResult>) => {
      ids.forEach((id) => inFlightIdsRef.current.add(id));
      try {
        const result = await task();
        // Seed before dropping the previews so the saved media replaces them in one render;
        // the background refetch is not awaited so callers can navigate straight away
        void syncSavedRecord(result);
        dropItems(ids);
        lastFailedRef.current = null;
        return result;
      } catch (error) {
        if (isMountedRef.current) {
          setStatus(scope, ids, "failed");
          lastFailedRef.current = { ids, task };
        } else {
          dropItems(ids);
        }
        throw error;
      } finally {
        ids.forEach((id) => inFlightIdsRef.current.delete(id));
      }
    },
    [scope, setStatus, dropItems, syncSavedRecord]
  );

  /** Runs the save mutation, showing `files` as uploading until it settles. Rethrows on error. */
  const upload = useCallback(
    <R extends TResult>(
      files: OptimisticMediaFile[],
      task: () => Promise<R>
    ): Promise<R> => {
      const previousFailed = lastFailedRef.current;
      if (previousFailed) {
        // A new submit carries every file again, so drop the stale failed previews
        dropItems(previousFailed.ids);
        lastFailedRef.current = null;
      }
      const items = files.map(createPendingItem);
      if (items.length) addItems(scope, items);
      return runTask(
        items.map((item) => item.id),
        task
      ) as Promise<R>;
    },
    [scope, addItems, dropItems, runTask]
  );

  /** Re-runs the last failed save with the same files. */
  const retry = useCallback(async () => {
    const failed = lastFailedRef.current;
    if (!failed) return undefined;
    setStatus(scope, failed.ids, "uploading");
    return runTask(failed.ids, failed.task);
  }, [scope, setStatus, runTask]);

  const remove = useCallback(
    (id: string) => {
      dropItems([id]);
      const failed = lastFailedRef.current;
      if (failed) {
        const ids = failed.ids.filter((failedId) => failedId !== id);
        lastFailedRef.current = ids.length ? { ...failed, ids } : null;
      }
    },
    [dropItems]
  );

  const clear = useCallback(() => {
    const items = usePendingMediaStore.getState().itemsByScope[scope] ?? [];
    dropItems(items.map((item) => item.id));
    lastFailedRef.current = null;
  }, [scope, dropItems]);

  const findByFile = useCallback(
    (file?: File | null) =>
      file ? pendingMedia.find((item) => item.file === file) : undefined,
    [pendingMedia]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Uploads still in flight keep their previews (other pages may show them);
      // they are revoked when the save settles.
      const items = usePendingMediaStore.getState().itemsByScope[scope] ?? [];
      const settledIds = items
        .filter((item) => !inFlightIdsRef.current.has(item.id))
        .map((item) => item.id);
      if (settledIds.length) {
        revokeItems(items.filter((item) => settledIds.includes(item.id)));
        usePendingMediaStore.getState().removeItems(scope, settledIds);
      }
    };
  }, [scope]);

  return {
    pendingMedia,
    isUploading: pendingMedia.some((item) => item.status === "uploading"),
    hasFailed: pendingMedia.some((item) => item.status === "failed"),
    upload,
    retry,
    remove,
    clear,
    findByFile,
  };
}

export type UseOptimisticMediaReturn = ReturnType<typeof useOptimisticMedia>;
