"use client";

import { LOCALE_COOKIE, type Locale } from "@i18n/config";

export function useChangeLocale() {
  const changeLocale = (locale: Locale) => {
    const currentLocale = getLocaleCookie();
    document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${60 * 60 * 24 * 365}`;

    // Root layout caches server components — router.refresh() won't reload
    // the NextIntlClientProvider with new messages. A hard reload is needed
    // when the locale actually changes.
    if (locale !== currentLocale) {
      window.location.reload();
    }
  };

  return { changeLocale };
}

export function getLocaleCookie(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : "en";
}

export function setLocaleCookie(locale: Locale) {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${60 * 60 * 24 * 365}`;
}
