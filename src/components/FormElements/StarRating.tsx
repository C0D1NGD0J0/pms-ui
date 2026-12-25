"use client";
import React, { useState } from "react";
import { Button } from "@components/FormElements/Button";

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Excellent",
};

export interface StarRatingProps {
  /** Current rating value (0–max). */
  value: number;
  /** Providing onChange enables interactive mode. Omit for read-only. */
  onChange?: (value: number) => void;
  /** Force read-only even when onChange is provided. */
  readOnly?: boolean;
  /** Total number of stars. Defaults to 5. */
  max?: number;
  /** Disables interaction in interactive mode. */
  disabled?: boolean;
  /** Show a text label ("Poor", "Excellent", …) below the stars.
   *  Only visible in interactive mode. */
  showLabel?: boolean;
  /** Star size. Defaults to "md". */
  size?: "sm" | "md" | "lg";
  className?: string;
  /** aria-label for the container (read-only) or each button (interactive). */
  ariaLabel?: string;
}

export function StarRating({
  value,
  onChange,
  readOnly = false,
  max = 5,
  disabled = false,
  showLabel = false,
  size = "md",
  className = "",
  ariaLabel,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0);

  const isInteractive = !!onChange && !readOnly;
  const activeStars = isInteractive ? hovered || value : value;
  const activeLabel = activeStars ? RATING_LABELS[activeStars] : null;

  const containerClass = [
    "star-rating",
    `star-rating--${size}`,
    isInteractive ? "star-rating--interactive" : "star-rating--readonly",
    disabled ? "star-rating--disabled" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const stars = Array.from({ length: max }, (_, i) => i + 1);

  if (isInteractive) {
    return (
      <div className={containerClass}>
        <div
          className="star-rating__stars"
          onMouseLeave={() => setHovered(0)}
          role="group"
          aria-label={ariaLabel ?? "Star rating"}
        >
          {stars.map((star) => (
            <Button
              variant="plain"
              key={star}
              type="button"
              className={[
                "star-rating__star",
                star <= activeStars ? "star-rating__star--active" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHovered(star)}
              disabled={disabled}
              aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              aria-pressed={star === value}
            >
              <i
                className={`bx ${star <= activeStars ? "bxs-star" : "bx-star"}`}
                aria-hidden="true"
              />
            </Button>
          ))}
        </div>
        {showLabel && (
          <div
            className={[
              "star-rating__label",
              activeLabel ? "star-rating__label--visible" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-live="polite"
          >
            {activeLabel ?? "\u00a0"}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={containerClass}
      role="img"
      aria-label={
        ariaLabel ??
        (value ? `Rated ${value} out of ${max} stars` : "Not yet rated")
      }
    >
      <div className="star-rating__stars">
        {stars.map((star) => (
          <i
            key={star}
            className={`bx star-rating__star ${
              star <= value ? "bxs-star star-rating__star--active" : "bx-star"
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

StarRating.displayName = "StarRating";
