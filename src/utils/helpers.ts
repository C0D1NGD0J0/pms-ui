import _ from "lodash";
import axios, { AxiosError } from "axios";
import { SALES_EMAIL } from "@utils/constants";
import Country from "country-state-city/lib/cjs/country";
import {
  NestedQueryParams,
  IErrorReturnData,
  ParsedError,
} from "@interfaces/index";

/** Extract human-readable message from API error, with fallback */
export const getApiErrorMessage = (
  error: any,
  fallback = "An unexpected error occurred"
): string => {
  const data = error?.response?.data;
  return data?.message || error?.message || fallback;
};

/** Machine-readable error `code` on an API error response body, if any */
export const getApiErrorCode = (error: unknown): string | undefined => {
  const code = (error as { response?: { data?: { code?: unknown } } })?.response
    ?.data?.code;
  return typeof code === "string" && code ? code : undefined;
};

/**
 * Extracts field-level validation errors from an API error response.
 * Returns a human-readable array like ["Address is required", "Year built must be a number"].
 */
export const getApiValidationErrors = (error: any): string[] | null => {
  const data = error?.response?.data;

  // Format 1: Zod — { errors: [{ path, message }] }
  const errors = data?.errors;
  if (Array.isArray(errors) && errors.length > 0) {
    return errors.map((e: { path?: string; message?: string }) => {
      const field = e.path ? humanizeFieldPath(e.path) : "";
      const msg = e.message || "Invalid value";
      return field ? `${field}: ${msg}` : msg;
    });
  }

  // Format 2: Service validation — { errorInfo: { field: [messages] } }
  const errorInfo = data?.errorInfo;
  if (errorInfo && typeof errorInfo === "object") {
    const result: string[] = [];
    for (const [field, messages] of Object.entries(errorInfo)) {
      const label = humanizeFieldPath(field);
      if (Array.isArray(messages)) {
        messages.forEach((msg: string) => result.push(`${label}: ${msg}`));
      }
    }
    return result.length > 0 ? result : null;
  }

  return null;
};

/** Converts "fullAddress" / "specifications" to "Full address" / "Specifications" */
const humanizeFieldPath = (path: string): string => {
  // Take the last segment for nested paths like "address.fullAddress"
  const leaf = path.includes(".") ? path.split(".").pop()! : path;
  return leaf
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
};

/** Validates a Mantine form and shows notification on error. Returns true if valid. */
export const validateForm = (
  form: { validate: () => { hasErrors: boolean } },
  openNotification: (type: "error", title: string, msg: string) => void,
  errorTitle = "Validation Error",
  errorMessage = "Please fill in all required fields correctly."
): boolean => {
  const { hasErrors } = form.validate();
  if (hasErrors) {
    openNotification("error", errorTitle, errorMessage);
    return false;
  }
  return true;
};

/** Converts SNAKE_CASE or snake_case to Title Case ("pending_review" → "Pending Review") */
export const humanize = (str: string): string =>
  str
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const stripHtml = (html: string): string =>
  html.replace(/<[^>]*>/g, "").trim();

export const validatePhoneNumber = (phoneNumber: string): boolean => {
  const phoneRegex =
    /^\+([1-9]\d{0,2})[ .-]?(?:\(([0-9]{1,4})\)|([0-9]{1,4}))[ .-]?([0-9]{1,4})(?:[ .-]?([0-9]{1,4}))*$/;
  const isValidFormat = phoneRegex.test(phoneNumber);

  if (!isValidFormat) return false;

  const digitCount = phoneNumber.replace(/\D/g, "").length;
  return digitCount >= 7 && digitCount <= 15;
};

export const objectToFormData = (
  obj: any,
  formData = new FormData(),
  parentKey = ""
): FormData => {
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key];
      const formKey = parentKey ? `${parentKey}[${key}]` : key;

      if (Array.isArray(value)) {
        formData.append(formKey, JSON.stringify(value));
      } else if (
        value !== null &&
        typeof value === "object" &&
        !(value instanceof File)
      ) {
        objectToFormData(value, formData, formKey);
      } else {
        const formValue = typeof value === "boolean" ? value.toString() : value;
        formData.append(formKey, formValue);
      }
    }
  }
  return formData;
};

export const throttle = <T extends unknown[]>(
  func: (...args: T) => void,
  limit: number
) => {
  let inThrottle = false;
  let lastArgs: T | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function throttled(this: ThisParameterType<typeof func>, ...args: T) {
    lastArgs = args;

    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;

      timeoutId = setTimeout(() => {
        inThrottle = false;

        if (lastArgs) {
          Function.prototype.apply.call(func, this, lastArgs);
          lastArgs = null;
        }
      }, limit);
    }
  }

  type ThrottledFunction = ((...args: T) => void) & { cancel: () => void };

  (throttled as ThrottledFunction).cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    inThrottle = false;
    lastArgs = null;
  };

  return throttled as ThrottledFunction;
};

export const errorFormatter = (error: unknown): string => {
  let result = "";

  if (
    error !== null &&
    typeof error === "object" &&
    "errors" in error &&
    Array.isArray((error as IErrorReturnData).errors)
  ) {
    const customError = error as IErrorReturnData;
    customError.errors?.forEach((err) => {
      result += `* ${err.message}.\n`;
    });
  } else if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<any>;
    const errors = axiosError.response?.data?.errors;
    if (Array.isArray(errors)) {
      errors.forEach((err) => {
        result += `* ${err.message || err}.\n`;
      });
    }
  } else {
    result = (error as Error)?.message;
  }
  return result;
};

function isObject(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}

export function extractChanges<T extends object, U extends object>(
  original: T,
  current: U,
  opts: { ignoreKeys?: string[] } = {}
): Record<string, any> | null {
  if (!isObject(original) || !isObject(current)) {
    return !_.isEqual(original, current) ? (current as any) : null;
  }
  const { ignoreKeys = [] } = opts;
  const diff: Record<string, any> = {};

  for (const [key, currVal] of Object.entries(current)) {
    if (ignoreKeys.includes(key as string)) continue;
    const origVal = (original as any)[key];
    if (_.isEqual(origVal, currVal)) continue;

    if (Array.isArray(currVal)) {
      diff[key] = currVal;
    } else if (isObject(currVal) && isObject(origVal)) {
      // The API stores an address as one record, so any change sends all of it
      if (key === "address") {
        diff[key] = currVal;
        continue;
      }

      const nested = extractChanges(origVal, currVal);
      if (nested) diff[key] = nested;
    } else {
      diff[key] = currVal;
    }
  }

  return Object.keys(diff).length > 0 ? diff : null;
}

export function parseError(error: any): ParsedError {
  const defaultResult: ParsedError = {
    fieldErrors: {},
    statusCode: undefined,
    hasValidationErrors: false,
    message: "An unexpected error occurred",
  };

  if (!error) {
    return defaultResult;
  }

  if (error.response?.data) {
    const data = error.response.data;

    let fieldErrors: Record<string, string[]> = data.errorInfo || {};

    if (Object.keys(fieldErrors).length === 0 && Array.isArray(data.errors)) {
      fieldErrors = data.errors.reduce(
        (acc: Record<string, string[]>, err: any) => {
          acc[err.path] = [err.message];
          return acc;
        },
        {}
      );
    }

    return {
      message: data.message || "Request failed",
      fieldErrors,
      statusCode: data.statusCode || error.response.status,
      hasValidationErrors: Object.keys(fieldErrors).length > 0,
    };
  }
  if (error.success === false && error.errorInfo) {
    return {
      message: error.message || "Validation failed",
      fieldErrors: error.errorInfo || {},
      statusCode: error.statusCode,
    };
  }

  if (error.success === false && error.errors) {
    const hasValidationErrors =
      Array.isArray(error.errors) && error.errors.length > 0;
    return {
      message: error.message || "Validation failed",
      fieldErrors: error.errors.reduce(
        (acc: Record<string, string>, err: any) => {
          acc[err.path] = err.message;
          return acc;
        },
        {}
      ),
      hasValidationErrors,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      fieldErrors: {},
      statusCode: undefined,
    };
  }

  if (typeof error === "string") {
    return {
      message: error,
      fieldErrors: {},
      statusCode: undefined,
    };
  }

  if (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT") {
    return {
      message: "Connection problem. Please try again.",
      fieldErrors: {},
      statusCode: undefined,
    };
  }

  if (error.code === "ECONNABORTED") {
    return {
      message: "Request timeout. Please try again.",
      fieldErrors: {},
      statusCode: undefined,
    };
  }

  return {
    message: error.message || error.toString() || "Something went wrong",
    fieldErrors: {},
    statusCode: error.status || error.statusCode,
  };
}

export const buildNestedQuery = (params: NestedQueryParams): string => {
  const queryString = new URLSearchParams();

  if (params.pagination) {
    Object.entries(params.pagination).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        queryString.append(`pagination[${key}]`, value.toString());
      }
    });
  }

  if (params.filter) {
    Object.entries(params.filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        queryString.append(`filter[${key}]`, value.toString());
      }
    });
  }

  if (params.meta) {
    Object.entries(params.meta).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        queryString.append(`meta[${key}]`, value.toString());
      }
    });
  }

  return queryString.toString();
};

/**
 * Strips HTML tags and returns plain text
 * @param html - HTML string from rich text editor
 * @returns Plain text without HTML tags
 */
export const stripHTML = (html: string): string => {
  if (!html) return "";

  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

/**
 * Obfuscates a string, showing only the last `visibleLength` characters.
 * e.g. obfuscate("acct_1T8NiTPwh03BZHli", 4) → "••••BHli"
 */
export const obfuscate = (value: string, visibleLength: number): string => {
  if (!value) return "";
  if (value.length <= visibleLength) return value;
  return `${"•".repeat(4)}${value.slice(-visibleLength)}`;
};

/**
 * Builds Stripe callback URLs for payment processor flows.
 * Single source of truth on the frontend — update here when routes change.
 */
export const getPaymentProcessorUrls = (cuid: string) => {
  const base = process.env.NEXT_PUBLIC_CLIENT_BASE_URL || "";
  return {
    kycReturnUrl: `${base}/client/${cuid}/account_settings/payment/success`,
    refreshUrl: `${base}/client/${cuid}/account_settings/payment/refresh`,
    accountUpdateReturnUrl: `${base}/client/${cuid}/account_settings?activeTab=payment`,
  };
};

/**
 * Name to show when picking or listing a person to assign (managers, staff).
 * Prefers the personal "First Last" name — displayName is the public-facing
 * name used for emails and correspondence, and is often a business name.
 */
export const getPersonName = (person: {
  fullName?: string | null;
  displayName?: string | null;
  email?: string | null;
}): string =>
  person.fullName?.trim() || person.displayName?.trim() || person.email || "";

// Loaded on first use: the list never changes and the signup form checks on every keystroke
let allCountries: ReturnType<typeof Country.getAllCountries> | undefined;

/**
 * The country a location names itself ("Lagos, Nigeria", "Toronto, Ontario, Canada"). A bare
 * city is ambiguous ("London" is in Canada, the UK and the US), so it returns null. Same rule
 * the API uses at signup, where the country sets the account's currency.
 */
export const getStatedCountry = (
  location: string
): { code: string; name: string } | null => {
  const parts = (location ?? "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  const last = parts[parts.length - 1];
  if (!last) return null;
  allCountries ??= Country.getAllCountries();
  const country = allCountries.find(
    (c) =>
      c.name.toLowerCase() === last ||
      (parts.length > 1 && c.isoCode.toLowerCase() === last)
  );
  return country ? { code: country.isoCode, name: country.name } : null;
};

/**
 * Staff page for one facility wallet: a lease wallet opens the lease's facility tab, an
 * outside owner's wallet opens the owned unit's page.
 */
export const facilityWalletHref = (
  cuid: string,
  pid: string,
  wallet: {
    accountType: "lease" | "owner";
    luid: string | null;
    puid: string | null;
  }
): string | null => {
  if (wallet.accountType === "lease" && wallet.luid) {
    return `/leases/${cuid}/${wallet.luid}?tab=facility`;
  }
  if (wallet.accountType === "owner" && wallet.puid) {
    return `/properties/${cuid}/${pid}/units/${wallet.puid}?tab=facility`;
  }
  return null;
};

/** mailto: link for "Contact sales" buttons, with a subject so sales knows the context */
export const salesEmailHref = (subject: string) =>
  `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(subject)}`;
