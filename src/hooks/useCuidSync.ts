"use client";

import { useEffect, useState } from "react";
import { authService } from "@services/auth";
import { useQueryClient } from "@tanstack/react-query";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useAuthActions, useAuth } from "@store/auth.store";

/**
 * Detects when the URL cuid doesn't match the JWT/store cuid and automatically
 * switches the client context. This handles the case where a tenant is a member
 * of multiple clients and navigates to a different client's portal via a direct URL.
 */
export function useCuidSync(cuid: string) {
  const { client } = useAuth();
  const { setClient } = useAuthActions();
  const queryClient = useQueryClient();
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchFailed, setSwitchFailed] = useState(false);

  useEffect(() => {
    if (!cuid || !client || client.cuid === cuid) return;

    let cancelled = false;
    setIsSwitching(true);
    setSwitchFailed(false);

    authService
      .switchClientAccount(cuid)
      .then((res) => {
        if (cancelled) return;
        setClient({
          cuid: res.activeAccount.cuid,
          displayName: res.activeAccount.clientDisplayName,
          isConnected: true,
        });
        queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
        setIsSwitching(false);
      })
      .catch(() => {
        if (cancelled) return;
        setSwitchFailed(true);
        setIsSwitching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cuid, client?.cuid]);  

  return { isSwitching, switchFailed };
}
