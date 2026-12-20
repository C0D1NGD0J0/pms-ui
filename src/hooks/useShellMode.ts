"use client";

import storage from "@utils/storage";
import { useCallback, useEffect, useState } from "react";

import { useCurrentUser } from "./useCurrentUser";
import { useUnifiedPermissions } from "./useUnifiedPermissions";

export type ShellMode = "app" | "web";

const STORAGE_KEY_PREFIX = "shellMode";

function getStorageKey(uid?: string): string {
  return uid ? `${STORAGE_KEY_PREFIX}:${uid}` : STORAGE_KEY_PREFIX;
}

function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  return navigator.maxTouchPoints > 0 && window.innerWidth <= 1024;
}

export function useShellMode() {
  const { user } = useCurrentUser();
  const { isTenantPortalUser, isVendor } = useUnifiedPermissions();
  // Unit owners share the tenant portal, so they get the app shell too
  const isPortalUser = isTenantPortalUser || isVendor;
  const uid = user?.uid;

  // Default based on device type — synchronous, no API wait
  const [shellMode, setShellModeState] = useState<ShellMode>(() =>
    isMobileDevice() ? "app" : "web"
  );

  // Apply stored preference once user is known
  useEffect(() => {
    const stored = storage.get<ShellMode>(getStorageKey(uid), "local");

    if (stored === "app" || stored === "web") {
      setShellModeState(stored);
    } else if (isPortalUser) {
      setShellModeState(isMobileDevice() ? "app" : "web");
    }
  }, [uid, isPortalUser]);

  const setShellMode = useCallback(
    (mode: ShellMode) => {
      setShellModeState(mode);
      storage.set(getStorageKey(uid), mode, "local");
    },
    [uid]
  );

  const toggleShellMode = useCallback(() => {
    const next = shellMode === "app" ? "web" : "app";
    setShellMode(next);
  }, [shellMode, setShellMode]);

  return {
    shellMode,
    isAppShell: shellMode === "app" && isPortalUser,
    isPortalUser,
    isMobileDevice: isMobileDevice(),
    setShellMode,
    toggleShellMode,
  };
}
