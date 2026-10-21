import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";
import { RowErrorList } from "@components/RowErrorList";
import { CsvResultCounts } from "@interfaces/csv.interface";

export interface CsvJobResult extends CsvResultCounts {
  stage: "pending" | "completed" | "failed";
  message?: string;
}

// After this long without a result, tell the user rather than leaving them watching a spinner
export const CSV_RESULT_SLOW_AFTER_MS = 45_000;

interface ResultsStepProps {
  result: CsvJobResult;
  /** Live updates deliver the result; when disconnected it can't arrive here */
  isLiveConnected?: boolean;
}

export function ResultsStep({
  result,
  isLiveConnected = true,
}: ResultsStepProps) {
  const t = useTranslations("common.csvUpload.results");
  const isPending = result.stage === "pending";
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isPending) return;
    setIsSlow(false);
    const timer = setTimeout(() => setIsSlow(true), CSV_RESULT_SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isPending]);

  if (isPending) {
    const hint = !isLiveConnected
      ? t("pendingOffline")
      : isSlow
        ? t("pendingSlow")
        : t("pendingHint");
    return (
      <div className="csv-wizard-step csv-results-step csv-results-step--pending">
        <Icon name="bx-loader-alt" spin />
        <p>{t("pending")}</p>
        <p className="csv-results-step__hint">{hint}</p>
      </div>
    );
  }

  const hasErrors = (result.errorCount || 0) > 0;
  const tone =
    result.stage === "failed" ? "error" : hasErrors ? "warning" : "success";
  const title =
    result.stage === "failed"
      ? t("failedTitle")
      : hasErrors
        ? t("issuesTitle")
        : t("doneTitle");
  const icon =
    tone === "error"
      ? "bx-x-circle"
      : tone === "warning"
        ? "bx-error-circle"
        : "bx-check-circle";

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
    <div
      className={`csv-wizard-step csv-results-step csv-results-step--${tone}`}
    >
      <div className="csv-results-step__summary">
        <span className="csv-results-step__icon">
          <Icon name={icon} />
        </span>
        <h3 className="csv-results-step__title">{title}</h3>
        {result.message && (
          <p className="csv-results-step__message">{result.message}</p>
        )}
      </div>

      {stats.length > 0 && (
        <div className="csv-results-step__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="csv-results-step__stat">
              <span className="csv-results-step__stat-value">{stat.value}</span>
              <span className="csv-results-step__stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      )}

      {!!result.leasingRequirements?.needsVerificationCount && (
        <div className="csv-results-step__leasing">
          <Icon name="bx-info-circle" />
          <div>
            <strong>
              {t("leasingVerification", {
                count: result.leasingRequirements.needsVerificationCount,
              })}
            </strong>
            {result.leasingRequirements.needsAgreementCount > 0 && (
              <p>
                {t("leasingAgreement", {
                  count: result.leasingRequirements.needsAgreementCount,
                })}
              </p>
            )}
          </div>
        </div>
      )}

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
