import { useState } from "react";

interface GeolocationResult {
  city: string;
  state: string;
  country: string;
  countryCode: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

interface UseGeolocationReturn {
  detectLocation: () => Promise<{ location: string; countryCode: string }>;
  isDetecting: boolean;
  error: string | null;
}

// Common country name → ISO 3166-1 alpha-2 mapping for manual entry correction
const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  canada: "CA",
  ca: "CA",
  "united kingdom": "GB",
  uk: "GB",
  "great britain": "GB",
  england: "GB",
  australia: "AU",
  au: "AU",
  "new zealand": "NZ",
  nz: "NZ",
  germany: "DE",
  de: "DE",
  france: "FR",
  fr: "FR",
  spain: "ES",
  es: "ES",
  italy: "IT",
  it: "IT",
  netherlands: "NL",
  nl: "NL",
  portugal: "PT",
  pt: "PT",
  ireland: "IE",
  ie: "IE",
  nigeria: "NG",
  ng: "NG",
  ghana: "GH",
  gh: "GH",
  kenya: "KE",
  ke: "KE",
  "south africa": "ZA",
  za: "ZA",
  india: "IN",
  in: "IN",
  singapore: "SG",
  sg: "SG",
  mexico: "MX",
  mx: "MX",
  brazil: "BR",
  br: "BR",
  japan: "JP",
  jp: "JP",
};

/**
 * Attempt to extract a 2-char ISO country code from user input.
 * Handles: already a 2-char code, full country names, or partial location strings
 * like "Loyalist, Ontario Canada" → "CA"
 */
export function toIsoCountryCode(input: string): string {
  const trimmed = input.trim();

  // Already a valid 2-char code
  if (/^[A-Za-z]{2}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  const lower = trimmed.toLowerCase();

  // Direct match in lookup table
  if (COUNTRY_NAME_TO_CODE[lower]) {
    return COUNTRY_NAME_TO_CODE[lower];
  }

  // Try matching any word/phrase in the string against the lookup table
  // (handles "Loyalist, Ontario Canada" → matches "canada" → "CA")
  const parts = lower.split(/[\s,]+/);
  for (let len = parts.length; len >= 1; len--) {
    for (let start = 0; start <= parts.length - len; start++) {
      const phrase = parts.slice(start, start + len).join(" ");
      if (COUNTRY_NAME_TO_CODE[phrase]) {
        return COUNTRY_NAME_TO_CODE[phrase];
      }
    }
  }

  return "";
}

export function useGeolocation(): UseGeolocationReturn {
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectLocation = async (): Promise<{
    location: string;
    countryCode: string;
  }> => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return { location: "", countryCode: "" };
    }

    setIsDetecting(true);
    setError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            );
            const data: GeolocationResult = await response.json();

            const city = data.city || data.locality || "";
            const state = data.state || data.principalSubdivision || "";
            const country = data.country || data.countryName || "";
            const countryCode = data.countryCode || "";

            let location = "";
            if (countryCode === "US" || countryCode === "CA") {
              location = state
                ? `${city}, ${state} ${country}`
                : `${city}, ${country}`;
            } else {
              location = state
                ? `${city}, ${state}, ${country}`
                : `${city}, ${country}`;
            }

            setIsDetecting(false);
            resolve({ location, countryCode });
          } catch {
            setError("Could not detect location. Please enter manually.");
            setIsDetecting(false);
            resolve({ location: "", countryCode: "" });
          }
        },
        () => {
          setError(
            "Location access denied. Please enter your country code manually."
          );
          setIsDetecting(false);
          resolve({ location: "", countryCode: "" });
        }
      );
    });
  };

  return {
    detectLocation,
    isDetecting,
    error,
  };
}
