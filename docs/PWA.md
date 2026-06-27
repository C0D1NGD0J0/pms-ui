# PropertyDesk — Progressive Web App (PWA)

**Status**: Planned (Phase 1)
**Date**: 2026-04-30
**Branch**: `task/pwa-setup` (to be created)

---

## Table of Contents

1. [What Is a PWA?](#what-is-a-pwa)
2. [Why PWA for PropertyDesk?](#why-pwa-for-propertydesk)
3. [How It Works — The Key Pieces](#how-it-works--the-key-pieces)
4. [Our Strategy: Tenant/Vendor Mobile, PM Desktop](#our-strategy-tenantvendor-mobile-pm-desktop)
5. [Current State of the Codebase](#current-state-of-the-codebase)
6. [Phase 1 — Installable PWA (MVP)](#phase-1--installable-pwa-mvp)
7. [Mobile App Shell (Implemented)](#mobile-app-shell-implemented)
8. [Phase 2 — Offline Support](#phase-2--offline-support)
9. [Phase 3 — Push Notifications](#phase-3--push-notifications)
10. [Phase 4 — Enhanced Mobile Features](#phase-4--enhanced-mobile-features)
11. [Testing and Verification](#testing-and-verification)
12. [Common Gotchas](#common-gotchas)
13. [Competitor Comparison](#competitor-comparison)
14. [References](#references)

---

## What Is a PWA?

A Progressive Web App is a regular website that can behave like a native app on a user's phone. It's **not** a separate app you build — it's your existing web app with a few additions that unlock native-like capabilities.

When a user "installs" a PWA:
- It gets an icon on their home screen (just like a native app)
- It opens fullscreen without browser chrome (no URL bar, no tabs)
- It can work offline (if you set that up)
- It can send push notifications (even when the app is closed)

### PWA vs Native App vs Regular Website

| Feature | Regular Website | PWA | Native App |
|---------|----------------|-----|------------|
| Home screen icon | No | Yes | Yes |
| Fullscreen (no browser UI) | No | Yes | Yes |
| Works offline | No | Can | Yes |
| Push notifications | No | Yes | Yes |
| Camera access | Limited | Yes | Yes |
| App store required | No | No | Yes |
| Install friction | None | Very low (1 tap) | High (download, permissions) |
| Update mechanism | Instant (refresh) | Instant | App store review (days) |
| Codebase | 1 | 1 (same website) | 2-3 (iOS + Android + web) |
| Cost to build | Low | Low (add to existing site) | High ($30k-80k+) |

### The Key Insight

A PWA is **not a separate thing you build**. It's your existing Next.js app + 3 additions:
1. A **manifest file** — tells the phone "this website can be installed as an app"
2. A **service worker** — a background JavaScript file that handles offline/notifications
3. **Meta tags** — tells iOS/Android how to display the app (status bar color, icon, etc.)

That's it. The same URL, the same code, the same server. Users who visit in a browser get a website. Users who install it get an app-like experience.

---

## Why PWA for PropertyDesk?

### The Market Gap (from competitor analysis)

- **TurboTenant**: Has a native mobile app, but no vendor management
- **RentRedi**: Excellent mobile app, but expensive
- **Avail**: Web only, no mobile app at all
- **Buildium**: Expensive ($200+/mo), weak tenant mobile experience
- **AppFolio**: Enterprise pricing, overkill for small landlords

**Our position**: Professional features (vendor management, multi-tenant RBAC) at an affordable price, with a mobile experience that tenants actually want to use.

### Why PWA Instead of Native Apps?

| Consideration | PWA | Native (iOS + Android) |
|--------------|-----|----------------------|
| Development time | ~1 week for Phase 1 | 3-6 months |
| Cost | Near zero (additions to existing app) | $30k-80k |
| Maintenance | 1 codebase (same Next.js app) | 3 codebases (web + iOS + Android) |
| Updates | Instant (deploy to web) | App store review (1-2 weeks) |
| App store fees | None | 30% cut on subscriptions |
| When to reconsider | After 500+ active tenants | If PWA limitations block growth |

**Decision**: Start with PWA. Validate product-market fit. Consider native apps later if traction demands it.

---

## How It Works — The Key Pieces

### 1. The Manifest

The manifest is a JSON file that tells the browser: "This website can be installed as an app." It contains the app name, icons, start URL, display mode, and colors.

Next.js has **built-in support** — you create `src/app/manifest.ts` and export a function. Next.js automatically serves it at `/manifest.webmanifest` and adds the `<link>` tag to `<head>`. No library needed.

### 2. The Service Worker

A service worker is a JavaScript file that the browser downloads and runs **in the background**, completely separate from your web page. Think of it as a proxy sitting between your app and the network.

**Lifecycle** (this is important to understand):
```
1. REGISTER — Your app tells the browser "here's my service worker file"
   navigator.serviceWorker.register("/sw.js")

2. INSTALL — Browser downloads sw.js, fires the 'install' event
   This is where you pre-cache static assets (HTML, CSS, icons)

3. ACTIVATE — New service worker takes over from old one, fires 'activate' event
   This is where you clean up old caches

4. RUNNING — Service worker sits idle until events fire:
   'fetch'             → intercept network requests (serve from cache or network)
   'push'              → receive a push notification from the server
   'notificationclick' → user tapped a notification
   'sync'              → retry failed network requests (background sync)
```

**Key concept**: The service worker is **not** part of your React component tree. It runs in a separate thread. It can't access the DOM. It communicates with your app through events and the `postMessage` API.

### 3. The Install Prompt

When a browser detects a valid manifest + service worker + HTTPS, it can prompt the user to install the app. But this works differently on each platform:

**Android Chrome**:
- Browser fires a `beforeinstallprompt` event on the `window` object
- You can capture this event with `event.preventDefault()` to prevent the default mini-infobar
- Store the event, then later call `event.prompt()` to show the native install dialog
- User taps "Install" → icon appears on home screen

**iOS Safari**:
- There is **no** `beforeinstallprompt` event — Apple doesn't support it
- Users must manually tap Share (the box-with-arrow icon) → "Add to Home Screen"
- Your app should detect iOS and show text instructions explaining the steps

**Desktop Chrome**:
- Same as Android — `beforeinstallprompt` fires
- Also shows an install icon in the address bar

### 4. Meta Tags

These go in your HTML `<head>` and tell mobile browsers how to handle the app:

```html
<!-- theme-color: Controls the color of the mobile status bar (the bar at the
     top showing time, battery, signal). When the PWA opens in standalone mode,
     this color is used. #153d4f is our brand primary (dark cyan). -->
<meta name="theme-color" content="#153d4f" />

<!-- apple-touch-icon: The icon iOS uses when the user adds to home screen.
     Must be 180x180. Without this, iOS takes a screenshot of the page instead. -->
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />

<!-- apple-mobile-web-app-capable: Tells iOS Safari "this website can run in
     standalone mode" (fullscreen, no browser chrome). Without this meta tag,
     even if the user adds it to their home screen, it opens in a normal Safari tab. -->
<meta name="apple-mobile-web-app-capable" content="yes" />

<!-- apple-mobile-web-app-status-bar-style: Controls the iOS status bar appearance.
     "default" = dark text on light background (matches our light theme).
     Other options: "black" (white text on black bar), "black-translucent" (content extends behind status bar). -->
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
```

---

## Our Strategy: Tenant/Vendor Mobile, PM Desktop

A PWA isn't a separate app — it's the **same** Next.js app with added capabilities. The key decision is **who** we optimize the mobile experience for:

| User Type | Primary Device | PWA Behavior |
|-----------|---------------|--------------|
| **Tenant** | Mobile phone | See install prompt, encouraged to add to home screen |
| **Vendor** | Mobile phone | See install prompt, same as tenant |
| **PM/Landlord** | Desktop browser | No install prompt, use in browser as normal |

**How this works technically**:
- The manifest and service worker apply to the entire app (all users)
- The `<InstallPrompt />` component is only rendered inside tenant and vendor portal layouts
- PMs never see the "Add to Home Screen" nudge
- If a PM wants to install it anyway, they can do so manually — it works fine, just not prompted

---

## Current State of the Codebase

### What Already Exists (good news)

| Feature | Status | Details |
|---------|--------|---------|
| Responsive CSS | Done | Breakpoints ($bp-xs through $bp-xl), @container queries, responsive mixins |
| Tenant portal | Done | Dashboard, payments (Stripe), service requests, lease viewing, profile, onboarding |
| Vendor portal | Done | Service requests, profile, team members, account |
| Auth guards | Done | `TenantPortalGuard`, `VendorPortalGuard` in portal layouts |
| Feature flags | Done | `tenantFeatures.onlinePayments`, `tenantFeatures.maintenanceRequests` |
| Real-time notifications | Done | SSE (Server-Sent Events) via Zustand store — works when app is open |
| File uploads | Done | Service requests accept JPEG, PNG, WebP, HEIC (up to 5 images) |
| Brand theming | Done | CSS custom properties, per-tenant brand config via `/brands/{cuid}.json` |
| Storage utility | Done | `StorageManager` class with localStorage/sessionStorage + TTL support |
| Logo | Done | `public/assets/imgs/logo.png` (800x800) — source for PWA icons |

### What's Missing (what we're building)

| Feature | Status | Phase |
|---------|--------|-------|
| Web app manifest | Missing | **Phase 1** |
| PWA icons (192, 512, maskable) | Missing | **Phase 1** |
| Service worker | Missing | **Phase 1** |
| PWA meta tags | Missing | **Phase 1** |
| Install prompt component | Missing | **Phase 1** |
| Security headers for SW | Missing | **Phase 1** |
| Offline fallback page | Missing | **Phase 2** |
| API caching strategies | Missing | **Phase 2** |
| Offline indicator | Missing | **Phase 2** |
| Push notifications | Missing | **Phase 3** |
| Camera capture for service requests | Missing | **Phase 4** |
| Offline mutation queue | Missing | **Phase 4** |

---

## Phase 1 — Installable PWA (MVP)

Phase 1 makes the app **installable**. That's the foundation — once installed, tenants get a home screen icon that opens PropertyDesk fullscreen like a native app. No new npm dependencies needed.

### Step 1: Generate PWA Icons

**Source**: `public/assets/imgs/logo.png` (800x800)

Create `public/icons/` with these files:

| File | Size | Purpose |
|------|------|---------|
| `icon-192x192.png` | 192x192 | Required minimum for Android install prompt |
| `icon-512x512.png` | 512x512 | Splash screen background on Android |
| `icon-maskable-192x192.png` | 192x192 | Android adaptive icon — has 10% padding so logo isn't clipped |
| `icon-maskable-512x512.png` | 512x512 | Android adaptive icon large variant |
| `apple-touch-icon.png` | 180x180 | iOS home screen icon |

**What are maskable icons?** Android devices crop app icons into different shapes (circles on Pixel, squircles on Samsung, rounded squares on others). A "maskable" icon has extra padding around the logo so that no matter how the OS crops it, the logo stays visible. Regular icons are displayed as-is — if the OS tries to crop them, parts of the logo might get cut off.

Generate using `sharp` CLI or [realfavicongenerator.net](https://realfavicongenerator.net/).

---

### Step 2: Create the Manifest

**Create**: `src/app/manifest.ts`

```typescript
import type { MetadataRoute } from "next";

/**
 * Web App Manifest — tells browsers this website can be installed as an app.
 *
 * Next.js automatically:
 *   1. Serves this at /manifest.webmanifest
 *   2. Adds <link rel="manifest" href="/manifest.webmanifest"> to <head>
 *
 * No library needed — this is a built-in Next.js App Router feature.
 * Docs: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // "name" shows in the install dialog and app switcher.
    name: "PropertyDesk",

    // "short_name" shows under the home screen icon. Keep it under 12 characters
    // or it gets truncated with "..." on most devices.
    short_name: "PropertyDesk",

    description: "Property management for landlords, tenants, and vendors",

    // "start_url" is what opens when the user taps the home screen icon.
    // We use "/" because our auth flow already redirects users to their
    // correct portal (tenant dashboard, vendor dashboard, or PM dashboard).
    // Hardcoding "/tenants/[cuid]/[uid]/dashboard" would:
    //   - Break for vendors (they go to a different route)
    //   - Embed user-specific IDs in a static file
    //   - Fail if the user's session expired (needs to hit auth first)
    start_url: "/",

    // "standalone" means the app opens fullscreen with no browser chrome
    // (no URL bar, no tabs, no back/forward buttons). This is what makes
    // it feel like a native app. Other options:
    //   - "browser" = normal browser tab (defeats the purpose)
    //   - "minimal-ui" = small browser toolbar (good middle ground)
    //   - "fullscreen" = truly fullscreen, no status bar (for games)
    display: "standalone",

    // "theme_color" controls the mobile status bar color when the app is open.
    // #153d4f is our brand primary color (hsl(194, 66%, 24%) converted to hex).
    // This is a static value — it can't change per-tenant at runtime.
    // Our CSS brand system handles per-tenant color theming separately.
    theme_color: "#153d4f",

    // "background_color" is shown on the splash screen while the app loads.
    // #f5f5f5 matches our $background-color variable (light gray).
    background_color: "#f5f5f5",

    // Icons array — browsers pick the best size for each context.
    // "purpose: maskable" tells Android this icon has safe-zone padding
    // and can be cropped into any shape without cutting off the logo.
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
```

---

### Step 3: Add PWA Meta Tags to Root Layout

**Modify**: `src/app/layout.tsx`

Add these lines inside the existing `<head>` tag, after the current meta tags:

```tsx
<head>
  {/* ... existing meta tags (charset, viewport, description, keywords) ... */}

  {/* PWA Meta Tags
      Note: We do NOT need <link rel="manifest"> here — Next.js auto-generates
      it from our manifest.ts file. These tags handle iOS-specific behavior
      that the manifest doesn't cover. */}

  {/* theme-color: Sets the mobile status bar color. Matches our manifest
      theme_color so the experience is consistent. */}
  <meta name="theme-color" content="#153d4f" />

  {/* apple-touch-icon: The icon iOS uses when user taps "Add to Home Screen".
      Without this, iOS screenshots the current page and uses that as the icon.
      Must be 180x180 PNG. */}
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />

  {/* apple-mobile-web-app-capable: Tells Safari "yes, this site supports
      standalone mode." Without this, tapping the home screen icon opens
      Safari with full browser chrome instead of standalone. */}
  <meta name="apple-mobile-web-app-capable" content="yes" />

  {/* apple-mobile-web-app-status-bar-style: Controls the iOS status bar.
      "default" = dark text on light background (our app has a light theme).
      "black-translucent" = content extends behind status bar (for immersive UIs). */}
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />

  {/* ... existing boxicons stylesheet link ... */}
</head>
```

---

### Step 4: Create the Service Worker

**Create**: `public/sw.js`

This is a plain JavaScript file — not TypeScript, no build step. It lives in `public/` so the browser can fetch it directly at `/sw.js`.

For Phase 1, the service worker is minimal. It just has push notification handlers (scaffolding for Phase 3) and a notification click handler. We don't add caching strategies until Phase 2.

```javascript
/**
 * PropertyDesk Service Worker
 *
 * A service worker runs in the background, separate from web pages.
 * It can intercept network requests, receive push notifications, and
 * run background tasks — even when the app/browser tab is closed.
 *
 * IMPORTANT: This file runs in a different context than your React app.
 * - "self" refers to the ServiceWorkerGlobalScope (not window)
 * - You can't access the DOM, localStorage, or React state
 * - You communicate with the page via postMessage() or events
 *
 * Phase 1: Push notification handlers (scaffolding for Phase 3)
 * Phase 2: Will add caching strategies (fetch event interception)
 * Phase 3: Will be triggered by backend web-push notifications
 */

// ──────────────────────────────────────────────────
// PUSH EVENT
// ──────────────────────────────────────────────────
// Fired when the server sends a push notification via the Web Push API.
// This runs even if the user has closed all tabs of your site.
//
// In Phase 1, this handler exists as scaffolding — it won't fire until
// Phase 3 when we set up VAPID keys and the backend push service.
//
// The event.data contains whatever JSON the server sent via web-push.
// We display it as a native OS notification.
self.addEventListener("push", function (event) {
  if (event.data) {
    const data = event.data.json();

    const options = {
      // The notification body text (shown below the title)
      body: data.body,

      // The large icon shown in the notification (usually the app logo)
      icon: data.icon || "/icons/icon-192x192.png",

      // The small badge icon shown in the status bar on Android
      // (monochrome, typically a simplified version of your logo)
      badge: "/icons/icon-192x192.png",

      // Vibration pattern in milliseconds: [vibrate, pause, vibrate]
      // Only works on Android — iOS ignores this
      vibrate: [100, 50, 100],

      // Custom data attached to the notification — we use it in the
      // 'notificationclick' handler to know where to navigate
      data: {
        url: data.url || "/",
      },

      // "tag" groups notifications — if two notifications have the same tag,
      // the new one replaces the old one instead of stacking.
      // Useful for "payment reminder" type notifications where you only
      // want the latest one visible.
      tag: data.tag || undefined,
    };

    // event.waitUntil() tells the browser "don't kill the service worker
    // until this promise resolves." Without it, the browser might terminate
    // the SW before the notification is shown.
    event.waitUntil(self.registration.showNotification(data.title, options));
  }
});

// ──────────────────────────────────────────────────
// NOTIFICATION CLICK
// ──────────────────────────────────────────────────
// Fired when the user taps/clicks a notification shown by this service worker.
// We close the notification and open the relevant page in the app.
self.addEventListener("notificationclick", function (event) {
  // Close the notification popup
  event.notification.close();

  // Open the URL stored in the notification's data.
  // If the app is already open in a tab, this opens a new tab.
  // A more advanced version could find an existing tab and focus it instead.
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
```

---

### Step 5: Add Security Headers

**Modify**: `next.config.ts`

Add a `headers()` function to the Next.js config. These headers serve two purposes:
1. Global security headers (best practice for any web app)
2. Service-worker-specific headers (critical for PWA correctness)

```typescript
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // ... existing patterns unchanged ...
    ],
  },

  /**
   * Security and caching headers for PWA.
   *
   * Two groups:
   * 1. Global headers (all routes) — standard security best practices
   * 2. Service worker headers (/sw.js) — ensures browser always gets the
   *    latest SW and doesn't cache a stale version
   */
  async headers() {
    return [
      // ── Global security headers ──
      // Applied to every route in the app
      {
        source: "/(.*)",
        headers: [
          // Prevents the browser from guessing (sniffing) the MIME type of
          // a response. Without this, a browser might interpret a text file
          // as JavaScript and execute it — a common XSS vector.
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },

          // Prevents your site from being embedded in an <iframe> on another
          // site. This blocks "clickjacking" attacks where an attacker overlays
          // an invisible iframe of your site over a fake button.
          {
            key: "X-Frame-Options",
            value: "DENY",
          },

          // Controls how much URL information is sent in the Referer header
          // when navigating to another site. "strict-origin-when-cross-origin"
          // sends the full URL for same-origin requests but only the origin
          // (e.g., "https://propertydesk.com") for cross-origin requests.
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },

      // ── Service worker headers ──
      // Only applied to /sw.js requests
      {
        source: "/sw.js",
        headers: [
          // Ensures the browser interprets sw.js as JavaScript.
          // Without this, some servers might serve it as text/plain,
          // and the browser would refuse to register it as a service worker.
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },

          // CRITICAL: Prevents the browser from caching the service worker file.
          // If the browser caches sw.js, users would keep running old code even
          // after you deploy updates. The browser re-checks sw.js on every page load
          // — this header ensures it always gets the fresh version.
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },

          // Locks down what the service worker can do — it can only load scripts
          // from the same origin. This prevents a compromised SW from fetching
          // and executing malicious scripts from external domains.
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};

// ... rest of the file (Sentry config) unchanged ...
```

---

### Step 6: Create the usePWA Hook

**Create**: `src/hooks/usePWA.ts`

This hook manages all PWA-related state and exposes it to components.

```typescript
"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/**
 * The BeforeInstallPromptEvent is a browser event that fires when Chrome/Edge/Samsung
 * determines the site meets PWA installability criteria. It's not in the standard
 * TypeScript DOM types because Safari doesn't support it, so we define it ourselves.
 *
 * This event gives us two things:
 *   1. The ability to prevent the browser's default "mini-infobar" install prompt
 *   2. A .prompt() method we can call later to show the native install dialog on our terms
 */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface UsePWAReturn {
  /** True if the app is running in standalone mode (installed to home screen) */
  isInstalled: boolean;
  /** True if the device has network connectivity */
  isOnline: boolean;
  /** True if running on iOS (need manual install instructions) */
  isIOS: boolean;
  /** True if the browser supports installation and the prompt event has fired */
  canInstall: boolean;
  /** Call this to show the native "Add to Home Screen" dialog (Android/Chrome only) */
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

/**
 * usePWA — Central hook for all PWA functionality.
 *
 * Handles three responsibilities:
 *   1. Registers the service worker (/sw.js) on mount
 *   2. Tracks device/browser state (online, installed, iOS)
 *   3. Captures the beforeinstallprompt event for custom install UI
 *
 * Usage:
 *   const { isInstalled, isIOS, canInstall, promptInstall } = usePWA();
 *
 * Note: Service worker registration is skipped in development mode
 * to avoid caching issues during hot-reload.
 */
export function usePWA(): UsePWAReturn {
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isIOS, setIsIOS] = useState(false);
  const [canInstall, setCanInstall] = useState(false);

  // Store the install prompt event in a ref (not state) because:
  //   - We don't want a re-render when it arrives
  //   - The event object must be the exact same reference when we call .prompt()
  //   - It's consumed once (after prompt(), it can't be reused)
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // ── 1. Check if already installed ──
    // When a PWA is opened from the home screen, it runs in "standalone" display mode.
    // This CSS media query lets us detect that. If true, the user already installed it
    // and we don't need to show the install prompt.
    const isStandalone = window.matchMedia(
      "(display-mode: standalone)"
    ).matches;
    setIsInstalled(isStandalone);

    // ── 2. Detect iOS ──
    // iOS Safari doesn't fire the beforeinstallprompt event, so we can't show a
    // native install dialog. Instead, we detect iOS and show manual instructions:
    // "Tap Share → Add to Home Screen"
    //
    // We check for iPad/iPhone/iPod in the user agent. The MSStream check excludes
    // Internet Explorer (which used to spoof the iOS user agent for some reason).
    const isIOSDevice =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    // ── 3. Track online/offline status ──
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // ── 4. Capture the install prompt event ──
    // Chrome/Edge fire this event when the site meets installability criteria:
    //   - Valid manifest with name, icons, start_url, display
    //   - Registered service worker
    //   - Served over HTTPS
    //   - User has engaged with the site (not on first page load)
    //
    // We call preventDefault() to suppress the browser's default mini-infobar,
    // then store the event so we can trigger it later with our own UI.
    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      installPromptRef.current = e as BeforeInstallPromptEvent;
      setCanInstall(true);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);

    // ── 5. Register the service worker ──
    // Only in production — in development, a service worker would cache
    // hot-reloaded files and cause stale code issues.
    //
    // updateViaCache: "none" tells the browser to always fetch sw.js from the
    // network (never use HTTP cache). Combined with our Cache-Control headers
    // on /sw.js, this ensures we always get the latest service worker.
    if (
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker
        .register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        })
        .catch((error) => {
          console.error("Service worker registration failed:", error);
        });
    }

    // ── Cleanup ──
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
    };
  }, []);

  // ── Install prompt trigger ──
  // Call this from your install button's onClick handler.
  // It shows the native browser install dialog.
  //
  // Returns "accepted" if the user installed, "dismissed" if they declined,
  // or "unavailable" if the prompt event never fired (iOS, already installed, etc.)
  const promptInstall = useCallback(async () => {
    const promptEvent = installPromptRef.current;
    if (!promptEvent) {
      return "unavailable" as const;
    }

    // .prompt() shows the native install dialog.
    // This can only be called ONCE per event — after this, the event is consumed.
    const result = await promptEvent.prompt();

    // Clear the ref since the event can't be reused
    installPromptRef.current = null;
    setCanInstall(false);

    return result.outcome;
  }, []);

  return { isInstalled, isOnline, isIOS, canInstall, promptInstall };
}
```

---

### Step 7: Create the Install Prompt Component

**Create**: `src/components/PWA/InstallPrompt.tsx`

This component is the UI that tenants and vendors see, prompting them to install the app. It uses the `usePWA` hook from Step 6.

```tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "antd";

import { usePWA } from "@hooks/usePWA";
import storage from "@utils/storage";

/**
 * InstallPrompt — Shows a banner encouraging tenants/vendors to install the PWA.
 *
 * This component is rendered ONLY in tenant and vendor portal layouts
 * (not PM layouts) because tenants and vendors are our primary mobile users.
 *
 * Behavior by platform:
 *   - Android/Chrome: Shows "Install PropertyDesk" button that triggers native dialog
 *   - iOS Safari: Shows instructions for manual "Add to Home Screen" flow
 *   - Already installed: Renders nothing (user already has the app)
 *   - Dismissed: Renders nothing for 30 days (stored in localStorage)
 *   - Desktop: Renders nothing (install prompt targets mobile users only)
 *
 * Storage key: "pwa-install-dismissed"
 *   Uses our existing StorageManager (src/utils/storage.ts) with a 30-day TTL
 *   so we don't nag users who already declined.
 */

// 30 days in milliseconds — how long to remember a dismissal
const DISMISS_TTL = 30 * 24 * 60 * 60 * 1000;

// Storage key for the dismissal flag
const DISMISS_KEY = "pwa-install-dismissed";

export function InstallPrompt() {
  const { isInstalled, isIOS, canInstall, promptInstall } = usePWA();
  const [isDismissed, setIsDismissed] = useState(true); // Start hidden, show after check
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check if user previously dismissed the prompt (within TTL)
    const wasDismissed = storage.get<boolean>(DISMISS_KEY, "local");
    setIsDismissed(!!wasDismissed);

    // Only show on mobile-sized screens (matches our $bp-sm breakpoint: 768px)
    // We check screen width rather than user agent because tablets should
    // also get the prompt, and UA sniffing is unreliable.
    setIsMobile(window.innerWidth <= 768);
  }, []);

  // ── Don't render if: ──
  // Already installed (standalone mode) — user already has the app
  if (isInstalled) return null;
  // User dismissed within the last 30 days
  if (isDismissed) return null;
  // Desktop browser — we only target mobile users for install
  if (!isMobile) return null;
  // Can't install AND not iOS — nothing useful to show
  // (canInstall is false when beforeinstallprompt hasn't fired yet)
  if (!canInstall && !isIOS) return null;

  // ── Handle dismiss ──
  // Store the dismissal with a 30-day TTL so we don't ask again soon
  const handleDismiss = () => {
    storage.set(DISMISS_KEY, true, { type: "local", ttl: DISMISS_TTL });
    setIsDismissed(true);
  };

  // ── Handle install (Android/Chrome) ──
  // Triggers the native browser install dialog via the captured
  // beforeinstallprompt event. If the user accepts, the app gets
  // added to their home screen and future visits open in standalone mode.
  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      // User installed — no need to show prompt again
      handleDismiss();
    }
    // If "dismissed", we keep showing the prompt (they might change their mind)
    // If "unavailable", something went wrong — we hide to avoid confusion
    if (outcome === "unavailable") {
      handleDismiss();
    }
  };

  return (
    <div className="pwa-install-prompt">
      <div className="pwa-install-prompt__content">
        <div className="pwa-install-prompt__text">
          <strong>Install PropertyDesk</strong>
          {isIOS ? (
            // ── iOS instructions ──
            // iOS Safari doesn't support beforeinstallprompt, so we can't
            // trigger a native dialog. Instead, we show manual instructions.
            <p>
              Tap the share button{" "}
              <span role="img" aria-label="share icon">
                &#x2398;
              </span>{" "}
              then &quot;Add to Home Screen&quot; for faster access.
            </p>
          ) : (
            // ── Android/Chrome prompt ──
            <p>Add to your home screen for faster access.</p>
          )}
        </div>

        <div className="pwa-install-prompt__actions">
          {/* Only show the install button on platforms that support it
              (Android/Chrome). On iOS, the user must use the share menu. */}
          {canInstall && (
            <Button type="primary" size="small" onClick={handleInstall}>
              Install
            </Button>
          )}
          <Button size="small" onClick={handleDismiss}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}
```

**SCSS** — Add to a new file `src/sass/components/_pwa-install-prompt.scss` and import it in `_index.scss`:

```scss
@use "../abstract/index" as *;

// ──────────────────────────────────────────────────
// PWA Install Prompt
// ──────────────────────────────────────────────────
// Fixed-bottom banner that slides up on mobile, prompting
// tenant/vendor users to install the app to their home screen.
//
// Only rendered inside tenant/vendor portal layouts.
// Uses our existing SCSS color system (themeColor + hslaGen).

.pwa-install-prompt {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: $space-md $space-lg;
  background: themeColor("primary");
  color: themeColor("white");
  box-shadow: 0 -2px 10px hslaGen($black-color, 0.15);

  // Slide up animation when the banner appears
  animation: pwa-slide-up 0.3s ease-out;

  &__content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    max-width: 600px;
    margin: 0 auto;
  }

  &__text {
    flex: 1;

    strong {
      display: block;
      font-size: $fs-md;
      margin-bottom: $space-xs;
    }

    p {
      margin: 0;
      font-size: $fs-sm;
      opacity: 0.9;
    }
  }

  &__actions {
    display: flex;
    gap: $space-sm;
    flex-shrink: 0;
  }
}

@keyframes pwa-slide-up {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
```

---

### Step 8: Add InstallPrompt to Portal Layouts

**Modify**: `src/app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/layout.tsx`

```tsx
"use client";

import React from "react";
import { use } from "react";
import { TenantPortalGuard } from "@hooks/permissionHOCs";
import { InstallPrompt } from "@components/PWA/InstallPrompt";

interface TenantPortalLayoutProps {
  children: React.ReactNode;
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantPortalLayout({
  children,
  params,
}: TenantPortalLayoutProps) {
  const { cuid, uid } = use(params);
  return (
    <TenantPortalGuard cuid={cuid} uid={uid}>
      {children}
      {/* InstallPrompt is placed INSIDE the guard so it only renders
          after auth is confirmed. It handles its own visibility logic
          (platform detection, dismissal state, standalone check). */}
      <InstallPrompt />
    </TenantPortalGuard>
  );
}
```

**Modify**: `src/app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/layout.tsx`

Same pattern — add `<InstallPrompt />` inside the `VendorPortalGuard`.

---

## Mobile App Shell (Implemented)

**Status**: Implemented
**Branch**: `task/pwa-mobile-shell`

The mobile app shell provides a native-app-like chrome for portal users (tenants and vendors) on mobile devices. Instead of the full desktop layout (navbar + sidebar + footer), mobile portal users see a simplified top bar with a fixed bottom tab bar — similar to native iOS/Android apps.

### Detection

The `useShellMode` hook (`src/hooks/useShellMode.ts`) determines which shell to render. A device is considered mobile when `navigator.maxTouchPoints > 0 && window.innerWidth <= 1024`. The hook returns `isAppShell: true` when:
- The user is a portal user (tenant or vendor), AND
- The device is mobile-sized with touch support

Staff and property managers always get the standard web shell regardless of device.

Users can toggle between app and web view manually. The preference is saved per-user in localStorage and persists across sessions.

### Layout Fork

`src/app/(protectedRoutes)/layout.tsx` checks `isAppShell` and renders one of two layouts:

| Shell | Structure |
|-------|-----------|
| **App shell** | `AppShellTopBar` → main content → `BottomTabNav` (no sidebar, no footer) |
| **Web shell** | `Navbar` → `Sidebar` + main content → `Footer` (unchanged) |

### Components

| Component | File | Purpose |
|-----------|------|---------|
| `AppShellTopBar` | `src/components/Layouts/AppShellTopBar/index.tsx` | Simplified top bar with company logo, notification bell, and user avatar |
| `BottomTabNav` | `src/components/Layouts/BottomTabNav/index.tsx` | Fixed bottom tab bar with 4 primary navigation tabs + "More" overflow button |
| `BottomSheet` | `src/components/Layouts/BottomSheet/index.tsx` | Slide-up panel triggered by the "More" tab for secondary navigation items |
| `NotificationBell` | `src/components/Layouts/Navbar/NotificationBell.tsx` | Extracted from the main Navbar so both shells can reuse it |

### Bottom Tab Configuration

**Tenant tabs**:

| Tab | Destination |
|-----|-------------|
| Dashboard | Tenant dashboard |
| Leases | Lease list |
| Service Requests | Service request list |
| Payments | Payment history |
| More | Guest Passes, Profile, Switch to Web View, Logout |

**Vendor tabs**:

| Tab | Destination |
|-----|-------------|
| Dashboard | Vendor dashboard |
| Jobs | Assigned jobs |
| Messages | Message center |
| Earnings | Earnings overview |
| More | Service Requests, Team, Account, Profile, Switch to Web View, Logout |

### Responsive Improvements

- Root font scaling: `62.5%` base, reduced to `56.25%` at 768px and `50%` at 480px
- Accordion sidebar hidden at 1024px and below; sections render as expandable panels
- Page headers, cards, panels, tables, buttons, and forms adapted for mobile viewports
- Service request detail page: main content renders first on mobile, sidebar below

### SCSS Files

| File | Purpose |
|------|---------|
| `src/sass/layouts/_app-shell.scss` | App shell layout structure and top bar styles |
| `src/sass/components/_bottom-tab-nav.scss` | Bottom tab bar positioning, active states, icons |
| `src/sass/components/_bottom-sheet.scss` | Slide-up panel animation, backdrop, menu items |
| `src/sass/components/_app-shell-topbar.scss` | Top bar spacing, logo sizing, action buttons |

---

## Phase 2 — Offline Support

Phase 2 adds caching so the app works when the network is unavailable. This is where we update `public/sw.js` with `fetch` event interception and caching strategies.

### Step 1: Offline Fallback Page

**Create**: `src/app/offline/page.tsx`

A static page shown when the user is offline and no cached version of the requested page exists.

```tsx
/**
 * Offline Fallback Page
 *
 * Shown by the service worker when:
 *   1. The user's device has no network connection
 *   2. The requested page isn't in the service worker cache
 *
 * This page itself is pre-cached during the SW install event,
 * so it's always available even without network.
 *
 * No navigation is shown because nav components require auth state
 * (user data from the API), which isn't available offline.
 */
export default function OfflinePage() {
  return (
    <div className="offline-page">
      <div className="offline-page__content">
        <img
          src="/icons/icon-192x192.png"
          alt="PropertyDesk"
          width={96}
          height={96}
        />
        <h1>You&apos;re offline</h1>
        <p>Check your internet connection and try again.</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    </div>
  );
}
```

### Step 2: Update Service Worker with Caching

**Modify**: `public/sw.js`

Add `install`, `activate`, and `fetch` event handlers. This is where caching strategies live.

```javascript
/**
 * PropertyDesk Service Worker — Phase 2 (Offline Support)
 *
 * Caching strategies explained:
 *
 * 1. CACHE FIRST (static assets)
 *    Check the cache first. If found, return cached version immediately.
 *    If not found, fetch from network, cache the response, then return it.
 *    Best for: JS/CSS bundles, images, fonts — things that rarely change.
 *
 * 2. NETWORK FIRST (API data)
 *    Try the network first. If it succeeds, cache the response and return it.
 *    If the network fails (offline), fall back to the cached version.
 *    Best for: API responses where freshness matters but offline fallback is useful.
 *
 * 3. STALE WHILE REVALIDATE (semi-static data)
 *    Return cached version immediately (fast), then fetch from network in the
 *    background and update the cache. Next request gets the updated version.
 *    Best for: Data that changes occasionally but doesn't need to be real-time.
 *
 * 4. NETWORK ONLY (real-time streams)
 *    Always go to the network, never cache. If offline, the request fails.
 *    Best for: SSE streams, auth endpoints, payment processing.
 */

// Cache version — bump this when you want to invalidate all caches.
// On activate, old caches with different version names are deleted.
var CACHE_VERSION = "v1";

// Cache names — separate caches for different content types so we can
// manage their lifecycles independently.
var STATIC_CACHE = "static-" + CACHE_VERSION;     // JS, CSS, images
var DATA_CACHE = "data-" + CACHE_VERSION;          // API responses
var OFFLINE_CACHE = "offline-" + CACHE_VERSION;    // Offline fallback page

// URLs to pre-cache during the install event.
// These are always available, even on first offline visit.
var PRECACHE_URLS = [
  "/offline",                        // Offline fallback page
  "/icons/icon-192x192.png",        // App icon (used in notifications too)
];

// ──────────────────────────────────────────────────
// INSTALL EVENT
// ──────────────────────────────────────────────────
// Fired when the browser downloads and installs sw.js for the first time
// (or when sw.js has changed and a new version is being installed).
//
// This is where we pre-cache critical assets that should be available offline
// immediately. skipWaiting() tells the browser to activate this SW right away
// instead of waiting for all tabs to close.
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then(function (cache) {
        return cache.addAll(PRECACHE_URLS);
      })
      .then(function () {
        // Activate immediately instead of waiting for existing tabs to close.
        // Without this, a new SW version would wait until the user closes ALL
        // tabs of your site before activating.
        return self.skipWaiting();
      })
  );
});

// ──────────────────────────────────────────────────
// ACTIVATE EVENT
// ──────────────────────────────────────────────────
// Fired when the new service worker takes over from the old one.
// This is where we clean up old caches from previous versions.
//
// clients.claim() makes the new SW control all open tabs immediately,
// instead of only controlling tabs opened after activation.
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (cacheNames) {
        return Promise.all(
          cacheNames
            .filter(function (name) {
              // Delete caches that don't match the current version.
              // This prevents stale assets from piling up over time.
              return (
                name !== STATIC_CACHE &&
                name !== DATA_CACHE &&
                name !== OFFLINE_CACHE
              );
            })
            .map(function (name) {
              return caches.delete(name);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

// ──────────────────────────────────────────────────
// FETCH EVENT
// ──────────────────────────────────────────────────
// Fired for EVERY network request made by pages this SW controls.
// This is the heart of offline support — we intercept requests and decide
// whether to serve from cache or network.
self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  // Only handle GET requests — POST/PUT/DELETE should always go to network.
  // Caching mutations would cause data inconsistency.
  if (request.method !== "GET") return;

  // Skip cross-origin requests (CDNs, analytics, external APIs).
  // We only cache resources from our own domain.
  if (url.origin !== self.location.origin) return;

  // ── Strategy: Network Only (real-time / auth) ──
  // SSE notification streams and auth endpoints must never be cached.
  // Serving a cached auth response could bypass login or return stale tokens.
  if (
    url.pathname.includes("/notifications") ||
    url.pathname.includes("/sse") ||
    url.pathname.includes("/auth") ||
    url.pathname.includes("/payments")
  ) {
    return; // Let the browser handle normally (no interception)
  }

  // ── Strategy: Network First (API responses) ──
  // For API calls, try the network first (data should be fresh).
  // If offline, fall back to the last cached response.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          // Clone the response because a response body can only be consumed once.
          // We need one copy for the cache and one to return to the page.
          var responseClone = response.clone();
          caches.open(DATA_CACHE).then(function (cache) {
            cache.put(request, responseClone);
          });
          return response;
        })
        .catch(function () {
          // Network failed (offline) — try to return cached version
          return caches.match(request);
        })
    );
    return;
  }

  // ── Strategy: Cache First (static assets) ──
  // For Next.js static assets (_next/static/), check cache first.
  // These files have content hashes in their filenames, so they're immutable —
  // a cached version is always correct.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          var responseClone = response.clone();
          caches.open(STATIC_CACHE).then(function (cache) {
            cache.put(request, responseClone);
          });
          return response;
        });
      })
    );
    return;
  }

  // ── Strategy: Network First with Offline Fallback (pages) ──
  // For HTML page navigations, try network first.
  // If offline, try cache. If nothing cached, show the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(function () {
        return caches.match(request).then(function (cached) {
          // Return cached page if available, otherwise show offline page
          return cached || caches.match("/offline");
        });
      })
    );
    return;
  }
});

// ──────────────────────────────────────────────────
// PUSH EVENT (from Phase 1 — unchanged)
// ──────────────────────────────────────────────────
self.addEventListener("push", function (event) {
  if (event.data) {
    var data = event.data.json();
    var options = {
      body: data.body,
      icon: data.icon || "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      vibrate: [100, 50, 100],
      data: { url: data.url || "/" },
      tag: data.tag || undefined,
    };
    event.waitUntil(self.registration.showNotification(data.title, options));
  }
});

// ──────────────────────────────────────────────────
// NOTIFICATION CLICK (from Phase 1 — unchanged)
// ──────────────────────────────────────────────────
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
```

### Step 3: Offline Indicator Component

**Create**: `src/components/PWA/OfflineIndicator.tsx`

```tsx
"use client";

import { usePWA } from "@hooks/usePWA";

/**
 * OfflineIndicator — Shows a small banner when the device loses connectivity.
 *
 * Rendered inside tenant/vendor portal layouts.
 * Automatically appears/disappears as connectivity changes
 * (the usePWA hook tracks navigator.onLine + online/offline events).
 */
export function OfflineIndicator() {
  const { isOnline } = usePWA();

  // Don't render anything when online (most of the time)
  if (isOnline) return null;

  return (
    <div className="pwa-offline-indicator">
      <i className="bx bx-wifi-off" />
      <span>You&apos;re offline — some features may be unavailable</span>
    </div>
  );
}
```

---

## Phase 3 — Push Notifications

Push notifications let you reach tenants even when they've closed the app. This requires changes on both the backend (pms-api) and frontend.

**How Web Push works (the full flow)**:
```
1. Frontend: Request notification permission from user
   Notification.requestPermission() → "granted" | "denied" | "default"

2. Frontend: Subscribe to push via the service worker
   registration.pushManager.subscribe({ applicationServerKey: VAPID_PUBLIC_KEY })
   → Returns a PushSubscription object with an endpoint URL and encryption keys

3. Frontend: Send the subscription to your backend
   POST /api/v1/push/subscribe { endpoint, keys: { p256dh, auth } }

4. Backend: Store the subscription in the database
   Save endpoint + keys associated with the user ID

5. Backend: When something happens (rent due, maintenance update)...
   Use the web-push library to send a push to the stored endpoint
   webpush.sendNotification(subscription, JSON.stringify({ title, body, url }))

6. Service Worker: Receives the push event (even if app is closed!)
   self.addEventListener("push", ...) → Shows a native OS notification

7. User: Taps the notification
   self.addEventListener("notificationclick", ...) → Opens the app at the relevant URL
```

### Step 1: Backend — Push Subscription Model (pms-api)

**Create**: `pms-api/app/models/pushSubscription.model.ts`

```typescript
/**
 * PushSubscription Model
 *
 * Stores Web Push API subscriptions so the server can send push
 * notifications to specific users' devices.
 *
 * Each device/browser gets its own subscription. A single user
 * can have multiple subscriptions (phone + tablet + desktop).
 *
 * The "endpoint" is a URL provided by the browser's push service
 * (e.g., https://fcm.googleapis.com/fcm/send/xxx for Chrome).
 * The "keys" are encryption keys — push messages are end-to-end
 * encrypted between your server and the user's browser.
 */
import mongoose, { Schema, Document } from "mongoose";

export interface IPushSubscription extends Document {
  userId: mongoose.Types.ObjectId;
  cuid: string;
  endpoint: string;       // Push service URL (provided by browser)
  keys: {
    p256dh: string;       // Public key for message encryption
    auth: string;         // Auth secret for message encryption
  };
  userAgent: string;      // For debugging — which browser/device
  createdAt: Date;
}

const pushSubscriptionSchema = new Schema<IPushSubscription>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cuid: {
      type: String,
      required: true,
      index: true,
    },
    // The endpoint URL is unique per device/browser — if the same browser
    // re-subscribes, we should update the existing record, not create a duplicate
    endpoint: {
      type: String,
      required: true,
      unique: true,
    },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model<IPushSubscription>(
  "PushSubscription",
  pushSubscriptionSchema
);
```

### Step 2: Backend — API Routes

**Create**: `pms-api/app/routes/push.routes.ts`

```typescript
/**
 * Push Notification Routes
 *
 * POST   /api/v1/push/:cuid/subscribe     — Save a push subscription
 * DELETE /api/v1/push/:cuid/unsubscribe   — Remove a push subscription
 *
 * Both routes require authentication (the user must be logged in).
 * The subscription is tied to the authenticated user's ID.
 */
import { Router } from "express";
import { pushController } from "../controllers/push.controller";
import { isAuthenticated } from "../shared/middlewares/auth";

const router = Router();

// Save a new push subscription for the authenticated user.
// The frontend calls this after successfully subscribing via PushManager.
router.post(
  "/:cuid/subscribe",
  isAuthenticated,
  pushController.subscribe
);

// Remove a push subscription (user disabled notifications or unsubscribed).
// Deletes by endpoint URL since that's unique per device/browser.
router.delete(
  "/:cuid/unsubscribe",
  isAuthenticated,
  pushController.unsubscribe
);

export default router;
```

### Step 3: Backend — Generate VAPID Keys

```bash
# VAPID (Voluntary Application Server Identification) keys are a key pair
# that identifies YOUR server to the browser's push service.
#
# The public key is embedded in your frontend code — it tells the browser
# "this push subscription is for this server."
#
# The private key stays on your server — it signs push messages so the
# push service knows they're legitimate.
#
# Run this ONCE, then add the output to your .env file:
npx web-push generate-vapid-keys
```

Add to `.env`:
```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_public_key_here   # Goes to frontend
VAPID_PRIVATE_KEY=your_private_key_here              # Stays on backend only
```

### Step 4: Frontend — Push Subscription Service

**Create**: `src/services/push/index.ts`

```typescript
/**
 * Push Notification Service
 *
 * Handles subscribing/unsubscribing to Web Push notifications.
 *
 * Flow:
 *   1. Check if push is supported in this browser
 *   2. Request notification permission from the user
 *   3. Get the active service worker registration
 *   4. Subscribe via PushManager with our VAPID public key
 *   5. Send the subscription to our backend for storage
 *
 * The VAPID public key must be converted from a base64 string to a
 * Uint8Array because the PushManager API expects raw bytes, not strings.
 */
import { apiClient } from "@services/api"; // your existing axios instance

/**
 * Convert a base64-encoded VAPID public key to a Uint8Array.
 *
 * The Web Push API's subscribe() method requires applicationServerKey
 * as a Uint8Array, but VAPID keys are typically stored as base64 strings.
 * This function handles the conversion.
 *
 * Why base64url? VAPID keys use URL-safe base64 (- instead of +, _ instead of /).
 * We need to convert back to standard base64 before decoding.
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  // Add padding — base64 strings must be a multiple of 4 characters
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  // Convert URL-safe base64 to standard base64
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  // Decode base64 to binary string
  const rawData = window.atob(base64);

  // Convert binary string to Uint8Array
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Subscribe the current browser to push notifications.
 *
 * @param cuid - The client/company ID (for multi-tenant isolation)
 * @returns The PushSubscription object, or null if subscription failed
 */
export async function subscribeToPush(
  cuid: string
): Promise<PushSubscription | null> {
  // ── Guard: Check browser support ──
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("Push notifications are not supported in this browser");
    return null;
  }

  // ── Step 1: Request permission ──
  // This shows the browser's native "Allow notifications?" dialog.
  // The user can choose: "Allow", "Block", or dismiss (which counts as "default").
  // If they previously blocked, this immediately returns "denied" without showing a dialog.
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.warn("Notification permission denied");
    return null;
  }

  // ── Step 2: Get the service worker registration ──
  // .ready resolves when the SW is installed and active (not just registered).
  // The PushManager lives on the SW registration, not on the window.
  const registration = await navigator.serviceWorker.ready;

  // ── Step 3: Subscribe via PushManager ──
  // This tells the browser's push service: "Create a subscription for this
  // user on this device, associated with this server's VAPID key."
  //
  // userVisibleOnly: true — required by Chrome. Means every push MUST show
  // a visible notification (no silent pushes). This is a browser policy to
  // prevent abuse.
  //
  // applicationServerKey — our VAPID public key, identifies our server to
  // the push service. The push service uses this to verify that push messages
  // claiming to be from us actually are.
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
    ),
  });

  // ── Step 4: Send subscription to our backend ──
  // The subscription contains:
  //   - endpoint: A unique URL for this device (e.g., https://fcm.googleapis.com/...)
  //   - keys.p256dh: Public encryption key
  //   - keys.auth: Authentication secret
  //
  // We serialize it to JSON because the PushSubscription object has
  // a custom toJSON() method that extracts the fields we need.
  await apiClient.post(`/push/${cuid}/subscribe`, {
    subscription: subscription.toJSON(),
    userAgent: navigator.userAgent,
  });

  return subscription;
}

/**
 * Unsubscribe from push notifications.
 *
 * Removes the subscription both locally (browser) and remotely (our backend).
 */
export async function unsubscribeFromPush(cuid: string): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();

  if (subscription) {
    // Unsubscribe locally — tells the browser's push service to stop
    // routing push messages to this device
    await subscription.unsubscribe();

    // Remove from our backend database
    await apiClient.delete(`/push/${cuid}/unsubscribe`, {
      data: { endpoint: subscription.endpoint },
    });
  }
}

/**
 * Check if the user is currently subscribed to push notifications.
 */
export async function isPushSubscribed(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return subscription !== null;
}
```

### Step 5: Frontend — Push Opt-In Component

**Create**: `src/components/PWA/PushOptIn.tsx`

```tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "antd";

import storage from "@utils/storage";
import { subscribeToPush, isPushSubscribed } from "@services/push";

/**
 * PushOptIn — Prompts the user to enable push notifications.
 *
 * Shown in tenant/vendor portal layouts AFTER the user has logged in
 * and used the app at least once. We don't ask on first visit because:
 *   1. Users don't yet understand what the app does
 *   2. Notification permission prompts on first visit have low acceptance rates
 *   3. We want them to see value before asking for permissions
 *
 * The component checks localStorage for a "seen" flag. On first render
 * with no flag, it sets a "seen" timestamp. On second render (next visit),
 * if > 24 hours have passed, it shows the opt-in prompt.
 */

const SEEN_KEY = "pwa-push-first-seen";
const DISMISSED_KEY = "pwa-push-dismissed";
const DISMISS_TTL = 90 * 24 * 60 * 60 * 1000; // 90 days
const MIN_WAIT = 24 * 60 * 60 * 1000; // 24 hours before showing

interface PushOptInProps {
  cuid: string;
}

export function PushOptIn({ cuid }: PushOptInProps) {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Don't show if browser doesn't support push
    if (!("PushManager" in window)) return;

    // Don't show if already subscribed
    isPushSubscribed().then((subscribed) => {
      if (subscribed) return;

      // Don't show if previously dismissed (within TTL)
      const wasDismissed = storage.get<boolean>(DISMISSED_KEY, "local");
      if (wasDismissed) return;

      // Track first seen — don't show on the very first visit
      const firstSeen = storage.get<number>(SEEN_KEY, "local");
      if (!firstSeen) {
        // First time seeing this component — record the timestamp
        // and don't show yet. We'll show next time if enough time has passed.
        storage.set(SEEN_KEY, Date.now(), "local");
        return;
      }

      // Show only if the user has been using the app for > 24 hours
      if (Date.now() - firstSeen > MIN_WAIT) {
        setShow(true);
      }
    });
  }, []);

  if (!show) return null;

  const handleEnable = async () => {
    setLoading(true);
    const subscription = await subscribeToPush(cuid);
    setLoading(false);

    if (subscription) {
      setShow(false); // Success — hide the prompt
    }
    // If null, the user denied the browser permission dialog.
    // We hide our prompt too — they can re-enable via browser settings.
    setShow(false);
  };

  const handleDismiss = () => {
    storage.set(DISMISSED_KEY, true, { type: "local", ttl: DISMISS_TTL });
    setShow(false);
  };

  return (
    <div className="pwa-push-optin">
      <div className="pwa-push-optin__content">
        <i className="bx bx-bell" />
        <div className="pwa-push-optin__text">
          <strong>Stay updated</strong>
          <p>Get notified about rent due dates, maintenance updates, and more.</p>
        </div>
        <div className="pwa-push-optin__actions">
          <Button
            type="primary"
            size="small"
            onClick={handleEnable}
            loading={loading}
          >
            Enable
          </Button>
          <Button size="small" onClick={handleDismiss}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}
```

---

## Phase 4 — Enhanced Mobile Features

### Step 1: Camera Capture for Service Requests

**Modify**: `src/components/FormElements/FileInput.tsx`

Add the `capture` attribute to the file input. This tells mobile browsers to open the camera directly instead of showing a file picker.

```tsx
interface FileInputProps {
  accept?: string;
  // ... existing props ...

  /**
   * When true, adds the HTML `capture="environment"` attribute to the file input.
   * On mobile devices, this opens the rear camera directly instead of showing
   * the file picker dialog. On desktop browsers, this attribute is ignored.
   *
   * "environment" = rear camera (for photographing things in front of you)
   * "user" = front camera (for selfies)
   *
   * Use this for maintenance/service request photo uploads where tenants
   * are photographing an issue (leaky faucet, broken window, etc.)
   *
   * Do NOT use for document uploads (lease PDFs, ID photos) — those should
   * go through the normal file picker.
   */
  enableCamera?: boolean;
}

// In the JSX:
<input
  ref={fileInputRef}
  type="file"
  accept={accept}
  // "environment" opens the rear camera on mobile. On desktop, this
  // attribute is ignored and the normal file picker opens.
  {...(enableCamera && { capture: "environment" })}
  onChange={handleFileChange}
/>
```

Then pass `enableCamera={true}` from:
- `src/app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/new/view/index.tsx`
- `src/app/(protectedRoutes)/service_requests/[cuid]/new/view/index.tsx`

### Step 2: Offline Mutation Queue (stretch goal)

**Create**: `src/utils/offlineQueue.ts`

An IndexedDB-backed queue for offline form submissions. Only for service request creation — payment operations must never be queued offline.

```typescript
/**
 * Offline Mutation Queue
 *
 * When a tenant submits a service request while offline (e.g., they're
 * at the property with no cell signal), this queue:
 *   1. Saves the request to IndexedDB (persists across page reloads)
 *   2. Listens for the "online" event
 *   3. Replays saved requests in order when connectivity returns
 *   4. Shows a toast notification for each replayed/failed request
 *
 * SCOPE: Only service request creation (POST /api/.../service-requests)
 * NOT for payments — financial operations require real-time confirmation.
 *
 * IndexedDB is used instead of localStorage because:
 *   - It can store large binary data (photos attached to requests)
 *   - It has no size limit (localStorage caps at ~5MB)
 *   - It supports structured data (no JSON.stringify needed)
 */

interface QueuedMutation {
  id: string;                     // UUID for tracking
  url: string;                    // API endpoint
  method: "POST" | "PATCH";
  body: Record<string, unknown>;  // Request payload
  timestamp: number;              // When it was queued
  retries: number;                // How many times we've tried to replay
}

const DB_NAME = "pms-offline-queue";
const STORE_NAME = "mutations";
const DB_VERSION = 1;

/**
 * Open (or create) the IndexedDB database.
 *
 * IndexedDB is async and event-based (not Promise-based natively),
 * so we wrap it in a Promise for cleaner usage.
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // Called when the database is created for the first time,
    // or when DB_VERSION is bumped. This is where you define
    // the schema (object stores = tables).
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Add a failed mutation to the offline queue.
 * Call this when a POST/PATCH request fails due to network error.
 */
export async function queueMutation(
  url: string,
  method: "POST" | "PATCH",
  body: Record<string, unknown>
): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);

  const mutation: QueuedMutation = {
    id: crypto.randomUUID(),
    url,
    method,
    body,
    timestamp: Date.now(),
    retries: 0,
  };

  store.add(mutation);
}

/**
 * Replay all queued mutations (called when connectivity returns).
 * Processes mutations in FIFO order (oldest first).
 * Returns an array of results (success/failure for each).
 */
export async function replayQueue(): Promise<
  Array<{ id: string; success: boolean; error?: string }>
> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);

  // Get all queued mutations
  const mutations: QueuedMutation[] = await new Promise((resolve) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
  });

  // Sort by timestamp (oldest first — maintain submission order)
  mutations.sort((a, b) => a.timestamp - b.timestamp);

  const results = [];

  for (const mutation of mutations) {
    try {
      // Replay the request
      const response = await fetch(mutation.url, {
        method: mutation.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mutation.body),
      });

      if (response.ok) {
        // Success — remove from queue
        const deleteTx = db.transaction(STORE_NAME, "readwrite");
        deleteTx.objectStore(STORE_NAME).delete(mutation.id);
        results.push({ id: mutation.id, success: true });
      } else {
        // Server error — increment retry count
        results.push({
          id: mutation.id,
          success: false,
          error: `Server returned ${response.status}`,
        });
      }
    } catch {
      // Network error — still offline, stop processing
      results.push({
        id: mutation.id,
        success: false,
        error: "Still offline",
      });
      break; // No point trying remaining items if we're still offline
    }
  }

  return results;
}

/**
 * Set up the automatic replay listener.
 * Call this once during app initialization.
 * When the browser fires the "online" event, all queued mutations are replayed.
 */
export function setupOfflineQueueListener(
  onResult?: (results: Array<{ id: string; success: boolean; error?: string }>) => void
): () => void {
  const handler = async () => {
    const results = await replayQueue();
    if (results.length > 0 && onResult) {
      onResult(results);
    }
  };

  window.addEventListener("online", handler);

  // Return cleanup function (for React useEffect)
  return () => window.removeEventListener("online", handler);
}
```

---

## Testing and Verification

### Local Testing

PWA features require a **production build** (service workers don't run in dev mode):

```bash
npm run build && npm start
```

For push notification testing, you need HTTPS locally:
```bash
npx next dev --experimental-https
```

### Checklist

| # | Check | How |
|---|-------|-----|
| 1 | Manifest loads | DevTools → Application → Manifest → shows "PropertyDesk" + icons |
| 2 | Service worker registered | DevTools → Application → Service Workers → `sw.js` active |
| 3 | Lighthouse PWA | Lighthouse tab → PWA category → all installability checks pass |
| 4 | Android install prompt | Android Chrome → tenant portal → banner appears at bottom |
| 5 | iOS install instructions | iOS Safari → tenant portal → instructions banner appears |
| 6 | PM routes clean | PM dashboard → NO install prompt appears |
| 7 | Dismissal persists | Dismiss prompt → refresh → still hidden |
| 8 | SW headers correct | Network tab → click `sw.js` → Cache-Control: no-cache |
| 9 | Offline fallback (Phase 2) | DevTools → Network → Offline → navigate → shows offline page |
| 10 | Push notification (Phase 3) | Enable push → trigger from backend → notification appears |
| 11 | Build clean | `npm run build` completes with no errors |

### Device Testing Matrix

| Device | What to Test |
|--------|-------------|
| Android Chrome | Install prompt, home screen icon, standalone mode, push |
| iOS Safari 16.4+ | Share → Add to Home Screen, standalone mode, push (installed only) |
| Desktop Chrome | Install option in address bar, service worker, push |
| Desktop Firefox | Service worker registration, offline fallback |

---

## Common Gotchas

### HTTPS Required
Service workers only work over HTTPS (or `localhost` for dev). Production deployments on Vercel/Railway are HTTPS by default. For local testing with push, use `next dev --experimental-https`.

### iOS Limitations
- No `beforeinstallprompt` event — users must manually tap Share → Add to Home Screen
- Push notifications only work on iOS 16.4+ AND only when the PWA is installed to the home screen (not in Safari)
- No background sync on iOS
- Service worker cache is more aggressively evicted on iOS (after ~7 days of inactivity)

### Service Worker Updates
- Browsers check for a new `sw.js` on every navigation (page load)
- If the file has changed (even 1 byte), the browser installs the new version
- The new SW waits until all tabs are closed before activating (unless you call `skipWaiting()`)
- Our `Cache-Control: no-cache` header ensures the browser never serves a stale `sw.js` from HTTP cache

### Manifest Colors Are Static
- `theme_color` (#153d4f) and `background_color` (#f5f5f5) are baked into the manifest
- They can't change per-tenant at runtime (manifest is a static file)
- Our CSS brand system handles per-tenant visual theming independently

### beforeinstallprompt Timing
- Chrome fires `beforeinstallprompt` when it determines the site meets installability criteria
- Requirements: valid manifest, registered service worker, HTTPS, user engagement
- You must call `event.preventDefault()` to suppress the default mini-infobar
- The event can only be used once — after calling `event.prompt()`, it's consumed
- If the user dismisses, a new `beforeinstallprompt` fires on the next qualifying visit

### React Query and Service Worker Cache Are Independent
- React Query caches API responses in memory (lost on page refresh)
- The service worker caches API responses in the Cache API (persists across page loads)
- They don't conflict — React Query's `fetch()` calls pass through the service worker transparently
- When offline, the SW returns cached responses, and React Query treats them as fresh data

---

## Competitor Comparison

| Feature | PropertyDesk (PWA) | TurboTenant | RentRedi | Buildium |
|---------|-------------------|-------------|----------|----------|
| Mobile install | Home screen icon | App Store | App Store | Web only |
| Codebase count | 1 | 3 (web+iOS+Android) | 3 | 1 (web) |
| Update speed | Instant | Days (app review) | Days | Instant |
| Offline support | Phase 2 | Yes | Yes | No |
| Push notifications | Phase 3 | Yes | Yes | Email only |
| Vendor management | Yes | No | No | Yes |
| Target price | $15-25/mo | Free (tenant fees) | $9-19/mo | $200+/mo |

### When to Consider Native Apps
Per the market analysis, consider native iOS/Android apps after:
- 500+ active tenants using the PWA
- Strong product-market fit validated
- Revenue to fund native development ($30k-80k)
- User feedback indicating native-specific features are needed (e.g., NFC, advanced biometrics)

---

## References

- [Next.js PWA Guide](https://nextjs.org/docs/app/guides/progressive-web-apps) — official docs, our primary reference
- [Next.js Manifest API](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest) — `manifest.ts` file convention
- [MDN: Progressive Web Apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) — comprehensive PWA reference
- [MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API) — service worker lifecycle and events
- [MDN: Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) — push notification reference
- [MDN: beforeinstallprompt](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event) — install prompt event
- [MDN: Cache API](https://developer.mozilla.org/en-US/docs/Web/API/Cache) — how service worker caching works
- [MDN: IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) — client-side database for offline queue
- [web.dev: What makes a good PWA?](https://web.dev/pwa-checklist/) — Google's PWA checklist
- [What PWA Can Do Today](https://whatpwacando.today/) — live demos of PWA capabilities
- [Serwist](https://github.com/serwist/serwist) — alternative to manual Workbox for advanced offline (if needed later)
- `/docs/market-analysis/tenant-experience-analysis.md` — the market analysis that drove this decision
