import React from "react";
import { Icon } from "@components/Icon";
import { CsvSourcePlatformOption } from "@interfaces/csv.interface";

const DEFAULT_PLATFORMS: CsvSourcePlatformOption[] = [
  { id: "appfolio", label: "AppFolio" },
  { id: "buildium", label: "Buildium" },
  { id: "yardi", label: "Yardi" },
  { id: "rentec", label: "Rentec Direct" },
  { id: "other", label: "Spreadsheet / Other" },
];

interface PlatformSelectStepProps {
  platforms?: CsvSourcePlatformOption[];
  selected: string | null;
  onSelect: (platformId: string) => void;
}

export function PlatformSelectStep({
  platforms = DEFAULT_PLATFORMS,
  selected,
  onSelect,
}: PlatformSelectStepProps) {
  return (
    <div className="csv-wizard-step csv-platform-step">
      <p className="csv-wizard-step__intro">
        This helps us guess your columns — you can always adjust the mapping
        next.
      </p>
      <div className="csv-platform-grid">
        {platforms.map((platform) => (
          <button
            key={platform.id}
            type="button"
            className={`csv-platform-card csv-platform-card--${platform.id} ${
              selected === platform.id ? "csv-platform-card--selected" : ""
            }`}
            onClick={() => onSelect(platform.id)}
          >
            <span className="csv-platform-card__icon">
              <Icon
                name={
                  selected === platform.id ? "bx-check-circle" : "bx-building"
                }
              />
            </span>
            <span className="csv-platform-card__label">{platform.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
