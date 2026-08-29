"use client";

import storage from "@utils/storage";
import "driver.js/dist/driver.css";
import type { Driver } from "driver.js";
import type { TourRole } from "@src/tours";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { userService } from "@services/users";
import { useTourStore } from "@store/tour.store";
import { useCallback, useEffect, useState, useRef } from "react";
import { tourStorageKey, getTourConfig, tourStorage, TourId } from "@src/tours";

const PM_ROLES = ["root-admin", "super-admin", "admin", "manager"];
const STAFF_ROLE = "staff";

function resolveRole(serverRole: string | undefined): TourRole | null {
  if (!serverRole) return null;
  if (PM_ROLES.includes(serverRole)) return "pm";
  if (serverRole === STAFF_ROLE) return "staff";
  if (serverRole === "tenant") return "tenant";
  if (serverRole === "vendor") return "vendor";
  return null;
}

interface UseTourOptions {
  autoStart?: boolean;
  waitForSelector?: string;
  delay?: number;
}

export function useTour(tourId: TourId, options: UseTourOptions = {}) {
  const { autoStart = true, waitForSelector, delay = 600 } = options;

  const { user } = useAuth();
  const t = useTranslations("tours");
  const { activeTourId, setActiveTour } = useTourStore();
  const driverRef = useRef<Driver | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const sidebarWasCollapsed = useRef(false);
  const startedRef = useRef(false);
  const [isActive, setIsActive] = useState(false);

  const config = getTourConfig(tourId);
  const storageKey = config ? tourStorageKey(config.id, config.version) : "";
  const serverCompleted = user?.preferences?.completedTours ?? [];
  const isCompleted = storageKey
    ? tourStorage.has(storageKey) || serverCompleted.includes(storageKey)
    : true;

  const cuid = user?.client?.cuid;

  const markCompleted = useCallback(() => {
    if (storageKey) {
      tourStorage.set(storageKey, true);
      // Persist to DB (fire-and-forget)
      if (cuid) userService.completeTour(cuid, storageKey);
    }
    setActiveTour(null);
    setIsActive(false);

    // Restore sidebar state if we expanded it
    if (sidebarWasCollapsed.current) {
      storage.set("sidebarCollapsed", true, "local");
      const toggle = document.querySelector<HTMLElement>(".sidebar-toggle");
      toggle?.click();
      sidebarWasCollapsed.current = false;
    }
  }, [storageKey, cuid, setActiveTour]);

  const startTour = useCallback(async () => {
    if (!config || isCompleted || activeTourId || startedRef.current) return;

    // Role gate
    const userRole = resolveRole(user?.client?.role);
    if (!userRole || !config.roles.includes(userRole)) return;

    // Mobile gate
    if (typeof window !== "undefined" && window.innerWidth < 768) return;

    startedRef.current = true;

    try {
      const [{ driver }, { steps }] = await Promise.all([
        import("driver.js"),
        config.loader(),
      ]);

      // Expand sidebar if collapsed for steps that target it
      const hasSidebarSteps = steps.some((s) =>
        s.element.startsWith(".sidebar")
      );
      if (hasSidebarSteps) {
        const collapsed = storage.get<boolean>("sidebarCollapsed", "local");
        if (collapsed) {
          sidebarWasCollapsed.current = true;
          const toggle = document.querySelector<HTMLElement>(".sidebar-toggle");
          toggle?.click();
        }
      }

      const driverInstance = driver({
        showProgress: true,
        animate: true,
        allowClose: true,
        overlayColor: "rgba(0, 0, 0, 0.5)",
        stagePadding: 8,
        stageRadius: 8,
        popoverClass: "pms-tour-popover",
        steps: steps.map((s, i) => {
          const key = `${tourId}.${i}`;
          const hasKey = t.has(`${key}.title`);
          return {
            element: s.element,
            popover: {
              title: hasKey ? t(`${key}.title`) : s.popover.title,
              description: hasKey
                ? t(`${key}.description`)
                : s.popover.description,
              side: s.popover.side,
              align: s.popover.align,
            },
          };
        }),
        onDestroyStarted: () => {
          driverInstance.destroy();
          markCompleted();
        },
      });

      driverRef.current = driverInstance;
      setActiveTour(tourId);
      setIsActive(true);
      driverInstance.drive();
    } catch (error) {
      startedRef.current = false;
      console.error(`Failed to start tour ${tourId}:`, error);
    }
  }, [
    config,
    isCompleted,
    activeTourId,
    user?.client?.role,
    tourId,
    setActiveTour,
    markCompleted,
    t,
  ]);

  const resetTour = useCallback(() => {
    if (storageKey) {
      tourStorage.remove(storageKey);
    }
  }, [storageKey]);

  // Auto-start logic with MutationObserver for waitForSelector
  useEffect(() => {
    if (!autoStart || isCompleted || !config || activeTourId) return;

    let scheduled = false;

    const attemptStart = () => {
      if (scheduled) return true;
      if (waitForSelector) {
        const el = document.querySelector(waitForSelector);
        if (el) {
          scheduled = true;
          setTimeout(startTour, delay);
          return true;
        }
        return false;
      }
      scheduled = true;
      setTimeout(startTour, delay);
      return true;
    };

    // Try immediately
    if (attemptStart()) return;

    // Fall back to MutationObserver
    const observer = new MutationObserver(() => {
      if (attemptStart()) {
        observer.disconnect();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    observerRef.current = observer;

    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [
    autoStart,
    isCompleted,
    config,
    activeTourId,
    waitForSelector,
    delay,
    startTour,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (driverRef.current) {
        driverRef.current.destroy();
        driverRef.current = null;
      }
      observerRef.current?.disconnect();
    };
  }, []);

  return { startTour, isCompleted, resetTour, isActive };
}
