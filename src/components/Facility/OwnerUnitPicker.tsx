import React from "react";
import { Select } from "@components/FormElements";

export interface OwnedUnitPickerProps {
  unitOptions: { value: string; label: string }[];
  changeUnit: (puid: string) => void;
  selectedPuid: string;
}

/** Lets an owner with more than one unit pick which unit the page shows; hidden otherwise. */
export function OwnerUnitPicker({
  selectedPuid,
  unitOptions,
  changeUnit,
}: OwnedUnitPickerProps) {
  if (unitOptions.length < 2) return null;
  return (
    <Select
      id="owned-unit"
      name="ownedUnit"
      options={unitOptions}
      value={selectedPuid}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
        changeUnit(e.target.value)
      }
    />
  );
}
