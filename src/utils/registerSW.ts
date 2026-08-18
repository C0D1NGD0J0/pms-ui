function isMobileOrTablet(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && /Macintosh/i.test(navigator.userAgent))
  );
}

export async function clearSWCaches(): Promise<void> {
  if (typeof window === "undefined" || typeof caches === "undefined") return;

  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
}

export async function registerServiceWorker(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  if (!isMobileOrTablet()) return;

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

    console.log("[SW] Registered:", registration.scope);
  } catch (error) {
    console.error("[SW] Registration failed:", error);
  }

  // Expose debug helpers on window for production troubleshooting.
  // Usage: window.__swDebug(3) to enable info-level logging
  //        window.__swCacheInfo() to inspect cache contents
  (window as any).__swDebug = (level: number = 3) => {
    navigator.serviceWorker.controller?.postMessage({
      type: "SET_LOG_LEVEL",
      payload: level,
    });
    console.log(
      `[SW] Debug level set to ${level} (0=silent, 1=error, 2=warn, 3=info)`
    );
  };

  (window as any).__swCacheInfo = (): Promise<unknown> => {
    return new Promise((resolve) => {
      const handler = (event: MessageEvent) => {
        if (event.data?.type === "CACHE_INFO") {
          navigator.serviceWorker.removeEventListener("message", handler);
          console.table(event.data.payload.caches);
          resolve(event.data.payload);
        }
      };
      navigator.serviceWorker.addEventListener("message", handler);
      navigator.serviceWorker.controller?.postMessage({
        type: "GET_CACHE_INFO",
      });
    });
  };
}
