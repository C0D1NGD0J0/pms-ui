import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { RowErrorList } from "@components/RowErrorList";
import { CsvRowError } from "@interfaces/csv.interface";

export interface CsvJobResult {
  stage: "pending" | "completed" | "failed";
  message?: string;
  totalRows?: number;
  validCount?: number;
  createdCount?: number;
  errorCount?: number;
  errors?: CsvRowError[];
}

interface ResultsStepProps {
  result: CsvJobResult;
}

export function ResultsStep({ result }: ResultsStepProps) {
  const t = useTranslations("common.csvUpload.results");

  if (result.stage === "pending") {
    return (
      <div className="csv-wizard-step csv-results-step csv-results-step--pending">
        <Icon name="bx-loader-alt" spin />
        <p>{t("pending")}</p>
      </div>
    );
  }

  const hasErrors = (result.errorCount || 0) > 0;
  const bannerType =
    result.stage === "failed" ? "error" : hasErrors ? "warning" : "success";
  const bannerTitle =
    result.stage === "failed"
      ? t("failedTitle")
      : hasErrors
        ? t("issuesTitle")
        : t("doneTitle");

  const stats = [
    result.totalRows !== undefined && {
      label: t("rowsInFile"),
      value: result.totalRows,
    },
    result.validCount !== undefined && {
      label: t("valid"),
      value: result.validCount,
    },
    result.createdCount !== undefined && {
      label: t("created"),
      value: result.createdCount,
    },
    hasErrors && { label: t("errors"), value: result.errorCount },
  ].filter(Boolean) as { label: string; value: number }[];

  return (
    <div className="csv-wizard-step csv-results-step">
      <Banner
        type={bannerType}
        title={bannerTitle}
        icon={
          result.stage === "failed"
            ? "bx-x-circle"
            : hasErrors
              ? "bx-error-circle"
              : "bx-check-circle"
        }
        description={
          <>
            {result.message && (
              <p className="csv-results-step__message">{result.message}</p>
            )}
            {stats.length > 0 && (
              <div className="csv-results-step__stats">
                {stats.map((stat) => (
                  <div key={stat.label} className="csv-results-step__stat">
                    <span className="csv-results-step__stat-value">
                      {stat.value}
                    </span>
                    <span className="csv-results-step__stat-label">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        }
      />

      {hasErrors && result.errors && (
        <RowErrorList
          errors={result.errors}
          errorCount={result.errorCount}
          isJobError
          className="csv-results-step__errors"
        />
      )}
    </div>
  );
}
