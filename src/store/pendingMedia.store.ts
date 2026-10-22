import { create } from "zustand";

export type PendingMediaStatus = "uploading" | "failed";
export type PendingMediaType = "image" | "video" | "document";

/** A file picked by the user that is being (or failed to be) saved with its record. */
export interface PendingMediaItem {
  id: string;
  file: File;
  /** Local object URL — revoked once the item is replaced by the saved media or removed. */
  url: string;
  /** False when the url belongs to the caller (it revokes it, not the hook). */
  ownsUrl: boolean;
  filename: string;
  type: PendingMediaType;
  status: PendingMediaStatus;
  /** Which media list of the record the file belongs to, e.g. "images" or "documents". */
  group?: string;
}

interface PendingMediaState {
  itemsByScope: Record<string, PendingMediaItem[]>;
  addItems: (scope: string, items: PendingMediaItem[]) => void;
  setStatus: (scope: string, ids: string[], status: PendingMediaStatus) => void;
  removeItems: (scope: string, ids: string[]) => void;
}

export const usePendingMediaStore = create<PendingMediaState>((set) => ({
  itemsByScope: {},
  addItems: (scope, items) =>
    set((state) => ({
      itemsByScope: {
        ...state.itemsByScope,
        [scope]: [...(state.itemsByScope[scope] ?? []), ...items],
      },
    })),
  setStatus: (scope, ids, status) =>
    set((state) => ({
      itemsByScope: {
        ...state.itemsByScope,
        [scope]: (state.itemsByScope[scope] ?? []).map((item) =>
          ids.includes(item.id) ? { ...item, status } : item
        ),
      },
    })),
  removeItems: (scope, ids) =>
    set((state) => {
      const remaining = (state.itemsByScope[scope] ?? []).filter(
        (item) => !ids.includes(item.id)
      );
      const itemsByScope = { ...state.itemsByScope };
      if (remaining.length) {
        itemsByScope[scope] = remaining;
      } else {
        delete itemsByScope[scope];
      }
      return { itemsByScope };
    }),
}));
