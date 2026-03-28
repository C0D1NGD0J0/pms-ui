"use client";
import React from "react";

import { IUnit } from "@interfaces/unit.interface";

const amenityLabels: Record<string, string> = {
  airConditioning: "Air Conditioning",
  heating: "Heating",
  washerDryer: "Washer/Dryer",
  dishwasher: "Dishwasher",
  parking: "Parking",
  storage: "Storage",
  cableTV: "Cable TV",
  internet: "Internet",
};

const utilityLabels: Record<string, string> = {
  gas: "Gas",
  trash: "Trash",
  water: "Water",
  heating: "Heating",
  centralAC: "Central A/C",
};

interface UnitDetailsTabProps {
  unit: IUnit;
}

export function UnitDetailsTab({ unit }: UnitDetailsTabProps) {
  const hasAmenities = unit.amenities && Object.values(unit.amenities).some(Boolean);
  const hasUtilities = unit.utilities && Object.values(unit.utilities).some(Boolean);
  const hasContent = hasAmenities || hasUtilities || !!unit.description;

  if (!hasContent) {
    return (
      <div className="user-detail-tab">
        <p className="table-secondary-text">No additional details available.</p>
      </div>
    );
  }

  return (
    <div className="user-detail-tab">
      {hasAmenities && (
        <>
          <h4 className="detail-section-title">Amenities</h4>
          <div className="unit-detail-modal__amenities-grid">
            {Object.entries(unit.amenities).map(
              ([key, value]) =>
                value && (
                  <div key={key} className="unit-detail-modal__amenity-item">
                    <i className="bx bx-check-circle unit-detail-modal__amenity-icon"></i>
                    <span className="unit-detail-modal__amenity-label">
                      {amenityLabels[key] || key}
                    </span>
                  </div>
                )
            )}
          </div>
        </>
      )}

      {hasUtilities && (
        <>
          <h4 className="detail-section-title">Utilities Included</h4>
          <div className="unit-detail-modal__amenities-grid">
            {Object.entries(unit.utilities).map(
              ([key, value]) =>
                value && (
                  <div key={key} className="unit-detail-modal__amenity-item">
                    <i className="bx bx-check-circle unit-detail-modal__amenity-icon"></i>
                    <span className="unit-detail-modal__amenity-label">
                      {utilityLabels[key] || key}
                    </span>
                  </div>
                )
            )}
          </div>
        </>
      )}

      {unit.description && (
        <>
          <h4 className="detail-section-title">Description</h4>
          <p className="table-secondary-text">{unit.description}</p>
        </>
      )}
    </div>
  );
}
