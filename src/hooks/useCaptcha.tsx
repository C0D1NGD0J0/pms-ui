"use client";

import { useCallback, useEffect, useState, useRef } from "react";

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    }
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptLoading: Promise<void> | null = null;

const loadTurnstileScript = () => {
  if (window.turnstile) return Promise.resolve();
  if (!scriptLoading) {
    scriptLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      const fail = () => {
        // Cleared so the next form that mounts tries again
        scriptLoading = null;
        script.remove();
        reject(new Error("Captcha script failed to load"));
      };
      script.onload = () => (window.turnstile ? resolve() : fail());
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return scriptLoading;
};

/**
 * Cloudflare Turnstile for public forms (signup, forgot password, resend activation).
 * Most people never see a challenge. Without NEXT_PUBLIC_TURNSTILE_SITE_KEY it renders nothing
 * and the form is never blocked, matching the API, which skips the check without its secret.
 * Tokens are single-use, so call `resetCaptcha` after every submit.
 */
export function useCaptcha() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  // State rather than a ref, so a widget inside a panel that opens later still renders
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | undefined>();

  useEffect(() => {
    if (!siteKey || !container) return;
    let cancelled = false;

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !window.turnstile) return;
        widgetIdRef.current = window.turnstile.render(container, {
          sitekey: siteKey,
          callback: setCaptchaToken,
          "expired-callback": () => setCaptchaToken(undefined),
          "error-callback": () => setCaptchaToken(undefined),
        });
      })
      .catch(() => {
        // The API lets requests through when Cloudflare is unreachable, so the form still works
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = null;
      setCaptchaToken(undefined);
    };
  }, [siteKey, container]);

  const resetCaptcha = useCallback(() => {
    setCaptchaToken(undefined);
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
  }, []);

  return {
    captchaToken,
    resetCaptcha,
    // False until the check has passed; disable submit on it so bots can't skip the token
    isCaptchaReady: !siteKey || !!captchaToken,
    captchaWidget: siteKey ? (
      <div ref={setContainer} className="captcha" />
    ) : null,
  };
}
