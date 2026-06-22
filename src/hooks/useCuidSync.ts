"use client";

import { useAuth } from "@store/auth.store";

/**
 * Checks whether the URL cuid matches the user's active client context.
 * If there's a mismatch, the caller should redirect (e.g. to not-found)
 * rather than silently switching accounts.
 */
export function useCuidSync(cuid: string) {
  const { client } = useAuth();

  const isMismatch = !!cuid && !!client && client.cuid !== cuid;

  return { isMismatch };
}
