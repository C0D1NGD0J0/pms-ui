import React from "react";
import { useTranslations } from "next-intl";

export interface RowError {
  rowNumber?: number;
  error?: string;
  message?: string;
  errors?: { field: string; error: string }[];
}

interface RowErrorListProps {
  errors: RowError[] | string[];
  errorCount?: number;
  /** true renders "Row N: ..." with nested field errors; false renders a flat list. */
  isJobError?: boolean;
  className?: string;
}

export const RowErrorList: React.FC<RowErrorListProps> = ({
  errors,
  errorCount,
  isJobError = false,
  className = "",
}) => {
  const t = useTranslations("common.rowErrors");
  const count = errorCount ?? errors.length;

  return (
    <div className={`row-error-list ${className}`}>
      <h4 className="row-error-list__heading">{t("heading", { count })}</h4>
      <ul className="row-error-list__items">
        {errors.map((error, idx) => {
          if (typeof error === "string") {
            return (
              <li key={idx} className="row-error-list__item">
                {error}
              </li>
            );
          }

          if (isJobError && error.rowNumber !== undefined) {
            return (
              <li key={idx} className="row-error-list__item">
                {/* Row 0 = not tied to a file row (e.g. a property rejected when saving) */}
                {error.rowNumber > 0 && (
                  <strong>{t("row", { row: error.rowNumber })}</strong>
                )}
                {error.errors && error.errors.length > 0 ? (
                  <ul className="row-error-list__field-errors">
                    {error.errors.map((fieldError, fIdx) => (
                      <li key={fIdx}>
                        <span className="row-error-list__field-name">
                          {fieldError.field}:
                        </span>{" "}
                        {fieldError.error}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span>{error.error || error.message || t("unknown")}</span>
                )}
              </li>
            );
          }

          return (
            <li key={idx} className="row-error-list__item">
              {error.message || error.error || JSON.stringify(error)}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default RowErrorList;
