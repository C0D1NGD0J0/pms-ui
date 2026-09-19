"use client";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { PropertyFormValues } from "@interfaces/property.interface";

interface AmenityItem {
  id: string;
  field: string;
  label: string;
  icon: string;
  /** Property types where this amenity is relevant. Empty = all types. */
  types?: string[];
}

const INTERIOR_AMENITIES: AmenityItem[] = [
  {
    id: "airConditioning",
    field: "interiorAmenities.airConditioning",
    label: "Air Conditioning",
    icon: "bx-wind",
  },
  {
    id: "heating",
    field: "interiorAmenities.heating",
    label: "Heating",
    icon: "bx-sun",
  },
  {
    id: "washerDryer",
    field: "interiorAmenities.washerDryer",
    label: "Washer / Dryer",
    icon: "bx-droplet",
    types: ["apartment", "house", "condominium", "townhouse"],
  },
  {
    id: "dishwasher",
    field: "interiorAmenities.dishwasher",
    label: "Dishwasher",
    icon: "bx-dish",
    types: ["apartment", "house", "condominium", "townhouse"],
  },
  {
    id: "fridge",
    field: "interiorAmenities.fridge",
    label: "Refrigerator",
    icon: "bx-fridge",
    types: ["apartment", "house", "condominium", "townhouse"],
  },
  {
    id: "furnished",
    field: "interiorAmenities.furnished",
    label: "Furnished",
    icon: "bx-chair",
    types: ["apartment", "house", "condominium", "townhouse"],
  },
  {
    id: "storageSpace",
    field: "interiorAmenities.storageSpace",
    label: "Storage Space",
    icon: "bx-box",
  },
];

const COMMUNITY_AMENITIES: AmenityItem[] = [
  {
    id: "swimmingPool",
    field: "communityAmenities.swimmingPool",
    label: "Swimming Pool",
    icon: "bx-swim",
    types: ["apartment", "condominium"],
  },
  {
    id: "fitnessCenter",
    field: "communityAmenities.fitnessCenter",
    label: "Fitness Center",
    icon: "bx-dumbbell",
    types: ["apartment", "condominium", "commercial"],
  },
  {
    id: "elevator",
    field: "communityAmenities.elevator",
    label: "Elevator",
    icon: "bx-up-arrow-alt",
    types: ["apartment", "condominium", "commercial", "industrial"],
  },
  {
    id: "parking",
    field: "communityAmenities.parking",
    label: "Parking",
    icon: "bx-car",
  },
  {
    id: "securitySystem",
    field: "communityAmenities.securitySystem",
    label: "Security System",
    icon: "bx-shield-quarter",
  },
  {
    id: "petFriendly",
    field: "communityAmenities.petFriendly",
    label: "Pet Friendly",
    icon: "bx-dog",
    types: ["apartment", "house", "condominium", "townhouse"],
  },
  {
    id: "laundryFacility",
    field: "communityAmenities.laundryFacility",
    label: "Laundry Facility",
    icon: "bx-basket",
    types: ["apartment", "condominium", "townhouse"],
  },
  {
    id: "doorman",
    field: "communityAmenities.doorman",
    label: "Doorman",
    icon: "bx-user-check",
    types: ["apartment", "condominium"],
  },
];

const UTILITIES: AmenityItem[] = [
  { id: "water", field: "utilities.water", label: "Water", icon: "bx-droplet" },
  { id: "gas", field: "utilities.gas", label: "Gas", icon: "bx-flame" },
  {
    id: "electricity",
    field: "utilities.electricity",
    label: "Electricity",
    icon: "bx-bolt-circle",
  },
  {
    id: "internet",
    field: "utilities.internet",
    label: "Internet",
    icon: "bx-wifi",
  },
  { id: "trash", field: "utilities.trash", label: "Trash", icon: "bx-trash" },
  {
    id: "cableTV",
    field: "utilities.cableTV",
    label: "Cable TV",
    icon: "bx-tv",
  },
];

function getFieldValue(obj: Record<string, unknown>, path: string): boolean {
  return path
    .split(".")
    .reduce(
      (acc: unknown, key) => (acc as Record<string, unknown>)?.[key],
      obj
    ) as boolean;
}

function filterByType(
  items: AmenityItem[],
  propertyType: string
): AmenityItem[] {
  return items.filter(
    (item) => !item.types || item.types.includes(propertyType)
  );
}

interface Props {
  propertyForm: UseFormReturnType<PropertyFormValues>;
  handleOnChange: (
    event:
      | React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
      | string
  ) => void;
}

export function AmenitiesTab({ propertyForm: form }: Props) {
  const propertyType = form.values.propertyType || "";
  const interior = filterByType(INTERIOR_AMENITIES, propertyType);
  const community = filterByType(COMMUNITY_AMENITIES, propertyType);

  const toggle = (field: string) => {
    const current = getFieldValue(
      form.values as unknown as Record<string, unknown>,
      field
    );
    form.setFieldValue(field, !current);
  };

  return (
    <div className="form-content">
      {interior.length > 0 && (
        <>
          <div className="form-label">Interior</div>
          <div className="section-tiles section-tiles--vertical">
            {interior.map((item) => {
              const checked = getFieldValue(
                form.values as unknown as Record<string, unknown>,
                item.field
              );
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`section-tile${checked ? " section-tile--selected" : ""}`}
                  onClick={() => toggle(item.field)}
                >
                  <i className={`bx ${item.icon} section-tile__icon`} />
                  <span className="section-tile__label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {community.length > 0 && (
        <>
          <div className="form-label" style={{ marginTop: "1.5rem" }}>
            Community
          </div>
          <div className="section-tiles section-tiles--vertical">
            {community.map((item) => {
              const checked = getFieldValue(
                form.values as unknown as Record<string, unknown>,
                item.field
              );
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`section-tile${checked ? " section-tile--selected" : ""}`}
                  onClick={() => toggle(item.field)}
                >
                  <i className={`bx ${item.icon} section-tile__icon`} />
                  <span className="section-tile__label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="form-label" style={{ marginTop: "1.5rem" }}>
        Utilities
      </div>
      <div className="section-tiles section-tiles--vertical">
        {UTILITIES.map((item) => {
          const checked = getFieldValue(
            form.values as unknown as Record<string, unknown>,
            item.field
          );
          return (
            <button
              key={item.id}
              type="button"
              className={`section-tile${checked ? " section-tile--selected" : ""}`}
              onClick={() => toggle(item.field)}
            >
              <i className={`bx ${item.icon} section-tile__icon`} />
              <span className="section-tile__label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
