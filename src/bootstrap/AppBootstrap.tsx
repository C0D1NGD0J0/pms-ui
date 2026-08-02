"use client";

import React, { useEffect } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useTenantBrand } from "@theme/theme.config";
import { registerServiceWorker } from "@utils/registerSW";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

interface AppBootstrapProps {
  children: React.ReactNode;
}

export const AppBootstrap: React.FC<AppBootstrapProps> = ({ children }) => {
  const { client } = useAuth();
  const loadTenantBrand = useTenantBrand();
  const isBusy = useIsFetching() + useIsMutating() > 0;

  useEffect(() => {
    if (client?.cuid) {
      loadTenantBrand(client.cuid);
    }
  }, [client?.cuid, loadTenantBrand]);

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
