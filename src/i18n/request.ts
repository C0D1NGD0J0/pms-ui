import merge from "lodash/merge";
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { DEFAULT_LOCALE, isValidLocale } from "./config";

// Locales that inherit from English and only override specific keys.
const ENGLISH_VARIANTS = new Set(["en-nig"]);

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const raw = cookieStore.get("NEXT_LOCALE")?.value;
  const locale = raw && isValidLocale(raw) ? raw : DEFAULT_LOCALE;

  let messages: Record<string, unknown>;

  if (ENGLISH_VARIANTS.has(locale)) {
    const base = (await import("../messages/en.json")).default;
    const overrides = (await import(`../messages/${locale}.json`)).default;
    messages = merge({}, base, overrides);
  } else {
    messages = (await import(`../messages/${locale}.json`)).default;
  }

  return { locale, messages };
});
