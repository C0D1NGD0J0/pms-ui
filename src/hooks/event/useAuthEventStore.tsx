import { authService } from "@services/auth";
import { isValidLocale } from "@i18n/config";
import { EventTypes } from "@services/events";
import { clearSWCaches } from "@utils/registerSW";
import { useAuthActions } from "@store/auth.store";
import { useQueryClient } from "@tanstack/react-query";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { ICurrentUser, UserClient } from "@interfaces/index";
import { useLoadingManager } from "@hooks/useLoadingManager";
import { getLocaleCookie, setLocaleCookie } from "@hooks/useLocale";

import { useEvent } from "./useEvent";

export function useAuthEventStore() {
  const queryClient = useQueryClient();
  const { setUser, setClient, logout } = useAuthActions();
  const { setAuthenticating, setFetchingUser } = useLoadingManager();

  useEvent(EventTypes.LOGIN_SUCCESS, (loginData: UserClient | null) => {
    if (loginData?.cuid) {
      clearSWCaches();
      setAuthenticating(true);
      setClient(loginData);
    }
  });

  useEvent(
    EventTypes.GET_CURRENT_USER,
    async (loginData: UserClient | null) => {
      if (loginData?.cuid) {
        setFetchingUser(true);
        try {
          const resp = await authService.currentuser(loginData.cuid);
          if (resp) {
            setUser(resp.data);
            const clientData = {
              cuid: resp.data.client.cuid,
              displayName: resp.data.client.clientDisplayName,
              isConnected: true,
            };
            setClient(clientData);
            queryClient.setQueryData(CURRENT_USER_QUERY_KEY, resp.data);

            // Sync locale cookie from user preferences BEFORE navigation
            // so the dashboard renders with the correct locale (no reload needed)
            const lang = resp.data?.preferences?.lang as string | undefined;
            if (lang && isValidLocale(lang)) {
              const current = getLocaleCookie();
              if (current !== lang) {
                setLocaleCookie(lang as Parameters<typeof setLocaleCookie>[0]);
              }
            }
          }
        } catch (error) {
          console.error("Failed to fetch current user:", error);
        } finally {
          setFetchingUser(false);
          setAuthenticating(false);
        }
      }
    }
  );

  useEvent(EventTypes.CURRENT_USER_UPDATED, (userData: ICurrentUser | null) => {
    setUser(userData);
    const clientData = userData?.client
      ? {
          cuid: userData.client.cuid,
          displayName: userData.client.clientDisplayName,
          isConnected: true,
        }
      : null;
    setClient(clientData);
    setFetchingUser(false);
    setAuthenticating(false);
  });

  useEvent(EventTypes.LOGOUT, () => {
    queryClient.clear();
    clearSWCaches();
    sessionStorage.removeItem("static-data-storage");
    sessionStorage.removeItem("auth-storage");
    logout();
  });

  useEvent(EventTypes.ACCOUNT_SWITCHED, (account: UserClient | null) => {
    if (!account) {
      return;
    }
    setAuthenticating(true);
    setClient(account);
  });

  useEvent(EventTypes.SESSION_EXPIRED, () => {
    logout();
  });

  return null;
}
