"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { IUnit } from "@interfaces/unit.interface";

const amenityConfig: Record<string, { label: string; icon: string }> = {
  airConditioning: { label: "Air Conditioning", icon: "bx-cool" },
  heating: { label: "Heating", icon: "bx-flame" },
  washerDryer: { label: "Washer / Dryer", icon: "bx-revision" },
  dishwasher: { label: "Dishwasher", icon: "bx-dish" },
  parking: { label: "Parking", icon: "bx-car" },
  storage: { label: "Storage", icon: "bx-box" },
  cableTV: { label: "Cable TV", icon: "bx-tv" },
  internet: { label: "Internet", icon: "bx-wifi" },
};

const utilityConfig: Record<string, { label: string; icon: string }> = {
  gas: { label: "Gas", icon: "bx-flame" },
  trash: { label: "Trash", icon: "bx-trash" },
  water: { label: "Water", icon: "bx-droplet" },
  heating: { label: "Heating", icon: "bx-flame" },
  centralAC: { label: "Central A/C", icon: "bx-wind" },
};

interface UnitDetailsTabProps {
  unit: IUnit;
}

export function UnitDetailsTab({ unit }: UnitDetailsTabProps) {
  const hasAmenities =
    unit.amenities && Object.values(unit.amenities).some(Boolean);
  const hasUtilities =
    unit.utilities && Object.values(unit.utilities).some(Boolean);
  const hasContent = hasAmenities || hasUtilities || !!unit.description;

  if (!hasContent) {
    return (
      <div className="user-detail-tab">
        <div className="detail-empty-state">
          <Icon name="bx-info-circle" />
          <p>No additional details available for this unit.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-detail-tab">
      {hasAmenities && (
        <>
          <h4 className="detail-section-title">Amenities</h4>
          <div className="unit-feature-grid">
            {Object.entries(unit.amenities).map(
              ([key, value]) =>
                value && (
                  <div
                    key={key}
                    className="unit-feature-card unit-feature-card--amenity"
                  >
                    <i
                      className={`bx ${amenityConfig[key]?.icon || "bx-check-circle"}`}
                    />
                    <span>{amenityConfig[key]?.label || key}</span>
                  </div>
                )
            )}
          </div>
        </>
      )}

      {hasUtilities && (
        <>
          <h4 className="detail-section-title">Utilities Included</h4>
          <div className="unit-feature-grid">
            {Object.entries(unit.utilities).map(
              ([key, value]) =>
                value && (
                  <div
                    key={key}
                    className="unit-feature-card unit-feature-card--utility"
                  >
                    <i
                      className={`bx ${utilityConfig[key]?.icon || "bx-check-circle"}`}
                    />
                    <span>{utilityConfig[key]?.label || key}</span>
                  </div>
                )
            )}
          </div>
        </>
      )}

      {unit.description && (
        <>
          <h4 className="detail-section-title">Description</h4>
          <div className="detail-info-box">
            <Icon name="bx-note" />
            {unit.description}
          </div>
        </>
      )}
    </div>
  );
}
