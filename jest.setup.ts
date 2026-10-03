import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// Mock next-intl for all tests — useTranslations returns a function that
// resolves the key (with namespace prefix stripped) so assertions can match
// against the translation key or the English default.
jest.mock("next-intl", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const messages = require("./src/i18n/messages/en.json");

  function resolve(obj: Record<string, unknown>, path: string): string {
    const parts = path.split(".");
    let current: unknown = obj;
    for (const part of parts) {
      if (current && typeof current === "object" && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return path;
      }
    }
    return typeof current === "string" ? current : path;
  }

  // Minimal ICU plural support, e.g. "{days, plural, one {# day} other {# days}}"
  // (exact "=N" matches, then "one" for 1, else "other"; "#" is the number).
  function formatPlurals(value: string, params: Record<string, unknown>) {
    return value.replace(
      /\{(\w+), plural,((?:[^{}]|\{[^{}]*\})*)\}/g,
      (match, name: string, body: string) => {
        if (!(name in params)) return match;
        const count = Number(params[name]);
        const options: Record<string, string> = {};
        for (const [, selector, text] of body.matchAll(
          /\s*(=\d+|zero|one|two|few|many|other)\s*\{([^{}]*)\}/g
        )) {
          options[selector] = text;
        }
        const chosen =
          options[`=${count}`] ??
          (count === 1 ? options.one : undefined) ??
          options.other ??
          match;
        return chosen.replace(/#/g, String(count));
      }
    );
  }

  return {
    useTranslations: (namespace?: string) => {
      const t = (key: string, params?: Record<string, unknown>) => {
        const fullKey = namespace ? `${namespace}.${key}` : key;
        let value = resolve(messages, fullKey);
        if (params) {
          value = formatPlurals(value, params);
          Object.entries(params).forEach(([k, v]) => {
            value = value.replace(`{${k}}`, String(v));
          });
        }
        return value;
      };
      t.has = (key: string) => {
        const fullKey = namespace ? `${namespace}.${key}` : key;
        return resolve(messages, fullKey) !== fullKey;
      };
      return t;
    },
    useLocale: () => "en",
    useMessages: () => messages,
    NextIntlClientProvider: ({ children }: { children: React.ReactNode }) =>
      children,
  };
});
global.TextEncoder = TextEncoder as any;
global.TextDecoder = TextDecoder as any;

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

window.HTMLElement.prototype.scrollIntoView = jest.fn();

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// MSW setup temporarily disabled due to Jest ESM module resolution issues
// TODO: Re-enable once MSW v2 + Jest configuration is resolved
// See: https://github.com/mswjs/msw/issues/1267

// Suppress console.error in tests to prevent test failures from expected errors
const originalError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalError;
});
