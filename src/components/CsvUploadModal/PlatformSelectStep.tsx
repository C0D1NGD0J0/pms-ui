import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";
import { CsvSourcePlatformOption } from "@interfaces/csv.interface";

interface PlatformSelectStepProps {
  platforms: CsvSourcePlatformOption[];
  selected: string | null;
  onSelect: (platformId: string) => void;
}

export function PlatformSelectStep({
  platforms,
  selected,
  onSelect,
}: PlatformSelectStepProps) {
  const t = useTranslations("common.csvUpload");

  return (
    <div className="csv-wizard-step csv-platform-step">
      <p className="csv-wizard-step__intro">{t("platformIntro")}</p>
      <div className="csv-platform-grid">
        {platforms.map((platform) => (
          <Button
            variant="plain"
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
          </Button>
        ))}
      </div>
    </div>
  );
}
