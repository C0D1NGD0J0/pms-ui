"use client";

import React, { useEffect } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { registerServiceWorker } from "@utils/registerSW";
import { useAppVersionCheck } from "@hooks/useAppVersionCheck";
import { useTenantBrand, useTheme } from "@theme/theme.config";
import { useEntitlementsQuery } from "@hooks/useEntitlementsQuery";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useFacilityLiveRefresh } from "@hooks/useFacilityLiveRefresh";

interface AppBootstrapProps {
  children: React.ReactNode;
}

export const AppBootstrap: React.FC<AppBootstrapProps> = ({ children }) => {
  const { client, user } = useAuth();
  const { setTheme, clearTheme } = useTheme();
  const profileTheme = user?.preferences?.theme;
  const { load: loadTenantBrand, reset: resetTenantBrand } = useTenantBrand();
  // Shares the React Query cache with EntitlementsProvider (same query key),
  // which isn't mounted at this level.
  const { data: entitlementsResp, isLoading: entitlementsLoading } =
    useEntitlementsQuery();
  const isBusy = useIsFetching() + useIsMutating() > 0;
  const hasWhiteLabelling =
    entitlementsResp?.clientEntitlements?.whiteLabelling === true;

  useAppVersionCheck();
  useFacilityLiveRefresh();

  // White-label branding is enterprise-only; everyone else gets the defaults.
  useEffect(() => {
    if (client?.cuid && entitlementsLoading) return;

    if (client?.cuid && hasWhiteLabelling) {
      loadTenantBrand(client.cuid);
    } else {
      resetTenantBrand();
    }
  }, [
    client?.cuid,
    hasWhiteLabelling,
    entitlementsLoading,
    loadTenantBrand,
    resetTenantBrand,
  ]);

  // The profile is the source of truth for theme. Nobody logged in (incl. an
  // expired session that skipped logout) means no stale theme from the last user.
  useEffect(() => {
    if (!client?.cuid) {
      clearTheme();
    } else if (profileTheme) {
      setTheme(profileTheme);
    }
  }, [client?.cuid, profileTheme, setTheme, clearTheme]);

  useEffect(() => {
    registerServiceWorker();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (event) => {
        if (event.data?.type === "NOTIFICATION_CLICK" && event.data?.url) {
          try {
            const target = new URL(event.data.url, window.location.origin);
            if (target.origin === window.location.origin) {
              window.location.href = target.href;
            }
          } catch {
            // Ignore malformed URLs
          }
        }
      });
    }

    // fade out the inline PWA splash screen
    const splash = document.getElementById("pwa-splash");
    if (splash) {
      splash.style.opacity = "0";
      setTimeout(() => {
        if (splash.parentNode) splash.parentNode.removeChild(splash);
      }, 700);
    }
  }, []);

  return (
    <>
      {isBusy && <Loading size="bar" />}
      {children}
    </>
  );
};
