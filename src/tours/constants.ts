import { StorageManager } from "@utils/storage";

import { TourId } from "./types";

export const tourStorageKey = (id: TourId, version: number) =>
  `tour:${id}:v${version}:completed`;

/** Dedicated localStorage manager for tour state — avoids passing 'local' on every call */
export const tourStorage = new StorageManager("local", "pms");
