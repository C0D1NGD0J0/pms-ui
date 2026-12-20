"use client";

import { useAuth } from "@store/auth.store";
import { useCallback, useEffect, useState } from "react";
import { notificationService } from "@services/notification";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

// VAPID public keys are base64url without padding; the browser wants the raw bytes
export function vapidKeyToBytes(base64UrlKey: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64UrlKey.length % 4)) % 4);
  const base64 = (base64UrlKey + padding).replace(/-/g, "+").replace(/_/g, "/");
  const binary = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function usePushNotifications() {
  const { client } = useAuth();
  const cuid = client?.cuid;

  const [isSubscribed, setIsSubscribed] = useState(false);

  const isSupported =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window;

  useEffect(() => {
    if (!isSupported) return;
    navigator.serviceWorker.ready.then((reg) => {
      reg.pushManager.getSubscription().then((sub) => setIsSubscribed(!!sub));
    });
  }, [isSupported]);

  const subscribe = useCallback(async () => {
    if (!cuid || !isSupported) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return;

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyToBytes(VAPID_PUBLIC_KEY),
      });

      await notificationService.subscribePush(cuid, sub.toJSON());
      setIsSubscribed(true);
    } catch (err) {
      console.error("[Push] Subscribe failed:", err);
    }
  }, [cuid, isSupported]);

  const unsubscribe = useCallback(async () => {
    if (!cuid) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await notificationService.unsubscribePush(cuid, sub.endpoint);
        await sub.unsubscribe();
      }
      setIsSubscribed(false);
    } catch (err) {
      console.error("[Push] Unsubscribe failed:", err);
    }
  }, [cuid]);

  return { isSupported, isSubscribed, subscribe, unsubscribe };
}
