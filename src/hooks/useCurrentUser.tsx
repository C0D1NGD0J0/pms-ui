"use client";

import { useEffect } from "react";
import { authService, EventTypes } from "@services/index";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { isValidLocale, type Locale } from "@i18n/config";
import { useAuthActions, useAuth } from "@store/auth.store";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { getLocaleCookie, setLocaleCookie } from "@hooks/useLocale";

import { usePublish, useEvent } from "./event";

const TWO_MINUTES_IN_MS = 2 * 60 * 1000;

export const useCurrentUser = () => {
  const publish = usePublish();
  const queryClient = useQueryClient();
  const { isLoggedIn, client } = useAuth();
  const { setUser } = useAuthActions();

  const {
    data: userData,
    isLoading: isFetchingUser,
    isError,
    error,
    isSuccess,
    refetch,
  } = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: async () => {
      try {
        const response = await authService.currentuser(client?.cuid ?? "");
        return response?.data;
      } catch (err: any) {
        console.info("Current user fetch failed:", err);
        const status = err.statusCode;
        if (status === 401 || status === 403) {
          console.warn(`Auth error (${status}) fetching current user.`);
          // queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
        }
        throw err;
      }
    },
    refetchOnWindowFocus: false,
    enabled: !!client?.cuid,
    staleTime: TWO_MINUTES_IN_MS, // data is fresh for 2 minutes
    retry: (
      failureCount,
      error: { success: boolean; message: string; statusCode: number }
    ) => {
      const status = error.statusCode;
      // DO NOT retry if the error is 401 (Unauthorized) or 403 (Forbidden)
      if (status === 401 || status === 403) {
        return false;
      }

      return failureCount < 2;
    },
  });

  // Event listener for GET_CURRENT_USER events
  // Use invalidateQueries instead of refetch() — React Query deduplicates
  // concurrent invalidations, preventing the /me flood on SSE bursts.
  useEvent(EventTypes.GET_CURRENT_USER, () => {
    if (client?.cuid) {
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
    }
  });

  // Listen for token refresh events to refetch user data
  useEvent(EventTypes.TOKEN_REFRESHED, () => {
    if (client?.cuid) {
      refetch().catch((err) => {
        console.error("Failed to refetch user data after token refresh:", err);
        // If user fetch fails after successful token refresh, clear user data
        setUser(null);
        publish(EventTypes.CURRENT_USER_UPDATED, null);
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      });
    }
  });

  // Clear stale cache whenever the user logs out (client becomes null).
  // Without this, the next user to log in on the same machine sees the previous
  // user's cached data until React Query's staleTime expires.
  useEffect(() => {
    if (!client?.cuid) {
      queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
    }
  }, [client?.cuid, queryClient]);

  // CRITICAL: Handle auth failures by immediately clearing user data
  useEvent(EventTypes.AUTH_FAILURE, () => {
    setUser(null);
    publish(EventTypes.CURRENT_USER_UPDATED, null);
    queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
    queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
  });

  // Sync backend language preference → NEXT_LOCALE cookie.
  // If the cookie differs from the user's preference, update it and reload
  // so the server re-renders with the correct locale messages.
  useEffect(() => {
    if (isSuccess && userData) {
      const lang = (userData as any)?.preferences?.lang as string | undefined;
      if (lang && isValidLocale(lang)) {
        const current = getLocaleCookie();
        if (current !== lang) {
          setLocaleCookie(lang as Locale);
          window.location.reload();
        }
      }
    }
  }, [isSuccess, userData]);

  useEffect(() => {
    if (isSuccess) {
      publish(EventTypes.CURRENT_USER_UPDATED, userData);
    }
    if (isError) {
      // request failed
      const status = error.statusCode;
      if (status === 401 || status === 403) {
        publish(EventTypes.CURRENT_USER_UPDATED, null);
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      }
    }
  }, [isSuccess, isError, userData, error, queryClient, publish]);

  return {
    user: userData,
    isFetchingUser,
    isLoading: isFetchingUser,
    isError,
    error,
    isLoggedIn,
    refreshUser: refetch,
  };
};
