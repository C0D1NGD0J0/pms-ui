export interface CurrencyInfo {
  name: string;
  symbol: string;
  icon: string;
}

export const CURRENCY_DICTIONARY: Record<string, CurrencyInfo> = {
  USD: {
    name: "dollar",
    symbol: "$",
    icon: "bx-dollar-circle",
  },
  EUR: {
    name: "euro",
    symbol: "€",
    icon: "bx-euro",
  },
  GBP: {
    name: "pound",
    symbol: "£",
    icon: "bx-pound",
  },
  NGN: {
    name: "naira",
    symbol: "₦",
    icon: "bx-money-withdraw",
  },
  CAD: {
    name: "dollar",
    symbol: "C$",
    icon: "bx-dollar-circle",
  },
};

/**
 * ISO 3166-1 alpha-2 → ISO 4217 currency code.
 * Used to auto-derive lease currency from property country.
 */
export const COUNTRY_TO_CURRENCY: Record<string, string> = {
  US: "USD",
  CA: "CAD",
  MX: "MXN",
  GB: "GBP",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  BE: "EUR",
  AT: "EUR",
  IE: "EUR",
  PT: "EUR",
  FI: "EUR",
  GR: "EUR",
  CH: "CHF",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
  NG: "NGN",
  KE: "KES",
  ZA: "ZAR",
  GH: "GHS",
  EG: "EGP",
  AU: "AUD",
  NZ: "NZD",
  JP: "JPY",
  IN: "INR",
  SG: "SGD",
  HK: "HKD",
  MY: "MYR",
  BR: "BRL",
  AE: "AED",
};

export const getCurrencyForCountry = (countryCode: string): string =>
  COUNTRY_TO_CURRENCY[countryCode.toUpperCase()] ?? "USD";

export const getCurrencyInfo = (currencyCode: string): CurrencyInfo => {
  // Codes arrive in either case (Stripe and detectSubscriptionCurrency use "cad")
  const code = (currencyCode || "").toUpperCase();
  return (
    CURRENCY_DICTIONARY[code] || {
      name: "currency",
      symbol: code,
      icon: "bx-money",
    }
  );
};

export const formatCurrency = (
  amountInCents: number | string,
  currencyCode: string = "USD"
): string => {
  if (isNaN(Number(amountInCents))) {
    return "";
  }

  const cents = Number(amountInCents);
  const currencyInfo = getCurrencyInfo(currencyCode);
  const amount = (Math.abs(cents) / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  // Sign goes before the symbol: -$500.00, not $-500.00
  return `${cents < 0 ? "-" : ""}${currencyInfo.symbol}${amount}`;
};

/** Short form for chart axes: C$20K, ₦1.5M. */
export const formatCompactCurrency = (
  amountInCents: number,
  currencyCode: string = "USD"
): string => {
  const cents = Number(amountInCents);
  if (isNaN(cents)) return "";
  const amount = (Math.abs(cents) / 100).toLocaleString("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  return `${cents < 0 ? "-" : ""}${getCurrencyInfo(currencyCode).symbol}${amount}`;
};

/**
 * Roughly how many units of each currency make one US dollar — mirrors the API's
 * currency.utils. Only used to scale sanity limits, never to convert amounts.
 */
const UNITS_PER_USD: Record<string, number> = {
  CAD: 1.4,
  AUD: 1.5,
  SGD: 1.4,
  AED: 3.7,
  BRL: 5.5,
  CNY: 7.2,
  ZAR: 18,
  MXN: 20,
  INR: 85,
  JPY: 150,
  NGN: 1600,
};

/** A limit set in US dollars, expressed in the given currency. */
export const scaleUsdLimit = (usdLimit: number, currency?: string): number =>
  Math.round(usdLimit * (UNITS_PER_USD[currency?.toUpperCase() ?? ""] ?? 1));

/**
 * Converts cents to dollars for form display (without currency symbol)
 * @param cents - Amount in cents
 * @returns Formatted string with 2 decimal places (e.g., "1800.00")
 */
export const centsToDollars = (cents: number | undefined | null): string => {
  if (cents === undefined || cents === null || isNaN(Number(cents))) {
    return "";
  }
  return (Number(cents) / 100).toFixed(2);
};

/**
 * Converts cents to a dollar number for numeric form fields (e.g. 180050 → 1800.5).
 * Use centsToDollars for a fixed 2-decimal string.
 */
export const centsToDollarAmount = (cents: number): number => cents / 100;

/**
 * Converts dollars to cents for storage.
 * toFixed(2) trims float noise first, so 1.005 → 101 like the API
 * (plain `Math.round(1.005 * 100)` gives 100 because 1.005 * 100 = 100.49999…).
 * @param dollars - Amount in dollars as string or number
 * @returns Amount in cents as number
 */
export const dollarsToCents = (dollars: string | number): number => {
  const amount = typeof dollars === "string" ? parseFloat(dollars) : dollars;
  if (amount == null || isNaN(amount)) {
    return 0;
  }
  return Math.round(Number((amount * 100).toFixed(2)));
};

/**
 * Currencies supported for subscription billing (Stripe recurring).
 * NGN is not supported — Nigeria falls back to USD.
 */
export const SUPPORTED_SUBSCRIPTION_CURRENCIES = ["usd", "cad", "eur"];

/**
 * Validates a currency string against supported subscription currencies.
 * Returns the currency if valid, otherwise undefined.
 */
export function validateSubscriptionCurrency(
  currency: string | null | undefined
): string | undefined {
  if (!currency) return undefined;
  const lower = currency.toLowerCase();
  return SUPPORTED_SUBSCRIPTION_CURRENCIES.includes(lower) ? lower : undefined;
}

const TZ_TO_CURRENCY: Record<string, string> = {
  "america/toronto": "cad",
  "america/vancouver": "cad",
  "america/winnipeg": "cad",
  "america/halifax": "cad",
  "america/edmonton": "cad",
  "america/regina": "cad",
  "europe/london": "eur",
  "europe/paris": "eur",
  "europe/berlin": "eur",
  "europe/amsterdam": "eur",
  "europe/rome": "eur",
  "europe/madrid": "eur",
  "europe/dublin": "eur",
  "europe/brussels": "eur",
  "europe/lisbon": "eur",
  "europe/vienna": "eur",
  "africa/lagos": "usd",
};

/**
 * Detects subscription currency from browser timezone.
 * Returns "cad" for Canadian timezones, "gbp" for London, "usd" for everything else.
 */
export function detectSubscriptionCurrency(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.toLowerCase();
    return TZ_TO_CURRENCY[tz] ?? "usd";
  } catch {
    return "usd";
  }
}

/**
 * Converts lease fee amounts from form-internal cents back to dollar values
 * for the API payload. The form stores monetary values as cents (integers) for
 * display precision, but the backend expects dollar amounts and converts to cents
 * itself via parseLeaseFees / stringToCents. Sending cents causes a 100×
 * double-conversion (e.g. 350000 → 35,000,000).
 *
 * Only touches the three amount fields; all other fee fields pass through as-is.
 */
export const prepareFeeAmountsForApi = (
  fees: Record<string, any>
): Record<string, any> => {
  if (!fees) return fees;
  return {
    ...fees,
    ...(fees.rentAmount != null && { rentAmount: fees.rentAmount / 100 }),
    ...(fees.securityDeposit != null && {
      securityDeposit: fees.securityDeposit / 100,
    }),
    ...(fees.lateFeeAmount != null && {
      lateFeeAmount: fees.lateFeeAmount / 100,
    }),
  };
};
