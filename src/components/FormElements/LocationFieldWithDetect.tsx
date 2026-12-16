"use client";
import React from "react";
import { useGeolocation } from "@hooks/useGeolocation";
import { useNotification } from "@hooks/useNotification";

import { FieldActionButton } from "./FieldActionButton";
import { LocationAutocomplete } from "./LocationAutocomplete";

interface LocationFieldWithDetectProps {
  value: string;
  onChange: (location: string) => void;
  error?: string;
  hint?: React.ReactNode;
  name?: string;
  label?: string;
  placeholder?: string;
}

/** City autocomplete plus a Detect button that fills it from the browser's location. */
export function LocationFieldWithDetect({
  value,
  onChange,
  error,
  hint,
  name = "location",
  label = "Location",
  placeholder = "City, State",
}: LocationFieldWithDetectProps) {
  const { detectLocation, isDetecting } = useGeolocation();
  const { message } = useNotification();

  const handleDetectLocation = async () => {
    const result = await detectLocation();
    if (result.location) {
      onChange(result.location);
    } else {
      message.error("Could not detect location. Please enter manually.");
    }
  };

  return (
    <div className="auth-field-with-action">
      <LocationAutocomplete
        label={label}
        icon="bx-map"
        placeholder={placeholder}
        name={name}
        value={value}
        onChange={(picked) =>
          onChange(typeof picked === "string" ? picked : picked.target.value)
        }
        error={error}
        hint={hint}
      />
      <FieldActionButton
        onClick={handleDetectLocation}
        disabled={isDetecting}
        icon={isDetecting ? "bx-loader bx-spin" : "bx-current-location"}
        label={isDetecting ? "Detecting..." : "Detect"}
      />
    </div>
  );
}
