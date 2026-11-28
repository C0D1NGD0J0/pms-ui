// ─── Cache Config ────────────────────────────────────────────────────────────
// __SW_VERSION__ is replaced at build time by scripts/stamp-sw.sh with the git
// commit hash, so every deploy automatically busts the old cache.
const CACHE_VERSION = "__SW_VERSION__";
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const API_CACHE = `api-${CACHE_VERSION}`;

const PRE_CACHE = ["/offline.html", "/icons/icon-192x192.png"];
const MAX_STATIC_CACHE_ITEMS = 80;
const MAX_API_CACHE_ITEMS = 30;

// Only cache these API paths — everything else passes through uncached.
const API_CACHE_ALLOW = [
  "/api/v1/auth/",
  "/api/v1/properties/",
  "/api/v1/leases/",
  "/api/v1/maintenance_requests/",
  "/api/v1/metrics/",
  "/api/v1/vendors/",
];

// ─── Debug Logging ───────────────────────────────────────────────────────────
// 0=silent, 1=error, 2=warn, 3=info — toggle via postMessage
let logLevel = 0;
function swLog(level, msg, data) {
  if (level > logLevel) return;
  const fn = level === 1 ? "error" : level === 2 ? "warn" : "log";
  console[fn]("[SW]", msg, data || "");
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxItems) return;
  const toDelete = keys.length - maxItems;
  for (let i = 0; i < toDelete; i++) {
    await cache.delete(keys[i]);
  }
}

function isDevEnvironment(url) {
  return (
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.port !== ""
  );
}

async function cachePut(cacheName, request, response, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    await trimCache(cacheName, maxItems);
    swLog(3, "cached", request.url);
  } catch (err) {
    swLog(2, "cache put failed", { url: request.url, error: err.message });
  }
}

async function getCacheInfo() {
  const cacheNames = await caches.keys();
  const result = { version: CACHE_VERSION, caches: {} };
  for (const name of cacheNames) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    result.caches[name] = { count: keys.length, urls: keys.map((k) => k.url) };
  }
  return result;
}

// ─── Install ─────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  swLog(3, "installing", CACHE_VERSION);
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRE_CACHE))
      .then(() => self.skipWaiting())
  );
});

// ─── Activate ────────────────────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  swLog(3, "activating", CACHE_VERSION);
  const keep = new Set([STATIC_CACHE, API_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((n) => !keep.has(n)).map((n) => caches.delete(n))
        )
      )
  );
  self.clients.claim();
});

// ─── Message (debug) ─────────────────────────────────────────────────────────
self.addEventListener("message", (event) => {
  const { type, payload } = event.data || {};
  if (type === "SET_LOG_LEVEL") {
    logLevel = payload;
    swLog(3, "log level set to " + payload);
  }
  if (type === "GET_CACHE_INFO") {
    getCacheInfo().then((info) => {
      event.source.postMessage({ type: "CACHE_INFO", payload: info });
    });
  }
});

// ─── Fetch ───────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== location.origin) return;
  if (request.headers.get("accept")?.includes("text/event-stream")) return;

  // Let connectivity checks from offline.html hit the real network
  if (url.searchParams.has("_sw_check")) return;

  // Never cache in development — stale chunks cause ChunkLoadError
  if (isDevEnvironment(url)) return;

  // ── API: network-first, allowlist only ──────────────────────────────────
  if (url.pathname.startsWith("/api/")) {
    const isAllowed = API_CACHE_ALLOW.some((p) => url.pathname.includes(p));
    if (!isAllowed) return;

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            cachePut(API_CACHE, request, response.clone(), MAX_API_CACHE_ITEMS);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) {
            swLog(3, "serving cached (offline)", request.url);
            return cached;
          }
          return new Response(JSON.stringify({ error: "offline" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          });
        })
    );
    return;
  }

  // ── Static assets: stale-while-revalidate ───────────────────────────────
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(js|css|png|jpg|svg|woff2?)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) {
              cachePut(
                STATIC_CACHE,
                request,
                response.clone(),
                MAX_STATIC_CACHE_ITEMS
              );
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // ── Navigation: network-first, offline fallback ─────────────────────────
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline.html"))
    );
    return;
  }
});

// ─── Push Notifications ──────────────────────────────────────────────────────

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "PropertyDesk", body: "You have a new notification" };
  }

  const options = {
    body: payload.body || "",
    icon: payload.icon || "/icons/icon-192x192.png",
    badge: payload.badge || "/icons/icon-192x192.png",
    data: payload.data || { url: "/" },
    vibrate: [100, 50, 100],
    tag: payload.tag || "pd-notification",
    renotify: true,
  };

  event.waitUntil(
    self.registration.showNotification(payload.title || "PropertyDesk", options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            client.focus();
            client.postMessage({ type: "NOTIFICATION_CLICK", url: targetUrl });
            return;
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
