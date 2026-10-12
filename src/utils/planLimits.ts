import { UNLIMITED_PLAN_LIMIT } from "@utils/constants";

/** Plan limits use -1 for "no limit" (mirrors the API's planLimits.utils). */
export const isUnlimited = (limit: number | null | undefined): boolean =>
  limit === UNLIMITED_PLAN_LIMIT;
