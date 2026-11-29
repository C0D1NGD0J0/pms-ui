"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useNotification } from "@hooks/useNotification";

const VERSION_URL = "/version.json";
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

export const fetchDeployedVersion = async (): Promise<string | null> => {
  try {
    const response = await fetch(VERSION_URL, { cache: "no-store" });
    if (!response.ok) return null;

    const { version } = (await response.json()) as { version?: string };
    return version || null;
  } catch {
    return null;
  }
};

// Tabs left open across a deploy keep running the old bundle. Compare the
// deployed version with the one this bundle was built with — when the tab comes
// back into view, and periodically while it stays open — and offer a reload,
// never forced, so unsaved forms survive. There is no check on mount: a freshly
// loaded tab already has the latest build.
export const useAppVersionCheck = () => {
  const t = useTranslations("app.updateAvailable");
  const { confirm } = useNotification();
  const hasPromptedRef = useRef(false);
  // Latest confirm/t without re-registering the listeners on every render.
  const promptRef = useRef({ confirm, t });
  promptRef.current = { confirm, t };

  useEffect(() => {
    const buildVersion = process.env.NEXT_PUBLIC_BUILD_VERSION;
    if (process.env.NODE_ENV !== "production" || !buildVersion) return;

    const checkForNewVersion = async () => {
      if (hasPromptedRef.current || document.visibilityState !== "visible") {
        return;
      }

      const deployedVersion = await fetchDeployedVersion();
      if (!deployedVersion || deployedVersion === buildVersion) return;
      if (hasPromptedRef.current) return;

      hasPromptedRef.current = true;
      const { confirm: showConfirm, t: translate } = promptRef.current;
      showConfirm({
        type: "info",
        title: translate("title"),
        message: translate("description"),
        confirmText: translate("reload"),
        cancelText: translate("later"),
        onConfirm: () => window.location.reload(),
      });
    };

    document.addEventListener("visibilitychange", checkForNewVersion);
    const intervalId = window.setInterval(
      checkForNewVersion,
      CHECK_INTERVAL_MS
    );

    return () => {
      document.removeEventListener("visibilitychange", checkForNewVersion);
      window.clearInterval(intervalId);
    };
  }, []);
};
