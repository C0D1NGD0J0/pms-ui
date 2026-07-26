"use client";

import { clearSWCaches } from "@utils/registerSW";
import { useAuthActions } from "@store/auth.store";
import { useQueryClient } from "@tanstack/react-query";

/**
 * Centralised logout hook.
 * Ensures every logout path (Navbar, Sidebar, etc.) consistently:
 *   1. Calls the API and resets Zustand auth state
 *   2. Clears the entire React Query cache (prevents stale data leaking
 *      between accounts when a different user logs in on the same browser)
 *   3. Removes persisted sessionStorage keys
 */
export function useLogout() {
  const { logout } = useAuthActions();
  const queryClient = useQueryClient();

  return async () => {
    await logout();
    queryClient.clear();
    clearSWCaches();
    sessionStorage.removeItem("static-data-storage");
    sessionStorage.removeItem("auth-storage");
  };
}
