const CACHE_VERSION = "pd-v0.0.2";
const PRE_CACHE = ["/offline", "/icons/icon-192x192.png"];
const SKIP_CACHE_PATTERNS = ["/auth/", "/payments/", "/stripe/", "/subscribe"];
const MAX_STATIC_CACHE_ITEMS = 80;
const MAX_API_CACHE_ITEMS = 30;

// Trim a cache to a max number of entries, evicting oldest first.
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxItems) return;

  const toDelete = keys.length - maxItems;
  for (let i = 0; i < toDelete; i++) {
    await cache.delete(keys[i]);
  }
}

// Safe cache put — silently handles QuotaExceededError
async function safeCachePut(cacheName, request, response, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    await trimCache(cacheName, maxItems);
  } catch {
    // Quota exceeded or other cache error — non-fatal
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRE_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_VERSION)
            .map((name) => caches.delete(name))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== location.origin) return;
  if (request.headers.get("accept")?.includes("text/event-stream")) return;

  // API requests — network first, cache fallback
  if (url.pathname.startsWith("/api/")) {
    const shouldSkipCache = SKIP_CACHE_PATTERNS.some((pattern) =>
      url.pathname.includes(pattern)
    );

    if (shouldSkipCache) return;

    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          safeCachePut(CACHE_VERSION, request, clone, MAX_API_CACHE_ITEMS);
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Static assets — cache first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(js|css|png|jpg|svg|woff2?)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;

        return fetch(request).then((response) => {
          const clone = response.clone();
          safeCachePut(CACHE_VERSION, request, clone, MAX_STATIC_CACHE_ITEMS);
          return response;
        });
      })
    );
    return;
  }

  // Navigation — network first, offline fallback
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/offline")));
    return;
  }
});
