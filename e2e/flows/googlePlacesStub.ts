import { Page } from "@playwright/test";

// CI has no Google Maps key, and the property form only fills the street number,
// city and province when a Places suggestion is picked (BasicInfoTab onPlaceSelected).
// This replaces google.maps.places.Autocomplete before any page script runs, so a
// test can "pick" an address with selectPlace().

export interface StubPlace {
  streetNumber: string;
  route: string;
  city: string;
  province: string;
  provinceCode: string;
  country: string;
  postalCode: string;
  lat: number;
  lng: number;
}

export async function stubGooglePlaces(page: Page): Promise<void> {
  // Keep the real Maps script from loading over the stub
  await page.route("https://maps.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" })
  );

  await page.addInitScript(() => {
    type Listener = () => void;
    const win = window as unknown as Record<string, unknown>;

    class Autocomplete {
      listeners: Listener[] = [];
      place: unknown = null;

      constructor() {
        win.__e2eAutocomplete = this;
      }

      addListener(_event: string, listener: Listener) {
        this.listeners.push(listener);
        return {
          remove: () => {
            this.listeners = this.listeners.filter((l) => l !== listener);
          },
        };
      }

      getPlace() {
        return this.place;
      }

      // Setters react-google-autocomplete calls when its options change
      setFields() {}
      setTypes() {}
      setOptions() {}
      setBounds() {}
      setComponentRestrictions() {}
    }

    win.google = { maps: { api: {}, places: { Autocomplete } } };
  });
}

/** Fires "place_changed" on the address field as if the user picked a suggestion. */
export async function selectPlace(page: Page, place: StubPlace): Promise<void> {
  await page.evaluate((p) => {
    const component = (
      longName: string,
      shortName: string,
      types: string[]
    ) => ({ long_name: longName, short_name: shortName, types });

    const autocomplete = (window as unknown as Record<string, unknown>)
      .__e2eAutocomplete as {
      place: unknown;
      listeners: (() => void)[];
    };
    autocomplete.place = {
      formatted_address: `${p.streetNumber} ${p.route}, ${p.city}, ${p.provinceCode} ${p.postalCode}, ${p.country}`,
      // BasicInfoTab reads the street number from the first component
      address_components: [
        component(p.streetNumber, p.streetNumber, ["street_number"]),
        component(p.route, p.route, ["route"]),
        component(p.city, p.city, ["locality", "political"]),
        component(p.province, p.provinceCode, [
          "administrative_area_level_1",
          "political",
        ]),
        component(p.country, "CA", ["country", "political"]),
        component(p.postalCode, p.postalCode, ["postal_code"]),
      ],
      geometry: { location: { lat: () => p.lat, lng: () => p.lng } },
      place_id: `e2e-${p.streetNumber}`,
    };
    autocomplete.listeners.forEach((listener) => listener());
  }, place);
}
