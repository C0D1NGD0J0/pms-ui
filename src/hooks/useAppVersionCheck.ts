"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useNotification } from "@hooks/useNotification";

const VERSION_URL = "/version.json";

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

// Tabs left open across a deploy keep running the old bundle. When the tab
// comes back into view, compare the deployed version with the one this bundle
// was built with and offer a reload — never forced, so unsaved forms survive.
export const useAppVersionCheck = () => {
  const t = useTranslations("app.updateAvailable");
  const { confirm } = useNotification();
  const hasPromptedRef = useRef(false);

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
      confirm({
        type: "info",
        title: t("title"),
        message: t("description"),
        confirmText: t("reload"),
        cancelText: t("later"),
        onConfirm: () => window.location.reload(),
      });
    };

    document.addEventListener("visibilitychange", checkForNewVersion);
    return () =>
      document.removeEventListener("visibilitychange", checkForNewVersion);
  }, [confirm, t]);
};
