"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

type TransitionDir = "forward" | "back" | "fade";

interface ViewTransition {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function canTransition(): boolean {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !prefersReducedMotion()
  );
}

export function useViewTransitionRouter() {
  const router = useRouter();

  const push = useCallback(
    (url: string, dir: TransitionDir = "forward") => {
      if (!canTransition()) {
        router.push(url);
        return;
      }

      document.documentElement.dataset.vtDir = dir;
      const vt = (
        document as Document & {
          startViewTransition: (cb: () => void) => ViewTransition;
        }
      ).startViewTransition(() => {
        router.push(url);
      });
      vt.finished.finally(() => {
        delete document.documentElement.dataset.vtDir;
      });
    },
    [router]
  );

  const replace = useCallback(
    (url: string, dir: TransitionDir = "forward") => {
      if (!canTransition()) {
        router.replace(url);
        return;
      }

      document.documentElement.dataset.vtDir = dir;
      const vt = (
        document as Document & {
          startViewTransition: (cb: () => void) => ViewTransition;
        }
      ).startViewTransition(() => {
        router.replace(url);
      });
      vt.finished.finally(() => {
        delete document.documentElement.dataset.vtDir;
      });
    },
    [router]
  );

  const back = useCallback(() => {
    if (!canTransition()) {
      router.back();
      return;
    }

    document.documentElement.dataset.vtDir = "back";
    const vt = (
      document as Document & {
        startViewTransition: (cb: () => void) => ViewTransition;
      }
    ).startViewTransition(() => {
      router.back();
    });
    vt.finished.finally(() => {
      delete document.documentElement.dataset.vtDir;
    });
  }, [router]);

  return {
    push,
    replace,
    back,
    refresh: router.refresh,
    prefetch: router.prefetch,
    forward: router.forward,
  };
}
